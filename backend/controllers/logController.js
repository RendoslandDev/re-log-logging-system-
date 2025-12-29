import pool from '../config/db.js';
import Joi from 'joi';
import { ErrorExtractor } from '../utils/errorExtractor.js';
import { AISuggestionGenerator } from '../utils/aiSuggestion.js';

// Validation schema
const logSchema = Joi.object({
  level: Joi.string().valid('info', 'warn', 'error', 'debug', 'fatal').required(),
  message: Joi.string().min(1).max(5000).required(),
  error: Joi.object().optional(),  // Error object from SDK
  stack: Joi.string().optional(),
  source: Joi.string().max(255).optional(),
  environment: Joi.string().max(50).optional(),
  user_id: Joi.string().max(100).optional(),
  metadata: Joi.object().optional(),
  tags: Joi.array().items(Joi.string()).optional(),
//   request: Joi.object().optional()
});

// CREATE - Add new log
// export const createLog = async (req, res) => {
//   try {
//     const { error, value } = logSchema.validate(req.body);
//     if (error) {
//       return res.status(400).json({ error: error.details[0].message });
//     }

//     const { level, message, stack, source, environment, user_id, metadata , tags, request } = value;

//     const query = `
//       INSERT INTO logs (level, message, stack ,  source, environment , user_id, metadata, tags)
//       VALUES ($1, $2, $3, $4, $5, $6 ,$7, $8 , $9)
//       RETURNING *
//     `;

//     const result = await pool.query(query, [
//       level,
//       message,
//       stack,
//       source ,
//       environment,
//       user_id || null,
//       metadata ? JSON.stringify(metadata) : null,
//       tags || null,
//     //   request ? JSON.stringify(request) : null
//     ]);

//     res.status(201).json({
//       success: true,
//       data: result.rows[0]
//     });
//   } catch (err) {
//     console.error('Error creating log:', err);
//     res.status(500).json({ error: 'Failed to create log' });
//   }
// };
export const createLog = async (req, res) => {
  try {
    const { error, value } = logSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const {
      level,
      message,
      stack,        
      source,
      environment,
      user_id,
      metadata,
      tags
    } = value;

    const query = `
      INSERT INTO logs (
        level,
        message,
        stack_trace,
        source,
        environment,
        user_id,
        metadata,
        tags,
        owner_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `;

    const result = await pool.query(query, [
      level,
      message,
      stack || null,   // Map "stack" input to "stack_trace" column
      source || null,
      environment || 'development',
      user_id || null,
      metadata ? JSON.stringify(metadata) : null,
      tags || null,
      req.user?.id || null
    ]);

    res.status(201).json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    console.error('Error creating log:', err);
    res.status(500).json({ error: 'Failed to create log' });
  }
};


//   Create enhanced log with full error extraction

export const createEnhancedLog = async (req, res) => {
  try {
    const { error: validationError, value } = logSchema.validate(req.body);
    if (validationError) {
      return res.status(400).json({ error: validationError.details[0].message });
    }

    const {
      level,
      message,
      error: errorObj,
      stack,
      source,
      environment,
      user_id,
      metadata,
      tags,
    //   request: requestContext
    } = value;

    // Extract error details if error object provided
    let errorDetails = {};
    if (errorObj || stack) {
      const tempError = new Error(message);
      if (stack) tempError.stack = stack;
      if (errorObj) Object.assign(tempError, errorObj);

      errorDetails = await ErrorExtractor.extract(tempError, {
        includeCodeSnippet: true,
        snippetLines: 5,
        projectRoot: process.cwd()
      });
    }

    // Get AI suggestions for errors
    let aiDiagnosis = null;
    if (level === 'error' || level === 'fatal') {
      aiDiagnosis = await AISuggestionGenerator.generateSuggestions({
        message,
        ...errorDetails,
        metadata
      });
    }

    // Insert into database
    const query = `
      INSERT INTO logs (
        level, message, source, environment,
        error_type, error_code, stack_trace,
        file_path, file_name, line_number, column_number, function_name,
        code_snippet,
        owner_id, user_id, user_ip, user_agent,
        http_method, http_url, http_status, request_id,
        metadata, tags,
        ai_diagnosis, ai_analyzed_at
      )
      VALUES (
        $1, $2, $3, $4,
        $5, $6, $7,
        $8, $9, $10, $11, $12,
        $13,
        $14, $15, $16, $17,
        $18, $19, $20, $21,
        $22, $23,
        $24, $25
      )
      RETURNING *
    `;

    const result = await pool.query(query, [
      level,
      message,
      source || null,
      environment || process.env.NODE_ENV || 'development',
      errorDetails.error_type || null,
      errorDetails.error_code || null,
      errorDetails.stack_trace || null,
      errorDetails.file_path || null,
      errorDetails.file_name || null,
      errorDetails.line_number || null,
      errorDetails.column_number || null,
      errorDetails.function_name || null,
      errorDetails.code_snippet ? JSON.stringify(errorDetails.code_snippet) : null,
      req.user?.id || null,
      user_id || null,
      requestContext?.user_ip || req.ip || null,
      requestContext?.user_agent || req.get('user-agent') || null,
      requestContext?.http_method || req.method || null,
      requestContext?.http_url || req.originalUrl || null,
    //   requestC      ontext?.http_status || null,
      requestContext?.request_id || null,
      metadata ? JSON.stringify(metadata) : null,
      tags || null,
      aiDiagnosis ? JSON.stringify(aiDiagnosis) : null,
      aiDiagnosis ? new Date() : null
    ]);

    res.status(201).json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    console.error('Error creating enhanced log:', err);
    res.status(500).json({ error: 'Failed to create log' });
  }
};


