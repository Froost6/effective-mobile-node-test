import { DataTypes, Model, Optional } from 'sequelize'
import { sequelize } from '../config/database'
import bcrypt from 'bcryptjs'

export interface UserAttributes {
    id?: string;
    Name: string;
    LastName: string;
    Patronomic: string | null,
    email: string;
    birthDate: string;
    password: string;
    role?: 'admin' | 'user';
    status?: 'active' | 'inactive';
}

export interface UserCreationAttributes extends Optional<UserAttributes, 'id' | 'role' | 'status' | 'Patronomic'> {}


class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
    public id!: string;
    public Name!: string;
    public LastName!: string;
    public Patronomic!: string | null;
    public email!: string;
    public birthDate!: string;
    public password!: string;
    public role!: 'admin' | 'user';
    public status!: 'active' | 'inactive';
    
    public readonly createdAt!: Date;
    public readonly updatedAt!: Date;

    //проверка пароля
    async ValidatePassword(password:string): Promise<boolean> {
        return bcrypt.compare(password, this.password)
    }

    //Преобразование в json
    public toJSON(): object {
        const { password, ...safeValues } = this.get()
        return safeValues
    }
}


User.init({
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        allowNull: false,
    },
    Name: {
        type: DataTypes.STRING,
        allowNull: false,
        field:'name',
        validate: {
            notEmpty: {
                msg: "Это обязательное поле"
            },
            coustomLen(value:string){
                if (value.length <= 1) {
                    throw new Error('Имя слишком короткое')
                }
                if (value.length > 20) {
                    throw new Error('Им слишком длинное')
                }
            },
        },
    },
    LastName: {
        type: DataTypes.STRING,
        allowNull: false,
        field:'last_name',
        validate: {
            notEmpty: {
                msg: "Это обязательное поле"
            },
            coustomLen(value:string){
                if (value.length <= 2) {
                    throw new Error('Поле слишком короткое')
                }
                if (value.length > 20) {
                    throw new Error('Поле слишком длинное')
                }
            },
        }
    },
    Patronomic: {
        type: DataTypes.STRING,
        allowNull: true,
        field:'patronomic',
        validate: {
            customLen(value:string | null){
                if (value === null || value === undefined) {
                    return
                }
                if (value.length <= 3 && value.length >= 1) {
                    throw new Error('Поле слишком короткое')
                }
                if (value.length > 20) {
                    throw new Error('Поле слишком длинное')
                }
            },
        }
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
            isEmail: {
                msg: 'некорректный email'
            },
            notEmpty: {
                msg: 'Это обязательное поле'
            },
            hasDot(value:string){
                if(!value.includes('.') || !value.includes('@')) {
                    throw new Error('Некоректный адрес почты')
                }
            }
        }    
    },
    birthDate:{
        type: DataTypes.DATEONLY,
        allowNull:false,
        field: 'birth_date',
        validate: {
            isDate: {
                args: true,
                msg: 'некорректная дата рождения'
            },
            isBefore: {
                args: new Date().toISOString().split('T')[0],
                msg: 'Неверная дата рождения'
            }
        }
    },
    password: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            notEmpty: {
                msg: 'Поле не может быть пустым'
            },
            customLen(value:string) {
                if (value.length < 5) {
                    throw new Error('пароль слишком короткий, минимальная длина 5 символов')
                }

                const hasLetter = /[a-zA-Za-яА-Я]/.test(value)
                const hasDigit = /\d/.test(value)

                if (!hasLetter || !hasDigit) {
                    throw new Error('Пароль должен содержать хотя бы одну цифру и букву')
                }
            }
        }
    },
    role: {
        type: DataTypes.ENUM('admin','user'),
        defaultValue: 'user',
        allowNull: false
    },
    status:{
        type: DataTypes.ENUM('active','inactive'),
        defaultValue: 'active',
        allowNull: false,
    }
}, {
    sequelize,
    tableName: 'users',
    hooks: {
        beforeCreate: async (user:User) => {
            if (user.password) {
                const salt = await bcrypt.genSalt(10);
                user.password = await bcrypt.hash(user.password, salt)
            }
        },
        beforeUpdate: async (user:User) => {
            if (user.changed('password')) {
                const salt = await bcrypt.genSalt(10);
                user.password = await bcrypt.hash(user.password, salt)
            }
        }
    }
})

export default User

