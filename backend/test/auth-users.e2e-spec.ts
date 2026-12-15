import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

describe('Auth and Users (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let repToken: string;
  let createdUserId: string;

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? '';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? '';
  const repPassword = process.env.SEED_REP_PASSWORD ?? '';
  const newUserEmail = `test.${Date.now()}@crm.example.com`;
  const newUserPassword = 'Passw0rd123';

  async function login(email: string, password: string): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(200);
    return (res.body as { accessToken: string }).accessToken;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    adminToken = await login(adminEmail, adminPassword);
    repToken = await login('rep1@crm.example.com', repPassword);
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health returns ok without a token', async () => {
    await request(app.getHttpServer()).get('/health').expect(200);
  });

  it('POST /auth/login rejects a wrong password with 401', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: adminEmail, password: 'WrongPassword1' })
      .expect(401);
  });

  it('GET /auth/me returns the profile without a password hash', async () => {
    const res = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(res.body).toHaveProperty('email', adminEmail);
    expect(res.body).not.toHaveProperty('passwordHash');
  });

  it('GET /users without a token returns 401', async () => {
    await request(app.getHttpServer()).get('/users').expect(401);
  });

  it('GET /users as a sales rep returns 403', async () => {
    await request(app.getHttpServer())
      .get('/users')
      .set('Authorization', `Bearer ${repToken}`)
      .expect(403);
  });

  it('POST /users as admin creates a user without exposing the hash', async () => {
    const res = await request(app.getHttpServer())
      .post('/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Test User', email: newUserEmail, password: newUserPassword })
      .expect(201);
    expect(res.body).not.toHaveProperty('passwordHash');
    createdUserId = (res.body as { id: string }).id;
  });

  it('POST /users with a duplicate email returns 409', async () => {
    await request(app.getHttpServer())
      .post('/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Test User', email: newUserEmail, password: newUserPassword })
      .expect(409);
  });

  it('POST /users with an invalid email returns 400', async () => {
    await request(app.getHttpServer())
      .post('/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Bad Email', email: 'not-an-email', password: newUserPassword })
      .expect(400);
  });

  it('GET /users/:id with an invalid id returns 400', async () => {
    await request(app.getHttpServer())
      .get('/users/not-a-uuid')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(400);
  });

  it('a deactivated user can no longer log in', async () => {
    await request(app.getHttpServer())
      .patch(`/users/${createdUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false })
      .expect(200);
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: newUserEmail, password: newUserPassword })
      .expect(401);
  });
});