//  Get code snippet for a specific log

export const getCodeSnippet = async (req, res) => {
  try {
    const { id } = req.params;
    const { lines = 10 } = req.query;

    const logQuery = 'SELECT file_path, line_number FROM logs WHERE id = $1';
    const logResult = await pool.query(logQuery, [id]);

    if (logResult.rows.length === 0) {
      return res.status(404).json({ error: 'Log not found' });
    }

    const { file_path, line_number } = logResult.rows[0];

    if (!file_path || !line_number) {
      return res.status(404).json({ error: 'No file information available' });
    }

    const snippet = await ErrorExtractor.getCodeSnippet(
      file_path,
      line_number,
      parseInt(lines)
    );

    res.json({
      success: true,
      data: snippet
    });
  } catch (err) {
    console.error('Error fetching code snippet:', err);
    res.status(500).json({ error: 'Failed to fetch code snippet' });
  }
};


//  Regenerate AI analysis for a log

export const regenerateAIAnalysis = async (req, res) => {
  try {
    const { id } = req.params;

    const logQuery = 'SELECT * FROM logs WHERE id = $1';
    const logResult = await pool.query(logQuery, [id]);

    if (logResult.rows.length === 0) {
      return res.status(404).json({ error: 'Log not found' });
    }

    const log = logResult.rows[0];

    const aiDiagnosis = await AISuggestionGenerator.generateSuggestions({
      message: log.message,
      error_type: log.error_type,
      stack_trace: log.stack_trace,
      file_path: log.file_path,
      line_number: log.line_number,
      code_snippet: log.code_snippet,
      metadata: log.metadata
    });

    const updateQuery = `
      UPDATE logs
      SET ai_diagnosis = $1, ai_analyzed_at = NOW()
      WHERE id = $2
      RETURNING *
    `;

    const result = await pool.query(updateQuery, [
      JSON.stringify(aiDiagnosis),
      id
    ]);

    res.json({
      success: true,
      data: {
        log: result.rows[0],
        diagnosis: aiDiagnosis
      }
    });
  } catch (err) {
    console.error('Error regenerating AI analysis:', err);
    res.status(500).json({ error: 'Failed to regenerate analysis' });
  }
};

