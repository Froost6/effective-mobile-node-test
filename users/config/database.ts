import { Sequelize } from 'sequelize'
import dotenv from 'dotenv'

dotenv.config()

console.log('DB_NAME:', process.env.DB_NAME)
console.log('DB_USER:', process.env.DB_USER)
console.log('DB_PASSWORD:', process.env.DB_PASSWORD ? '***' : 'undefined')
console.log('DB_HOST:', process.env.DB_HOST)
console.log('DB_PORT:', process.env.DB_PORT)

if (!process.env.DB_NAME || !process.env.DB_USER || !process.env.DB_PASSWORD) {
    console.error('Ошибка: не все переменные окружения заданы')
    process.exit(1)
}

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        dialect: 'postgres',
        define: {
            timestamps: true,
            underscored: true,
        }        
    }
)

const testConnect = async () => {
    try {
        await sequelize.authenticate();
        console.log("подключение к бд успешно")
    } catch (error) {
        console.error("ошибка подключения к бд", error)
        process.exit(1)
    }
}

export { sequelize, testConnect };