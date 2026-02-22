import jwt from 'jsonwebtoken'
import { AuthenticationError, AuthorizationError, ValidationError } from '../utils/errors'
import User from '../models/User'
import { Request, Response, NextFunction } from 'express';

declare global {
    namespace Express {
        interface Request {
            user?: User
        }
    }
}

const protect = async (req: Request, res: Response, next:NextFunction) => {
    try {
        let token;

        if (req.headers.authorization  &&  req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1]
        }

        if (!token) {
            throw new AuthenticationError('Токен не предоставлен')
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id:string }

        const user = await User.findByPk(decoded.id)

        if (!user) {
            throw new AuthenticationError('Пользователь не найден');
        }

        if (user.status === 'inactive') {
            throw new AuthorizationError('Аккаунт деактивирован');
        }

        req.user = user;

        next();
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            next(new AuthenticationError('Недействительный токен'));
        } else if (error instanceof jwt.TokenExpiredError) {
            next(new AuthenticationError('Срок действия токена истек'));
        } else {
            next(error);
        }
    }
}

const isAdmin = (req:Request, res:Response, next:NextFunction) => {
    if (req.user && req.user.role === 'admin') {
        next()
    } else {
        next(new AuthorizationError('Требуются права администратора'))
    }
}

const authorize = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.user) {
            return next(new AuthenticationError('Не авторизован'));
        }

        if (!roles.includes(req.user.role)) {
            return next(new AuthorizationError('Недостаточно прав'));
        }

        next();
    };
};

const canAccessUser = (req:Request, res:Response, next:NextFunction) => {
    const userId = req.params.id
    if (!userId) {
        return next(new ValidationError('ID пользователя не указан'))
    }

    if (typeof userId != 'string' ) {
        return next(new ValidationError('Поле ID должно быть строкой '))
    }

    if (req.user?.role === "admin" || req.user!.id === userId) {
        next()
    } else {
        next(new AuthorizationError('Нет доступа к запрашиваемому пользователю'))
    }
}

export default  { protect, isAdmin ,authorize, canAccessUser};