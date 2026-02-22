import { WhereOptions, Op } from "sequelize";
import User, { UserAttributes } from "../models/User";
import { NotFoundError, AuthorizationError, ValidationError } from "../utils/errors";
import { Request, Response, NextFunction } from "express";



const getUserById = async (req:Request, res:Response, next:NextFunction) => {
    try {
        const { id } = req.params
        if(!id) {
            throw new Error('ID пользователя не указан')
        } 

        if (Array.isArray(id)) {
            throw new Error('Некорректный формат ID')
        }

        const typeId = id as string
        const user = await User.findByPk(typeId)
        if (!user) {
            throw new NotFoundError('Пользователь не найден')
        }

        res.json({
            status: 'success',
            data: { user }
        })

    } catch (error) {
        next(error)
    }
}

type UserWhereOptions = WhereOptions<UserAttributes> & {
    [Op.or]?: Array<{
        [ket:string]: {
            [Op.iLike]:string;
        }
    }>
}

const getAllUsers = async (req:Request, res:Response, next:NextFunction) => {
    try {
        const { page = '1', limit = '10', search} = req.query as {
            page?:string,
            limit?:string;
            search?: string;
        }
        const pageNum = parseInt(page)
        const limitNum = parseInt(limit)

        const offset = (pageNum - 1) * limitNum

        const where:UserWhereOptions = {}

        if (search && typeof search === 'string' && search.trim()) {
            const searchTerm = search.trim()    
            where[Op.or] = [
                {email:{[Op.iLike]:`%${searchTerm}%`}}
            ]
        }

        const { count, rows:users } = await User.findAndCountAll({
            where,
            limit: limitNum,
            offset,
            order: [['createdAt', 'DESC']],
            attributes: { exclude: ['password'] }
        })

        res.status(200).json({
            status:'success',
            data: {
                users,
                pagination: {
                    total:count,
                    page: pageNum,
                    pages: Math.ceil(count / limitNum),
                    limit: limitNum,
                    hasNext:pageNum < Math.ceil(count / limitNum),
                    hasPrev: pageNum > 1
                }
            }
        })
    } catch(error) {
        next(error)
    }
}

const blockUser = async (req:Request, res:Response, next:NextFunction) => {
    try {
        const { id } = req.params
        const { status } = req.body
        const currentUser = req.user
        
        if (!currentUser) {
            throw new AuthorizationError('Необходима авторизация')
        }

        if(!id) {
            throw new ValidationError('У пользователя нет айди')
        }

        if (!status) {
            throw new Error('Статус не указан')
        }

        if (!['active', 'inactive'].includes(status)) {
            throw new ValidationError(
                'Некорректный статус. Допустимые значения: active, inactive'
            );
        }
        const typeId = id as string
        const user = await User.findByPk(typeId)
        if (!user) {
            throw new NotFoundError(`Пользователь с id ${id} не найден`)
        }

        const isAdmin = currentUser.role === 'admin'
        const isSelf = currentUser.id === id
        
        if (!isAdmin && !isSelf) {
            throw new AuthorizationError('Вы можете заблокировать только свой аккаунт')
        }

        if (isAdmin && isSelf && status === "inactive") {
            throw new AuthorizationError('Администратор не может заблокировать сам себя')
        }

        if (user.status === status) {
            res.status(200).json({
                status: 'success',
                data: {
                    user,
                    message: `Пользователь уже ${status === 'active' ? 'активен' : 'заблокирован'}`
                }
            })
            return
        }
        user.status = status
        await user.save()

        const updatedUser = await User.findByPk(typeId, {
            attributes: { exclude: ['password'] }
        })

        res.status(200).json({
            status: 'success',
            data: {
                user: updatedUser,
                message: status === 'inactive' ? 'Пользователь успешно заблокирован' : 'Пользователь успешно разблокирован'
            }
        })

    } catch(error) {
        next(error)
    }
}

export default { getAllUsers, getUserById, blockUser}