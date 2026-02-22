import { Router } from "express";
import userController from '../controllers/userController'
import auth from '../middleware/auth'

const router = Router()

router.use(auth.protect)

router.get('/', auth.isAdmin, userController.getAllUsers);
router.get('/:id', auth.canAccessUser, userController.getUserById);
router.patch('/:id/block', auth.canAccessUser, userController.blockUser);

export default router