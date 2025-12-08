import express from 'express';
import { diagnoseLogs, analyzePattern } from '../controllers/diagnoseController.js';

const router = express.Router();

/**
 * @swagger
 * /api/diagnose:
 *   post:
 *     summary: Diagnose logs using AI
 *     tags: [Diagnostics]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               log_ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *               filters:
 *                 type: object
 *     responses:
 *       200:
 *         description: Diagnostic results
 */
router.post('/', diagnoseLogs);

/**
 * @swagger
 * /api/diagnose/pattern:
 *   post:
 *     summary: Analyze error patterns
 *     tags: [Diagnostics]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               time_range:
 *                 type: string
 *               level:
 *                 type: string
 *     responses:
 *       200:
 *         description: Pattern analysis results
 */
router.post('/pattern', analyzePattern);

export default router;
