// src/routes/logs.js
import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { parseStack } from '../services/extractor.js';
import { saveLog } from '../services/storage/postgres.js'; // or postgres.js
import { generateSuggestion } from '../services/ai.js';

const router = express.Router();

// Save a log (called by SDK)
router.post('/logs', async (req, res) => {
  try {
    const payload = req.body; // expected: { level, message, stack, metadata }
    const error = { stack: payload.stack || payload.message || '' };
    const parsed = parseStack(error);

    const suggestedFix = await generateSuggestion({
      message: parsed.message,
      file: parsed.file,
      line: parsed.line,
      stack: parsed.stack
    });

    const logRecord = {
      level: payload.level || 'error',
      message: parsed.message,
      file: parsed.file,
      line: parsed.line,
      column: parsed.column,
      stack: parsed.stack,
      suggestedFix,
      metadata: payload.metadata || {},
      timestamp: new Date()
    };

    const stored = await saveLog(logRecord);
    res.status(201).json({ ok: true, id: stored.id || stored._id });
  } catch (err) {
    console.error('Failed to store log', err);
    res.status(500).json({ ok: false });
  }
});

// code-snippet: GET /code-snippet?file=src/foo.js&line=42&context=10
router.get('/code-snippet', async (req, res) => {
  try {
    const { file, line = 1, context = 8 } = req.query;
    if (!file) return res.status(400).json({ error: 'file required' });

    // IMPORTANT: restrict to repository root or configured source dir
    const REPO_ROOT = process.env.REPO_ROOT || process.cwd(); // configure in env
    const abs = path.resolve(REPO_ROOT, file);

    if (!abs.startsWith(REPO_ROOT)) {
      return res.status(403).json({ error: 'forbidden' });
    }

    // optional: check file exists & not binary
    const content = await fs.readFile(abs, 'utf8');
    const lines = content.split('\n').map(l => l.replace(/\t/g, '    '));
    const ln = Math.max(1, Number(line));
    const ctx = Math.min(50, Math.max(0, Number(context)));
    const start = Math.max(0, ln - 1 - ctx);
    const end = Math.min(lines.length, ln - 1 + ctx + 1);
    const snippet = lines.slice(start, end);

    res.json({
      file: path.relative(REPO_ROOT, abs),
      line: ln,
      startLine: start + 1,
      snippet
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'failed' });
  }
});

export default router;