// READ - Get all logs with filtering (FIXED VERSION)
export const getLogs = async (req, res) => {
  try {
    const {
      level,
      source,
      user_id,
      start_date,
      end_date,
      limit = 100,
      offset = 0,
      search
    } = req.query;

    let query = 'SELECT * FROM logs WHERE 1=1';
    const params = [];
    let paramCount = 1;

    // Build dynamic WHERE clause
    if (level) {
      query += ` AND level = $${paramCount}`;
      params.push(level);
      paramCount++;
    }

    if (source) {
      query += ` AND source = $${paramCount}`;
      params.push(source);
      paramCount++;
    }

    if (user_id) {
      query += ` AND user_id = $${paramCount}`;
      params.push(user_id);
      paramCount++;
    }

    if (start_date) {
      query += ` AND timestamp >= $${paramCount}`;
      params.push(start_date);
      paramCount++;
    }

    if (end_date) {
      query += ` AND timestamp <= $${paramCount}`;
      params.push(end_date);
      paramCount++;
    }

    if (search) {
      query += ` AND message ILIKE $${paramCount}`;
      params.push(`%${search}%`);
      paramCount++;
    }

    // Add ordering and pagination
    query += ` ORDER BY timestamp DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(parseInt(limit), parseInt(offset));

    console.log('Query:', query);
    console.log('Params:', params);

    const result = await pool.query(query, params);

    // Get total count for pagination (simpler version without complex substring)
    let countQuery = 'SELECT COUNT(*) FROM logs WHERE 1=1';
    const countParams = params.slice(0, -2); // Remove LIMIT and OFFSET params

    // Rebuild WHERE clause for count
    let countParamIndex = 1;
    if (level) {
      countQuery += ` AND level = $${countParamIndex}`;
      countParamIndex++;
    }
    if (source) {
      countQuery += ` AND source = $${countParamIndex}`;
      countParamIndex++;
    }
    if (user_id) {
      countQuery += ` AND user_id = $${countParamIndex}`;
      countParamIndex++;
    }
    if (start_date) {
      countQuery += ` AND timestamp >= $${countParamIndex}`;
      countParamIndex++;
    }
    if (end_date) {
      countQuery += ` AND timestamp <= $${countParamIndex}`;
      countParamIndex++;
    }
    if (search) {
      countQuery += ` AND message ILIKE $${countParamIndex}`;
      countParamIndex++;
    }

    const countResult = await pool.query(countQuery, countParams);

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        total: parseInt(countResult.rows[0].count),
        limit: parseInt(limit),
        offset: parseInt(offset)
      }
    });
  } catch (err) {
    console.error('Error fetching logs:', err);
    res.status(500).json({ error: 'Failed to fetch logs', details: err.message });
  }
};

// READ - Get single log by ID
export const getLogById = async (req, res) => {
  try {
    const { id } = req.params;

    const query = 'SELECT * FROM logs WHERE id = $1';
    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Log not found' });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    console.error('Error fetching log:', err);
    res.status(500).json({ error: 'Failed to fetch log' });
  }
};

// UPDATE - Modify existing log
export const updateLog = async (req, res) => {
  try {
    const { id } = req.params;
    const { level, message, source, user_id, metadata } = req.body;

    const updates = [];
    const params = [];
    let paramCount = 1;

    if (level) {
      updates.push(`level = $${paramCount}`);
      params.push(level);
      paramCount++;
    }

    if (message) {
      updates.push(`message = $${paramCount}`);
      params.push(message);
      paramCount++;
    }

    if (source !== undefined) {
      updates.push(`source = $${paramCount}`);
      params.push(source);
      paramCount++;
    }

    if (user_id !== undefined) {
      updates.push(`user_id = $${paramCount}`);
      params.push(user_id);
      paramCount++;
    }

    if (metadata !== undefined) {
      updates.push(`metadata = $${paramCount}`);
      params.push(JSON.stringify(metadata));
      paramCount++;
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    const query = `
      UPDATE logs
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;
    params.push(id);

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Log not found' });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    console.error('Error updating log:', err);
    res.status(500).json({ error: 'Failed to update log' });
  }
};

// DELETE - Remove log
export const deleteLog = async (req, res) => {
  try {
    const { id } = req.params;

    const query = 'DELETE FROM logs WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Log not found' });
    }

    res.json({
      success: true,
      message: 'Log deleted successfully',
      data: result.rows[0]
    });
  } catch (err) {
    console.error('Error deleting log:', err);
    res.status(500).json({ error: 'Failed to delete log' });
  }
};

// GET STATISTICS
export const getLogStats = async (req, res) => {
  try {
    const statsQuery = `
      SELECT
        COUNT(*) as total_logs,
        COUNT(*) FILTER (WHERE level = 'error') as error_count,
        COUNT(*) FILTER (WHERE level = 'warn') as warn_count,
        COUNT(*) FILTER (WHERE level = 'info') as info_count,
        COUNT(*) FILTER (WHERE level = 'debug') as debug_count,
        COUNT(DISTINCT source) as unique_sources,
        COUNT(DISTINCT user_id) as unique_users,
        MIN(timestamp) as oldest_log,
        MAX(timestamp) as newest_log
      FROM logs
    `;

    const result = await pool.query(statsQuery);

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
};
