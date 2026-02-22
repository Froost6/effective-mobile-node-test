import request from 'supertest';
import app from '../App';
import { sequelize } from '../config/database';
import User from '../models/User';

let adminToken: string;
let userToken: string;
let adminId: string;
let userId: string;

beforeAll(async () => {
  await sequelize.sync({ force: true });

  const admin = await User.create({
    Name: 'Admin',
    LastName: 'Adminov',
    email: 'admin@test.com',
    password: 'admin123',
    birthDate: '1980-01-01',
    role: 'admin',
    status: 'active'
  });
  
  const user = await User.create({
    Name: 'User',
    LastName: 'Userov',
    email: 'user@test.com',
    password: 'user123',
    birthDate: '1990-01-01',
    role: 'user',
    status: 'active'
  });
  
  adminId = admin.id;
  userId = user.id;
});

afterAll(async () => {
  await sequelize.close();
});

describe('🔐 Аутентификация', () => {
  test('POST /api/auth/register - успешная регистрация', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        Name: 'New',
        LastName: 'User',
        email: 'new@test.com',
        birthDate: '1995-05-15',
        password: 'password123'
      });
    
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toHaveProperty('id');
    expect(res.body.data.user.email).toBe('new@test.com');
    expect(res.body.data).toHaveProperty('token');
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('POST /api/auth/register - дубликат email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        Name: 'Another',
        LastName: 'User',
        email: 'admin@test.com',
        birthDate: '1995-05-15',
        password: 'password123'
      });
    
    expect(res.status).toBe(400);
    expect(res.body.message).toContain('уже существует');
  });

  test('POST /api/auth/login - успешный вход', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'user@test.com',
        password: 'user123'
      });
    
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.data).toHaveProperty('token');
    userToken = res.body.data.token;
  });

  test('POST /api/auth/login - неверный пароль', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'user@test.com',
        password: 'wrongpassword'
      });
    
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Неверный email или пароль');
  });

  test('POST /api/auth/login - несуществующий email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'nonexistent@test.com',
        password: 'password123'
      });
    
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Неверный email или пароль');
  });
});

