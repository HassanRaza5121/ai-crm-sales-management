import 'dotenv/config';
import {
  DealStage,
  LeadPriority,
  LeadSource,
  LeadStatus,
  PrismaClient,
  Role,
} from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required in .env to run the seed`);
  }
  return value;
}

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function upsertUser(email: string, name: string, role: Role, password: string) {
  const passwordHash = await bcrypt.hash(password, 10);
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name, role, passwordHash },
  });
}

async function main(): Promise<void> {
  const adminEmail = requireEnv('SEED_ADMIN_EMAIL');
  const adminPassword = requireEnv('SEED_ADMIN_PASSWORD');
  const repPassword = requireEnv('SEED_REP_PASSWORD');

  await upsertUser(adminEmail, 'Admin User', Role.ADMIN, adminPassword);
  const rep1 = await upsertUser('rep1@crm.example.com', 'Ayesha Khan', Role.SALES_REP, repPassword);
  const rep2 = await upsertUser('rep2@crm.example.com', 'Bilal Ahmed', Role.SALES_REP, repPassword);

  if ((await prisma.lead.count()) > 0) {
    console.log('Demo data already present, skipping.');
    return;
  }

  const northwind = await prisma.company.create({
    data: { name: 'Northwind Traders', website: 'https://northwind.example.com', industry: 'Retail' },
  });
  const acme = await prisma.company.create({
    data: { name: 'Acme Logistics', website: 'https://acme.example.com', industry: 'Logistics' },
  });

  const sara = await prisma.contact.create({
    data: { name: 'Sara Malik', email: 'sara.malik@northwind.example.com', phone: '+92 300 0000001', companyId: northwind.id },
  });
  const omar = await prisma.contact.create({
    data: { name: 'Omar Raza', email: 'omar.raza@acme.example.com', phone: '+92 300 0000002', companyId: acme.id },
  });
  const hina = await prisma.contact.create({
    data: { name: 'Hina Tariq', email: 'hina.tariq@acme.example.com', phone: '+92 300 0000003', companyId: acme.id },
  });

  const leadSara = await prisma.lead.create({
    data: {
      name: 'Sara Malik', email: 'sara.malik@northwind.example.com', phone: '+92 300 0000001',
      source: LeadSource.WEBSITE, status: LeadStatus.QUALIFIED, priority: LeadPriority.HIGH,
      notes: 'Interested in a yearly plan for the retail team.',
      ownerId: rep1.id, companyId: northwind.id, contactId: sara.id,
    },
  });
  const leadOmar = await prisma.lead.create({
    data: {
      name: 'Omar Raza', email: 'omar.raza@acme.example.com', phone: '+92 300 0000002',
      source: LeadSource.REFERRAL, status: LeadStatus.CONTACTED, priority: LeadPriority.MEDIUM,
      notes: 'Asked about pricing for 20 seats.',
      ownerId: rep1.id, companyId: acme.id, contactId: omar.id,
    },
  });
  const leadHina = await prisma.lead.create({
    data: {
      name: 'Hina Tariq', email: 'hina.tariq@acme.example.com',
      source: LeadSource.SOCIAL_MEDIA, status: LeadStatus.NEW, priority: LeadPriority.LOW,
      ownerId: rep2.id, companyId: acme.id, contactId: hina.id,
    },
  });
  const leadDaniel = await prisma.lead.create({
    data: {
      name: 'Daniel Brooks', email: 'daniel.brooks@example.com',
      source: LeadSource.WEBSITE, status: LeadStatus.CONVERTED, priority: LeadPriority.HIGH,
      notes: 'Signed the onboarding package.', ownerId: rep2.id,
    },
  });
  await prisma.lead.create({
    data: {
      name: 'Maria Lopez', email: 'maria.lopez@example.com',
      source: LeadSource.OTHER, status: LeadStatus.LOST, priority: LeadPriority.LOW,
      notes: 'Went with a competitor.', ownerId: rep1.id,
    },
  });

  await prisma.deal.create({
    data: {
      title: 'Northwind yearly subscription', value: 12000, stage: DealStage.IN_DISCUSSION,
      expectedCloseDate: daysFromNow(20), leadId: leadSara.id, companyId: northwind.id,
      contactId: sara.id, ownerId: rep1.id,
      stageHistory: {
        create: [
          { fromStage: null, toStage: DealStage.NEW_OPPORTUNITY, changedById: rep1.id, changedAt: daysFromNow(-10) },
          { fromStage: DealStage.NEW_OPPORTUNITY, toStage: DealStage.IN_DISCUSSION, changedById: rep1.id, changedAt: daysFromNow(-4) },
        ],
      },
    },
  });
  await prisma.deal.create({
    data: {
      title: 'Acme 20-seat package', value: 20000, stage: DealStage.PROPOSAL,
      expectedCloseDate: daysFromNow(30), leadId: leadOmar.id, companyId: acme.id,
      contactId: omar.id, ownerId: rep1.id,
      stageHistory: {
        create: [
          { fromStage: null, toStage: DealStage.NEW_OPPORTUNITY, changedById: rep1.id, changedAt: daysFromNow(-8) },
          { fromStage: DealStage.NEW_OPPORTUNITY, toStage: DealStage.PROPOSAL, changedById: rep1.id, changedAt: daysFromNow(-2) },
        ],
      },
    },
  });
  await prisma.deal.create({
    data: {
      title: 'Brooks onboarding package', value: 8500, stage: DealStage.WON,
      wonAt: daysFromNow(-5), leadId: leadDaniel.id, ownerId: rep2.id,
      stageHistory: {
        create: [
          { fromStage: null, toStage: DealStage.NEW_OPPORTUNITY, changedById: rep2.id, changedAt: daysFromNow(-15) },
          { fromStage: DealStage.NEW_OPPORTUNITY, toStage: DealStage.WON, changedById: rep2.id, changedAt: daysFromNow(-5) },
        ],
      },
    },
  });

  await prisma.task.createMany({
    data: [
      { title: 'Send proposal to Sara Malik', description: 'Include the yearly pricing sheet.', dueDate: daysFromNow(2), assigneeId: rep1.id, leadId: leadSara.id },
      { title: 'Call Omar Raza about pricing', dueDate: daysFromNow(-2), assigneeId: rep1.id, leadId: leadOmar.id },
      { title: 'Follow up with Hina Tariq', dueDate: daysFromNow(5), assigneeId: rep2.id, leadId: leadHina.id },
    ],
  });

  await prisma.activity.createMany({
    data: [
      { content: 'Intro call completed. Sara wants a proposal.', authorId: rep1.id, leadId: leadSara.id },
      { content: 'Sent pricing email to Omar.', authorId: rep1.id, leadId: leadOmar.id },
    ],
  });

  console.log('Seed completed.');
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
