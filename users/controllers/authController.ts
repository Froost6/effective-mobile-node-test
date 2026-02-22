import jwt from "jsonwebtoken";
import User, {UserCreationAttributes} from "../models/User";
import { hashPassword } from "../utils/hashPassword";
import { AuthenticationError, AuthorizationError, ValidationError } from "../utils/errors";
import { Response, Request, NextFunction } from "express";

export interface RegisterUserDTO {
    Name: string;
    LastName: string;
    patronomic?: string;
    email: string;
    birthDate: string;
    password: string;
}

interface TokenPayload {
    id: string;
    email: string;
    role: string;
}

const generateToken = (user:User) => {
    const payload: TokenPayload = {
            id:user.id,
            email:user.email,
            role:user.role
        }


    const secret = process.env.JWT_SECRET
    if (!secret) {
        throw new Error('JWT secret не найден')
    }

    const options:jwt.SignOptions = {
        expiresIn: '7d',
        algorithm: 'HS256'
    }

    return jwt.sign(payload, secret, options)
}

export const register = async (req:Request<{},{}, RegisterUserDTO>, res:Response, next:NextFunction) => {
    try {
        const { Name, LastName, patronomic, email, birthDate, password} = req.body

        if (!Name || !LastName || !email || !birthDate || !password) {
            throw new ValidationError('Missing required fields');
        }
        
        const normalizeEmail = email.trim().toLocaleLowerCase()
        const existingUser = await User.findOne({where: {email: normalizeEmail}})
        if (existingUser) {
            throw new ValidationError('Пользователь с таким email уже существует')
        }
        
        const hashedPassword = await hashPassword(password)
        const userData:UserCreationAttributes = {
            Name: Name.trim(),
            LastName: LastName.trim(),
            Patronomic: patronomic?.trim() || null,
            email: normalizeEmail,
            birthDate: birthDate,
            password:hashedPassword,
            role:'user',
            status: 'active'
        };

        const user = await User.create(userData)

        if (!user) {
            throw new Error('не удалось создать пользователя')
        }

        const token = generateToken(user)
        
        const userResponse = user.toJSON()

        res.status(201).json({
            success:true,
            data: {
                user: userResponse,
                token
            }
        })
    } catch (error) {
        next(error)
    }
}

export const login = async (req:Request, res: Response, next: NextFunction) => {
    try {
        const { email, password } = req.body
        
        const user = await User.findOne({ where:{email}})
        if (!user) {
            throw new AuthenticationError('Неверный email или пароль')
        }

        if(user.status != 'active') {
            throw new AuthenticationError('Пользователь удален или заблокирован')
        }

        const isValidPassword = await user.ValidatePassword(password)
        if (!isValidPassword) {
            throw new AuthenticationError('Неверный email или пароль')
        }

        const token = generateToken(user)

        const userResponse = user.toJSON()

        res.json({
            status: 'success',
            data: {
                user:userResponse,
                token
            }
        })
    } catch (error) {
        console.log('Ошибка авторизации')
        next(error)
    }
}
