import pool from '../config/db.js';
import crypto from 'crypto';

// Simple password hashing (use bcrypt in production!)
const hashPassword = (password) => {
  return crypto.createHash('sha256').update(password).digest('hex');
};
export const getAllUsers = async (req, res) => {
  try {
    const query = 'SELECT id, username, email, role, created_at, last_login FROM admin_users';
    const result = await pool.query(query);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

//list of admin users (excludes password hashes)
export const createUser = async (req, res) => {
  try {
    const { username, password, email, role = 'viewer' } = req.body;

    if (!username || !password || !email) {
      return res.status(400).json({ error: 'Username, password, and email required' });
    }

    const password_hash = hashPassword(password);

    const query = `
      INSERT INTO admin_users (username, password_hash, email, role)
      VALUES ($1, $2, $3, $4)
      RETURNING id, username, email, role, created_at
    `;

    const result = await pool.query(query, [username, password_hash, email, role]);

    res.status(201).json({
      success: true,
      data: result.rows[0]
    });
  } catch (err) {
    if (err.code === '23505') { // Unique violation
      return res.status(409).json({ error: 'Username or email already exists' });
    }
    console.error('Error creating user:', err);
    res.status(500).json({ error: 'Failed to create user' });
  }
};


//removes admins user by id
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const query = 'DELETE FROM admin_users WHERE id = $1 RETURNING username';
    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      message: `User ${result.rows[0].username} deleted successfully`
    });
  } catch (err) {
    console.error('Error deleting user:', err);
    res.status(500).json({ error: 'Failed to delete user' });
  }
};

export const getAuditLog = async (req, res) => {
  try {
    const { limit = 100, offset = 0 } = req.query;

    const query = `
    P
      SELECT
        al.*,
        au.username
      FROM audit_log al
      LEFT JOIN admin_users au ON al.admin_user_id = au.id
      ORDER BY timestamp DESC
      LIMIT $1 OFFSET $2
    `;

    const result = await pool.query(query, [limit, offset]);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (err) {
    console.error('Error fetching audit log:', err);
    res.status(500).json({ error: 'Failed to fetch audit log' });
  }
};


// **Explanation:**
// - **getAllUsers**: Returns list of admin users (excludes password hashes)
// - **createUser**: Creates new admin with hashed password
// - **deleteUser**: Removes admin user by ID
// - **getAuditLog**: Retrieves audit trail with JOIN to get usernames
// - Note: Uses simple SHA-256 hashing (use bcrypt in production!)

// ---
