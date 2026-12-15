import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

interface LeadBody {
  id: string;
  name: string;
  status: string;
  ownerId: string;
}
interface ListBody {
  data: LeadBody[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

describe('Leads (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let rep1Token: string;
  let rep2Token: string;
  let rep1Id: string;
  let rep2Id: string;
  let leadId: string;

  const stamp = Date.now();
  const leadName = `Lead ${stamp}`;
  const password = (name: string): string => process.env[name] ?? '';

  async function login(email: string, pass: string): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: pass })
      .expect(200);
    return (res.body as { accessToken: string }).accessToken;
  }

  async function myId(token: string): Promise<string> {
    const res = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    return (res.body as { id: string }).id;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    adminToken = await login(password('SEED_ADMIN_EMAIL'), password('SEED_ADMIN_PASSWORD'));
    rep1Token = await login('rep1@crm.example.com', password('SEED_REP_PASSWORD'));
    rep2Token = await login('rep2@crm.example.com', password('SEED_REP_PASSWORD'));
    rep1Id = await myId(rep1Token);
    rep2Id = await myId(rep2Token);
  });

  afterAll(async () => {
    await app.close();
  });

  it('requires a token', async () => {
    await request(app.getHttpServer()).get('/leads').expect(401);
  });

  it('lets a rep create a lead that is assigned to them', async () => {
    const res = await request(app.getHttpServer())
      .post('/leads')
      .set('Authorization', `Bearer ${rep1Token}`)
      .send({ name: leadName, email: `lead.${stamp}@example.com`, priority: 'HIGH' })
      .expect(201);
    const body = res.body as LeadBody;
    expect(body.ownerId).toBe(rep1Id);
    leadId = body.id;
  });

  it('blocks a rep from creating a lead for another user', async () => {
    await request(app.getHttpServer())
      .post('/leads')
      .set('Authorization', `Bearer ${rep1Token}`)
      .send({ name: 'Other', email: 'other@example.com', ownerId: rep2Id })
      .expect(403);
  });

  it('rejects an invalid email with 400', async () => {
    await request(app.getHttpServer())
      .post('/leads')
      .set('Authorization', `Bearer ${rep1Token}`)
      .send({ name: 'Bad', email: 'not-an-email' })
      .expect(400);
  });

  it('rejects fields that are not allowed (mass assignment)', async () => {
    await request(app.getHttpServer())
      .post('/leads')
      .set('Authorization', `Bearer ${rep1Token}`)
      .send({ name: 'Sneaky', email: 'sneaky@example.com', archivedAt: '2020-01-01' })
      .expect(400);
  });

  it('rejects a company that does not exist with 400', async () => {
    await request(app.getHttpServer())
      .post('/leads')
      .set('Authorization', `Bearer ${rep1Token}`)
      .send({
        name: 'No Company',
        email: 'nocompany@example.com',
        companyId: '00000000-0000-4000-8000-000000000000',
      })
      .expect(400);
  });

  it('returns 400 for an invalid id', async () => {
    await request(app.getHttpServer())
      .get('/leads/not-a-uuid')
      .set('Authorization', `Bearer ${rep1Token}`)
      .expect(400);
  });

  it('returns 404 for a lead that does not exist', async () => {
    await request(app.getHttpServer())
      .get('/leads/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);
  });

  it('lets the owner read the lead with activities and deals', async () => {
    const res = await request(app.getHttpServer())
      .get(`/leads/${leadId}`)
      .set('Authorization', `Bearer ${rep1Token}`)
      .expect(200);
    expect(res.body).toHaveProperty('activities');
    expect(res.body).toHaveProperty('deals');
  });

  it('hides a lead from another rep (read and update)', async () => {
    await request(app.getHttpServer())
      .get(`/leads/${leadId}`)
      .set('Authorization', `Bearer ${rep2Token}`)
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/leads/${leadId}`)
      .set('Authorization', `Bearer ${rep2Token}`)
      .send({ notes: 'I should not be able to do this' })
      .expect(404);
  });

  it('paginates on the server', async () => {
    const res = await request(app.getHttpServer())
      .get('/leads?page=1&limit=2')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const body = res.body as ListBody;
    expect(body.data.length).toBeLessThanOrEqual(2);
    expect(body.meta.limit).toBe(2);
    expect(body.meta.total).toBeGreaterThanOrEqual(1);
  });

  it('rejects a page size above the maximum', async () => {
    await request(app.getHttpServer())
      .get('/leads?limit=1000')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(400);
  });

  it('searches by name', async () => {
    const res = await request(app.getHttpServer())
      .get(`/leads?search=${stamp}`)
      .set('Authorization', `Bearer ${rep1Token}`)
      .expect(200);
    const body = res.body as ListBody;
    expect(body.data.map((lead) => lead.id)).toContain(leadId);
  });

  it('filters by status', async () => {
    const res = await request(app.getHttpServer())
      .get('/leads?status=QUALIFIED')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const body = res.body as ListBody;
    expect(body.data.every((lead) => lead.status === 'QUALIFIED')).toBe(true);
  });

  it('ignores the owner filter for reps (they only see their own leads)', async () => {
    const res = await request(app.getHttpServer())
      .get(`/leads?ownerId=${rep2Id}&limit=100`)
      .set('Authorization', `Bearer ${rep1Token}`)
      .expect(200);
    const body = res.body as ListBody;
    expect(body.data.every((lead) => lead.ownerId === rep1Id)).toBe(true);
  });

  it('lets an admin reassign a lead, which moves access to the new owner', async () => {
    await request(app.getHttpServer())
      .patch(`/leads/${leadId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ownerId: rep2Id })
      .expect(200);
    await request(app.getHttpServer())
      .get(`/leads/${leadId}`)
      .set('Authorization', `Bearer ${rep2Token}`)
      .expect(200);
    await request(app.getHttpServer())
      .get(`/leads/${leadId}`)
      .set('Authorization', `Bearer ${rep1Token}`)
      .expect(404);
  });

  it('blocks a rep from reassigning their lead', async () => {
    await request(app.getHttpServer())
      .patch(`/leads/${leadId}`)
      .set('Authorization', `Bearer ${rep2Token}`)
      .send({ ownerId: rep1Id })
      .expect(403);
  });

  it('archives a lead and hides it afterwards', async () => {
    await request(app.getHttpServer())
      .delete(`/leads/${leadId}`)
      .set('Authorization', `Bearer ${rep2Token}`)
      .expect(200);
    await request(app.getHttpServer())
      .get(`/leads/${leadId}`)
      .set('Authorization', `Bearer ${rep2Token}`)
      .expect(404);
  });
});
