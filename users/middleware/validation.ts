import { body, validationResult, ValidationChain } from "express-validator";
import { ValidationError } from "../utils/errors";
import { Request, Response, NextFunction } from "express";

interface FormattedValidationError {
    field: string;
    message: string;
}

export const validate = (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    
    if (errors.isEmpty()) {
        return next();
    }
    const extractedErrors: FormattedValidationError[] = errors.array().map(err => ({
        field: err.type === 'field' ? err.path : err.type,
        message: err.msg
    }));
    
    return next(new ValidationError('Errors:', extractedErrors));
};


export const registerValidations = [
    body('Name')
    .trim()
    .notEmpty()
    .withMessage('Имя обязательно')
    .isLength({min:1, max:20}).withMessage('Длинна должна быть не менее двух и не более 20 символов'),

    body('LastName')
    .trim()
    .notEmpty()
    .withMessage('Фамилия обязательно')
    .isLength({min:1, max:20}).withMessage('Длинна должна быть не менее двух и не более 20 символов'),

    body('patronomic')
    .optional()
    .custom((value) => {
        if (!value || value === '') {
            return true;
        }

        if (value.length < 2) {
            throw new Error('Отчество слишком короткое');
        }
        if (value.length > 20) {
            throw new Error('Отчество слишком длинное');
        }
        return true;
    }),

    body('email')
    .trim()
    .notEmpty().withMessage('Поле обязательно')
    .isEmail().withMessage('Некорректный формат email')
    .normalizeEmail(),

    body('birthDate')
    .notEmpty().withMessage('Введите дату рождения')
    .isISO8601().withMessage('Неверный формат, используйте гггг-мм-дд')
    .custom(value => {
        const date = new Date(value);
        const now = new Date();
        if (date > now) {
            throw new Error('Дата не может быть в будущем');
        }
        return true;
    }),

    body('password')
    .notEmpty().withMessage('Введите пароль')
    .isLength({ min: 5 }).withMessage('Пароль должен содержать более 5 символов')
]

export const loginValidations = [
    body('email')
    .trim()
    .notEmpty().withMessage('Введите email')
    .isEmail().withMessage('Укажите правильный формат почты')
    .normalizeEmail(),

    body('password')
    .notEmpty().withMessage('Введите пароль')
]

