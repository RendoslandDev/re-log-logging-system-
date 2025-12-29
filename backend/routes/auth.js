import express from 'express';
import { register, login, logout, getCurrentUser } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();


/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register user
 *     tags: [Auth]
 */
router.post('/register', register);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: login user
 *     tags: [Auth]
 */
router.post('/login', login);

/**
 * @swagger
 * /auth/logout:
  *   post:
 *     summary: Logout user
 *     security:
 *       - bearerAuth: []
 *     tags: [Auth]
 */
router.post('/logout', authenticate, logout);

/**
 * @swagger
  * /auth/me:
 *   get:
 *     summary: Get current user
 *     security:
 *       - bearerAuth: []
 *     tags: [Auth]
 */
router.get('/me', authenticate, getCurrentUser);

export default router;
