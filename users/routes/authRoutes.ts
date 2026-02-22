import { NextFunction, Router, Request, Response } from "express";
import {validate, loginValidations, registerValidations} from '../middleware/validation'
import {login, register} from "../controllers/authController";

const router = Router()

router.post('/register', (req:Request, res:Response, next:NextFunction) => {
    next();
}, ...registerValidations, validate, register )
router.post('/login', loginValidations, validate, login)

export default router