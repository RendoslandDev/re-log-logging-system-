import
{
    getAllUsers,
    createUser,
    getAuditLogUser
} from '../controllers/userController.js'

const router = express.Router();



/**
 * @swagger
 * /api/users:
 *  get:
 *    summary:Get all users
 *    tags: [user]
 */
router.get('/users', getAllUsers);


/**
 * @swagger
 * /api/users:
 *  post:
 *    summary:Create all users
 *    tags: [user]
 */
router.get('/users', createUser);

/**
 * @swagger
 * /api/users/{id}:
 *  delete:
 *    summary:Delete  user
 *    tags: [user]
 */
router.get('/users/:id', deleteUser);


/**
 * @swagger
 * /api/users/audit:
 *  get:
 *    summary:Get audit log
 *    tags: [user]
 */
router.get('/audit', getAuditLogUser);



export default router;
