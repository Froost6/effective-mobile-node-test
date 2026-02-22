export interface ValidationErrorDetail {
    field: string;
    message: string;
}

export class AppError extends Error {
    public statusCode:number
    public isOperational:boolean
    
    constructor(message:string, statusCode:number) {
        super(message)
        this.statusCode = statusCode
        this.isOperational = true
        Error.captureStackTrace(this, this.constructor)
    }
}

export class ValidationError extends AppError {
    public errors?:ValidationErrorDetail[]
    
    constructor(message:string, errors?:ValidationErrorDetail[]) {
        super(message, 400)
        this.name = "ValidationError"
        this.errors = errors
    }
}

export class AuthenticationError extends AppError {
    constructor(message = "Ошибка авторизации") {
        super(message, 401)
        this.name = 'AuthenticationError'
    }
}

export class AuthorizationError extends AppError {
    constructor(message = "Ошибка доступа") {
        super(message, 403)
        this.name = 'AuthorizationError'
    }
}


export class NotFoundError extends AppError {
    constructor(resource = 'Ресурс') {
        super(`${resource} не найден`, 404)
        this.name = 'NotFoundError'
    }
}

export class InternalServerError extends AppError {
    constructor(message: string = 'Внутренняя ошибка сервера') {
        super(message, 500);
        this.name = 'InternalServerError';
    }
}

