import { sequelize } from '../config/database';
import User from '../models/User';
import dotenv from 'dotenv';

dotenv.config()

const setupDatabase = async () => {
    try {
        await sequelize.sync({force:true})
        console.log('Бд создана')

        const user = await User.create({
            Name: 'admin',
            LastName: 'Adimn',
            Patronomic: '',
            password: 'admin123',
            email: 'Admin@mail.ru',
            birthDate: '2000-04-22',
            role: 'user',
            status: 'active',
        })
        console.log('Тестовый пользователь создан:');
        console.log(`   - ID: ${user.id}`);
        console.log(`   - Email: ${user.email}`);
        console.log(`   - Роль: ${user.role}`);

        await sequelize.close()
        console.log('соединений с бд закрыто')
        process.exit(0)
    } catch (error) {
        console.log('Ошибка теста', error)

        try {
            await sequelize.close()
            console.log('Соединение с бд закрыто')
        } catch (closeError){
            console.log('Ошибка, соединение с бд не закрыто', closeError)
        }
        process.exit(1)
    }
}

setupDatabase()