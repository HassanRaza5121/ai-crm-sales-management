import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { isAdmin, leadScope, resolveOwnerId } from '../common/access/access-rules';
import type { AuthUser } from '../common/types/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { LeadsQueryDto } from './dto/leads-query.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';

const leadListInclude = {
  owner: { select: { id: true, name: true } },
  company: { select: { id: true, name: true } },
} satisfies Prisma.LeadInclude;

const leadDetailInclude = {
  owner: { select: { id: true, name: true, email: true } },
  company: { select: { id: true, name: true } },
  contact: { select: { id: true, name: true, email: true } },
  deals: {
    where: { archivedAt: null },
    select: { id: true, title: true, value: true, stage: true, expectedCloseDate: true },
    orderBy: { createdAt: 'desc' },
  },
  activities: {
    orderBy: { createdAt: 'desc' },
    take: 20,
    include: { author: { select: { id: true, name: true } } },
  },
} satisfies Prisma.LeadInclude;

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateLeadDto, user: AuthUser) {
    const ownerId = resolveOwnerId(dto.ownerId, user);
    await this.assertOwnerValid(ownerId);
    await this.assertReferencesExist(dto.companyId, dto.contactId);

    return this.prisma.lead.create({
      data: {
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
        source: dto.source,
        status: dto.status,
        priority: dto.priority,
        notes: dto.notes,
        companyId: dto.companyId,
        contactId: dto.contactId,
        ownerId,
      },
      include: leadListInclude,
    });
  }

  async findAll(query: LeadsQueryDto, user: AuthUser) {
    const { page, limit, search, status, source, sortBy, sortOrder } = query;
    const ownerId = isAdmin(user) ? query.ownerId : undefined;

    const filters: Prisma.LeadWhereInput = {
      ...(status ? { status } : {}),
      ...(source ? { source } : {}),
      ...(ownerId ? { ownerId } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: Prisma.QueryMode.insensitive } },
              { email: { contains: search, mode: Prisma.QueryMode.insensitive } },
            ],
          }
        : {}),
    };
    const where: Prisma.LeadWhereInput = { AND: [leadScope(user), filters] };
    const orderBy = { [sortBy]: sortOrder } as Prisma.LeadOrderByWithRelationInput;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.lead.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: leadListInclude,
      }),
      this.prisma.lead.count({ where }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string, user: AuthUser) {
    // A rep asking for another rep's lead gets 404, so the lead's existence is not revealed.
    const lead = await this.prisma.lead.findFirst({
      where: { AND: [{ id }, leadScope(user)] },
      include: leadDetailInclude,
    });
    if (!lead) {
      throw new NotFoundException('Lead not found');
    }
    return lead;
  }

  async update(id: string, dto: UpdateLeadDto, user: AuthUser) {
    await this.findOne(id, user);

    let ownerId: string | undefined;
    if (dto.ownerId !== undefined) {
      ownerId = resolveOwnerId(dto.ownerId, user);
      await this.assertOwnerValid(ownerId);
    }
    await this.assertReferencesExist(dto.companyId, dto.contactId);

    // Future (phase 3): when status changes to QUALIFIED, the automation creates a follow-up task here.
    return this.prisma.lead.update({
      where: { id },
      data: {
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
        source: dto.source,
        status: dto.status,
        priority: dto.priority,
        notes: dto.notes,
        companyId: dto.companyId,
        contactId: dto.contactId,
        ownerId,
      },
      include: leadListInclude,
    });
  }

  async archive(id: string, user: AuthUser) {
    await this.findOne(id, user);
    await this.prisma.lead.update({ where: { id }, data: { archivedAt: new Date() } });
    return { message: 'Lead archived' };
  }

  private async assertOwnerValid(ownerId: string): Promise<void> {
    const owner = await this.prisma.user.findUnique({ where: { id: ownerId } });
    if (!owner || !owner.isActive) {
      throw new BadRequestException('Assigned user does not exist or is inactive');
    }
  }

  private async assertReferencesExist(
    companyId?: string | null,
    contactId?: string | null,
  ): Promise<void> {
    if (companyId) {
      const company = await this.prisma.company.findFirst({
        where: { id: companyId, archivedAt: null },
      });
      if (!company) {
        throw new BadRequestException('Company does not exist');
      }
    }
    if (contactId) {
      const contact = await this.prisma.contact.findFirst({
        where: { id: contactId, archivedAt: null },
      });
      if (!contact) {
        throw new BadRequestException('Contact does not exist');
      }
    }
  }
}
