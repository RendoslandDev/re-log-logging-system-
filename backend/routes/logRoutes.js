import express from 'express';
import {
  createLog,
  getLogs,
  getLogById,
  updateLog,
  deleteLog,
  getLogStats,
  createEnhancedLog,
  getCodeSnippet,
  regenerateAIAnalysis
} from '../controllers/logController.js';



const router = express.Router();

/**
 * @swagger
 * /api/logs:
 *   post:
 *     summary: Create a new log entry
 *     tags: [Logs]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - level
 *               - message
 *             properties:
 *               level:
 *                 type: string
 *                 enum: [info, warn, error, debug]
 *               message:
 *                 type: string
 *               source:
 *                 type: string
 *               user_id:
 *                 type: string
 *               metadata:
 *                 type: object
 *     responses:
 *       201:
 *         description: Log created successfully
 */
router.post('/', createLog);

/**
 * @swagger
 * /api/logs:
 *   get:
 *     summary: Get all logs with filtering
 *     tags: [Logs]
 *     parameters:
 *       - in: query
 *         name: level
 *         schema:
 *           type: string
 *       - in: query
 *         name: source
 *         schema:
 *           type: string
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 100
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *     responses:
 *       200:
 *         description: List of logs
 */
router.get('/', getLogs);

/**
 * @swagger
 * /api/logs/stats:
 *   get:
 *     summary: Get log statistics
 *     tags: [Logs]
 *     responses:
 *       200:
 *         description: Log statistics
 */
router.get('/stats', getLogStats);

/**
 * @swagger
 * /api/logs/{id}:
 *   get:
 *     summary: Get a specific log by ID
 *     tags: [Logs]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Log details
 *       404:
 *         description: Log not found
 */
router.get('/:id', getLogById);

/**
 * @swagger
 * /api/logs/{id}:
 *   put:
 *     summary: Update a log entry
 *     tags: [Logs]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Log updated successfully
 */
router.put('/:id', updateLog);

/**
 * @swagger
 * /api/logs/{id}:
 *   delete:
 *     summary: Delete a log entry
 *     tags: [Logs]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Log deleted successfully
 */
router.delete('/:id', deleteLog);

/**
 * @swagger
 * /api/logs/{id}/snippet:
 *   get:
 *     summary: Get code snippet around error line
 *     tags: [Logs]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: lines
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of lines to show before/after error
 *     responses:
 *       200:
 *         description: Code snippet with highlighted error line
 *       404:
 *         description: Code snippet not available
 */
router.get('/:id/snippet', getCodeSnippet);


/**
 * @swagger
 * /api/logs/{id}/analyze:
 *   post:
 *     summary: Regenerate AI analysis for a log
 *     tags: [Logs]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: AI analysis regenerated successfully
 */
router.post('/:id/analyze', regenerateAIAnalysis);




/**
 * @swagger
 * /api/logs/enhanced:
 *   post:
 *     summary: Create enhanced log with automatic error extraction
 *     tags: [Logs]
 *     description: Automatically extracts file, line, column, and code snippet from errors
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - level
 *               - message
 *             properties:
 *               level:
 *                 type: string
 *                 enum: [info, warn, error, debug, fatal]
 *               message:
 *                 type: string
 *               error:
 *                 type: object
 *                 properties:
 *                   name:
 *                     type: string
 *                   message:
 *                     type: string
 *                   stack:
 *                     type: string
 *               source:
 *                 type: string
 *               environment:
 *                 type: string
 *               metadata:
 *                 type: object
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       201:
 *         description: Enhanced log created with error analysis
 */
router.post('/enhanced', createEnhancedLog);

export default router;


// **Explanation:**
// - Defines all routes for log operations (CRUD - Create, Read, Update, Delete)
// - Swagger comments generate API documentation automatically
// - Each route delegates to a controller function
// - Query parameters enable filtering (by level, source, date range, pagination)

// ---
