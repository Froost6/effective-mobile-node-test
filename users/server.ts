import app from './App';
import { sequelize, testConnect } from './config/database';
import dotenv from 'dotenv';

dotenv.config();

const port = process.env.PORT || 3000;

const startServer = async () => {
    try {
        await testConnect();

        if (process.env.NODE_ENV === 'development') {
            await sequelize.sync({ alter: true });
            console.log('Синхронизация с БД успешна');
        }

        app.listen(port, () => {
            console.log(`Сервер запущен на порту ${port}`);
            console.log(`http://localhost:${port}`);
        });
    } catch (error) {
        console.log('Ошибка при запуске сервера:', error);
        process.exit(1);
    }
};

process.on('SIGTERM', () => {
    console.log('Получен сигнал SIGTERM, завершаем работу...');
    sequelize.close().then(() => {
        console.log('Соединение с БД закрыто');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('Получен сигнал SIGINT, завершаем работу...');
    sequelize.close().then(() => {
        console.log('Соединение с БД закрыто');
        process.exit(0);
    });
});

startServer();