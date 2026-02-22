import express, { Express, Request, Response, NextFunction } from "express";
import dotenv from 'dotenv';
import helmet from "helmet";
import { AppError, ValidationError, AuthenticationError, AuthorizationError, NotFoundError } from './utils/errors';
import cors from 'cors';
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';

dotenv.config();

const app: Express = express();


app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(helmet());
app.use(cors());


if (process.env.NODE_ENV === 'development') {
    app.use((req: Request, res: Response, next: NextFunction) => {
        next();
    });
}

app.use('/api/auth', (req:Request, res:Response, next:NextFunction) => {
    next();
}, authRoutes,);

app.use('/api/users', userRoutes);

app.get('/api/health', (req: Request, res: Response) => {
    res.status(200).json({
        status: 'success',
        message: 'Сервер запущен',
        timestamp: new Date().toISOString()
    });
});

app.use((req: Request, res: Response, next: NextFunction) => {
    next(new NotFoundError(`Маршрут ${req.originalUrl} не найден`));
});

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    const statusCode = err.statusCode || 500;
    const message = err.message || 'Внутренняя ошибка сервера';

    console.error(`${statusCode} - ${message}`, {
        stack: err.stack,
        url: req.originalUrl,
        method: req.method,
        ip: req.ip,
        name:err.name
    });

    const response:any = {
        status:statusCode >= 500 ? 'error' : 'fail',
        message
    }

    if (err.errors) {
        response.errors = err.errors
    }

    if (process.env.NODE_ENV === "development") {
        response.stack = err.stack
    }

    res.status(statusCode).json(response)
});

export default app;