import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';

interface IdBody {
  id: string;
  companyId?: string | null;
  contacts?: { id: string }[];
}
interface ListBody {
  data: IdBody[];
}

describe('Companies and contacts (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let rep1Token: string;
  let rep2Token: string;
  let companyId: string;
  let contactId: string;

  const stamp = Date.now();
  const companyName = `Company ${stamp}`;
  const contactName = `Contact ${stamp}`;
  const env = (name: string): string => process.env[name] ?? '';

  async function login(email: string, pass: string): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password: pass })
      .expect(200);
    return (res.body as { accessToken: string }).accessToken;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    adminToken = await login(env('SEED_ADMIN_EMAIL'), env('SEED_ADMIN_PASSWORD'));
    rep1Token = await login('rep1@crm.example.com', env('SEED_REP_PASSWORD'));
    rep2Token = await login('rep2@crm.example.com', env('SEED_REP_PASSWORD'));
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates a company', async () => {
    const res = await request(app.getHttpServer())
      .post('/companies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: companyName, website: 'https://example.com', industry: 'Testing' })
      .expect(201);
    companyId = (res.body as IdBody).id;
  });

  it('rejects an invalid website with 400', async () => {
    await request(app.getHttpServer())
      .post('/companies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Bad Site', website: 'not a url' })
      .expect(400);
  });

  it('hides an unrelated company from a rep', async () => {
    await request(app.getHttpServer())
      .get(`/companies/${companyId}`)
      .set('Authorization', `Bearer ${rep1Token}`)
      .expect(404);
  });

  it('makes a company visible to a rep once it is linked to their lead', async () => {
    await request(app.getHttpServer())
      .post('/leads')
      .set('Authorization', `Bearer ${rep1Token}`)
      .send({ name: `Linked ${stamp}`, email: `linked.${stamp}@example.com`, companyId })
      .expect(201);
    await request(app.getHttpServer())
      .get(`/companies/${companyId}`)
      .set('Authorization', `Bearer ${rep1Token}`)
      .expect(200);
  });

  it('blocks a rep from archiving a company', async () => {
    await request(app.getHttpServer())
      .delete(`/companies/${companyId}`)
      .set('Authorization', `Bearer ${rep1Token}`)
      .expect(403);
  });

  it('creates a contact linked to the company', async () => {
    const res = await request(app.getHttpServer())
      .post('/contacts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: contactName, email: `contact.${stamp}@example.com`, companyId })
      .expect(201);
    contactId = (res.body as IdBody).id;
  });

  it('rejects a contact with a company that does not exist', async () => {
    await request(app.getHttpServer())
      .post('/contacts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Ghost', companyId: '00000000-0000-4000-8000-000000000000' })
      .expect(400);
  });

  it('shows the contact on the company detail page', async () => {
    const res = await request(app.getHttpServer())
      .get(`/companies/${companyId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const body = res.body as IdBody;
    expect(body.contacts?.map((contact) => contact.id)).toContain(contactId);
  });

  it('does not show an unrelated contact to another rep', async () => {
    const res = await request(app.getHttpServer())
      .get(`/contacts?search=${stamp}`)
      .set('Authorization', `Bearer ${rep2Token}`)
      .expect(200);
    expect((res.body as ListBody).data).toHaveLength(0);
  });

  it('searches companies by name', async () => {
    const res = await request(app.getHttpServer())
      .get(`/companies?search=${stamp}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect((res.body as ListBody).data.map((company) => company.id)).toContain(companyId);
  });

  it('unlinks a contact from its company', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/contacts/${contactId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ companyId: null })
      .expect(200);
    expect((res.body as IdBody).companyId).toBeNull();
  });
});
