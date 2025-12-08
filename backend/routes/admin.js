import express from 'express';
import {
  getAllUsers,
  createUser,
  deleteUser,
  getAuditLog
} from '../controllers/adminController.js';

const router = express.Router();

/**
 * @swagger
 * /api/admin/users:
 *   get:
 *     summary: Get all admin users
 *     tags: [Admin]
 */
router.get('/users', getAllUsers);

/**
 * @swagger
 * /api/admin/users:
 *   post:
 *     summary: Create new admin user
 *     tags: [Admin]
 */
router.post('/users', createUser);

/**
 * @swagger
 * /api/admin/users/{id}:
 *   delete:
 *     summary: Delete admin user
 *     tags: [Admin]
 */
router.delete('/users/:id', deleteUser);

/**
 * @swagger
 * /api/admin/audit:
 *   get:
 *     summary: Get audit log
 *     tags: [Admin]
 */
router.get('/audit', getAuditLog);

export default router;