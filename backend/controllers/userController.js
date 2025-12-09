import pool from '../config/db.js';
import crypto from 'crypto';



const hashPassword = (password) => {
  return crypto.createHash('sha256').update(password).digest('hex');
};


// getting users
export const getAllUsers = async (req , res) =>{

    try {
        const query = `
          SELECT id , username , email, role , creates_at,  last_login  FROM users
        `;
        const result = await pool.query(query);

        res.json({
            success: true,
            data: result.rows
        })
    } catch (err) {
 console.error('Error fetching users:', err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }

}

///creating users
export const createUser= async (req, res)=>{
    try {
        const {id ,username , password, email , role ='viewer', company , } = req.body;
     if (!username || !password || !email) {
      return res.status(400).json({ error: 'Username, password, and email required' });
    }

    const password_hash = hashPassword(password);

    const query = `
     SELECT INTO users( username , password_hash , email , role, company )
     VALUES($1 , $2, $3, $4, $5)
     RETURNING id , username , email , role ,company, created_at
    `;

    const result = await pool.query(query, [username , password_hash , email, role, company]);

    re.json({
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
}


// deleting a user

export const deleteUser = async(req, res) => {
    try {
        const {id} = req.params;

        const query = `DELETE FROM users WHERE id = $1 RETURNING username`;
        const result = await pool.query(query, [id]);

        if(result.rows.length === 0){
            return res.status(404).json({error: 'User not found'});
        }

       res.json({
      success: true,
      message: `User ${result.rows[0].username} deleted successfully`
    });
  } catch (err) {
    console.error('Error deleting user:', err);
    res.status(500).json({ error: 'Failed to delete user' });
  }
}



export const getAuditLogUser = async(req, res ) => {
    const {limit = 100 , offset = 0 } = req.body;

    const query = ``;
}