describe('Пользователи', () => {
  beforeAll(async () => {
    const adminLoginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@test.com',
        password: 'admin123'
      });
    
    adminToken = adminLoginRes.body.data.token;
  });

  test('GET /api/users - список пользователей (админ)', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);
    
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.data.users).toBeInstanceOf(Array);
    expect(res.body.data.users.length).toBeGreaterThan(0);
    expect(res.body.data.pagination).toBeDefined();
    expect(res.body.data.pagination).toHaveProperty('total');
    expect(res.body.data.pagination).toHaveProperty('page');
    expect(res.body.data.pagination).toHaveProperty('pages');
  });

  test('GET /api/users - пагинация работает', async () => {
    const res = await request(app)
      .get('/api/users?page=1&limit=5')
      .set('Authorization', `Bearer ${adminToken}`);
    
    expect(res.status).toBe(200);
    expect(res.body.data.users.length).toBeLessThanOrEqual(5);
    expect(res.body.data.pagination.limit).toBe(5);
    expect(res.body.data.pagination.page).toBe(1);
  });

  test('GET /api/users - поиск работает', async () => {
    const res = await request(app)
      .get('/api/users?search=admin')
      .set('Authorization', `Bearer ${adminToken}`);
    
    expect(res.status).toBe(200);
    expect(res.body.data.users[0].email).toContain('admin');
  });

  test('GET /api/users - доступ запрещен для обычного пользователя', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${userToken}`);
    
    expect(res.status).toBe(403);
  });

  test('GET /api/users/:id - пользователь получает себя', async () => {
    const res = await request(app)
      .get(`/api/users/${userId}`)
      .set('Authorization', `Bearer ${userToken}`);
    
    expect(res.status).toBe(200);
    expect(res.body.data.user.id).toBe(userId);
    expect(res.body.data.user.email).toBe('user@test.com');
  });

  test('GET /api/users/:id - пользователь не может получить чужой профиль', async () => {
    const res = await request(app)
      .get(`/api/users/${adminId}`)
      .set('Authorization', `Bearer ${userToken}`);
    
    expect(res.status).toBe(403);
  });

  test('GET /api/users/:id - админ может получить любого', async () => {
    const res = await request(app)
      .get(`/api/users/${userId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    
    expect(res.status).toBe(200);
    expect(res.body.data.user.id).toBe(userId);
  });

  test('GET /api/users/:id - несуществующий ID', async () => {
    const fakeId = '00000000-0000-0000-0000-000000000000';
    const res = await request(app)
      .get(`/api/users/${fakeId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    
    expect(res.status).toBe(404);
  });
});

describe('Блокировка пользователей', () => {
  let blockUserToken: string;
  let blockUserId: string;
  
  beforeAll(async () => {
    const blockUser = await User.create({
      Name: 'Block',
      LastName: 'Test',
      email: 'block@test.com',
      password: 'blocktest123', 
      birthDate: '1995-05-15',
      role: 'user',
      status: 'active'
    });
    blockUserId = blockUser.id;

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'block@test.com',
        password: 'blocktest123'
      });
    
    blockUserToken = loginRes.body.data.token;
  });

  test('PATCH /api/users/:id/block - пользователь блокирует себя', async () => {
    const res = await request(app)
      .patch(`/api/users/${blockUserId}/block`)
      .set('Authorization', `Bearer ${blockUserToken}`)
      .send({ status: 'inactive' });
    
    expect(res.status).toBe(200);
    expect(res.body.data.user.status).toBe('inactive');
    expect(res.body.data.message).toContain('заблокирован');
  });

  test('После блокировки нельзя залогиниться', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'block@test.com',
        password: 'blocktest123'
      });
    
    expect(res.status).toBe(401);
    expect(res.body.message).toContain('заблокирован');
  });

  test('PATCH /api/users/:id/block - админ разблокирует пользователя', async () => {
    const res = await request(app)
      .patch(`/api/users/${blockUserId}/block`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'active' });
    
    expect(res.status).toBe(200);
    expect(res.body.data.user.status).toBe('active');
    expect(res.body.data.message).toContain('разблокирован');
  });

  test('PATCH /api/users/:id/block - пользователь не может блокировать другого', async () => {
    const res = await request(app)
      .patch(`/api/users/${adminId}/block`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ status: 'inactive' });
    
    expect(res.status).toBe(403);
  });

  test('PATCH /api/users/:id/block - админ не может заблокировать себя', async () => {
    const res = await request(app)
      .patch(`/api/users/${adminId}/block`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'inactive' });
    
    expect(res.status).toBe(403);
    expect(res.body.message).toContain('Администратор не может заблокировать сам себя');
  });

  test('PATCH /api/users/:id/block - неверный статус', async () => {
    const res = await request(app)
      .patch(`/api/users/${blockUserId}/block`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'deleted' });
    
    expect(res.status).toBe(400);
  });
});

describe('Ошибки валидации', () => {
  test('Регистрация без обязательных полей', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test@test.com'
      });
    
    expect(res.status).toBe(400);
  });

  test('Регистрация с невалидным email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        Name: 'Test',
        LastName: 'User',
        email: 'not-an-email',
        birthDate: '1990-01-01',
        password: 'password123'
      });
    
    expect(res.status).toBe(400);
  });

  test('Регистрация с коротким паролем', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        Name: 'Test',
        LastName: 'User',
        email: 'test2@test.com',
        birthDate: '1990-01-01',
        password: '123'
      });
    
    expect(res.status).toBe(400);
  });

  test('Доступ без токена', async () => {
    const res = await request(app)
      .get('/api/users');
    
    expect(res.status).toBe(401);
  });

  test('Доступ с неверным токеном', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', 'Bearer invalid.token.here');
    
    expect(res.status).toBe(401);
  });
});