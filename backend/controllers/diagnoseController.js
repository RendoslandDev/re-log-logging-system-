
import pool from '../config/db.js';

export const diagnoseLogs = async (req, res) => {
  try {
    const { log_ids, filters } = req.body;

    let query = 'SELECT * FROM logs WHERE ';
    const params = [];

    if (log_ids && log_ids.length > 0) {
      query += 'id = ANY($1)';
      params.push(log_ids);
    } else if (filters) {
      // Build filter query
      const conditions = [];
      let paramCount = 1;

      if (filters.level) {
        conditions.push(`level = $${paramCount}`);
        params.push(filters.level);
        paramCount++;
      }

      if (filters.start_date) {
        conditions.push(`timestamp >= $${paramCount}`);
        params.push(filters.start_date);
        paramCount++;
      }

      if (filters.end_date) {
        conditions.push(`timestamp <= $${paramCount}`);
        params.push(filters.end_date);
        paramCount++;
      }

      query += conditions.join(' AND ');
    } else {
      return res.status(400).json({ error: 'Either log_ids or filters required' });
    }

    query += ' ORDER BY timestamp DESC LIMIT 100';

    const result = await pool.query(query, params);

    // Simple pattern analysis
    const logs = result.rows;
    const analysis = {
      total_logs: logs.length,
      severity_distribution: {},
      common_sources: {},
      time_distribution: {},
      recommendations: []
    };

    // Analyze severity
    logs.forEach(log => {
      analysis.severity_distribution[log.level] =
        (analysis.severity_distribution[log.level] || 0) + 1;

      if (log.source) {
        analysis.common_sources[log.source] =
          (analysis.common_sources[log.source] || 0) + 1;
      }
    });

    // Generate recommendations
    if (analysis.severity_distribution.error > 10) {
      analysis.recommendations.push({
        type: 'critical',
        message: 'High error rate detected. Immediate investigation recommended.'
      });
    }

    if (analysis.severity_distribution.warn > 50) {
      analysis.recommendations.push({
        type: 'warning',
        message: 'Many warnings detected. Consider reviewing system health.'
      });
    }

    res.json({
      success: true,
      data: {
        logs: logs,
        analysis: analysis
      }
    });
  } catch (err) {
    console.error('Error diagnosing logs:', err);
    res.status(500).json({ error: 'Failed to diagnose logs' });
  }
};

export const analyzePattern = async (req, res) => {
  try {
    const { time_range = '24h', level = 'error' } = req.body;

    // Convert time_range to hours
    const hours = parseInt(time_range) || 24;

    const query = `
      SELECT
        date_trunc('hour', timestamp) as hour,
        COUNT(*) as count,
        array_agg(DISTINCT source) as sources
      FROM logs
      WHERE
        level = $1 AND
        timestamp >= NOW() - INTERVAL '${hours} hours'
      GROUP BY hour
      ORDER BY hour DESC
    `;

    const result = await pool.query(query, [level]);

    // Detect spikes
    const hourly_counts = result.rows.map(r => r.count);
    const avg = hourly_counts.reduce((a, b) => a + b, 0) / hourly_counts.length;
    const spikes = result.rows.filter(r => r.count > avg * 2);

    res.json({
      success: true,
      data: {
        time_range: `${hours}h`,
        level: level,
        hourly_data: result.rows,
        average_per_hour: Math.round(avg),
        spikes: spikes,
        trend: hourly_counts[0] > hourly_counts[hourly_counts.length - 1] ? 'increasing' : 'decreasing'
      }
    });
  } catch (err) {
    console.error('Error analyzing pattern:', err);
    res.status(500).json({ error: 'Failed to analyze pattern' });
  }
};


// **Explanation:**
// - **diagnoseLogs**: Analyzes logs based on IDs or filters
// - Calculates severity distribution, common sources
// - Generates automated recommendations based on thresholds
// - **analyzePattern**: Groups logs by hour to detect spikes/trends
// - Uses `date_trunc` to aggregate by time periods
// - Compares current counts to average to detect anomalies

// ---
