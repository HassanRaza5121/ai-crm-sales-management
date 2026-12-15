import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { contactScope, isAdmin, leadScope } from '../common/access/access-rules';
import type { AuthUser } from '../common/types/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { ContactsQueryDto } from './dto/contacts-query.dto';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';

@Injectable()
export class ContactsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateContactDto) {
    await this.assertCompanyExists(dto.companyId);
    return this.prisma.contact.create({
      data: { name: dto.name, email: dto.email, phone: dto.phone, companyId: dto.companyId },
      include: { company: { select: { id: true, name: true } } },
    });
  }

  async findAll(query: ContactsQueryDto, user: AuthUser) {
    const { page, limit, search, companyId } = query;
    const filters: Prisma.ContactWhereInput = {
      ...(companyId ? { companyId } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: Prisma.QueryMode.insensitive } },
              { email: { contains: search, mode: Prisma.QueryMode.insensitive } },
            ],
          }
        : {}),
    };
    const where: Prisma.ContactWhereInput = { AND: [contactScope(user), filters] };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.contact.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { company: { select: { id: true, name: true } } },
      }),
      this.prisma.contact.count({ where }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string, user: AuthUser) {
    const contact = await this.prisma.contact.findFirst({
      where: { AND: [{ id }, contactScope(user)] },
      include: {
        company: { select: { id: true, name: true } },
        leads: { where: leadScope(user), select: { id: true, name: true, status: true } },
        deals: {
          where: { archivedAt: null, ...(isAdmin(user) ? {} : { ownerId: user.id }) },
          select: { id: true, title: true, stage: true, value: true },
        },
      },
    });
    if (!contact) {
      throw new NotFoundException('Contact not found');
    }
    return contact;
  }

  async update(id: string, dto: UpdateContactDto, user: AuthUser) {
    await this.findOne(id, user);
    await this.assertCompanyExists(dto.companyId);
    return this.prisma.contact.update({
      where: { id },
      data: { name: dto.name, email: dto.email, phone: dto.phone, companyId: dto.companyId },
      include: { company: { select: { id: true, name: true } } },
    });
  }

  async archive(id: string, user: AuthUser) {
    await this.findOne(id, user);
    await this.prisma.contact.update({ where: { id }, data: { archivedAt: new Date() } });
    return { message: 'Contact archived' };
  }

  private async assertCompanyExists(companyId?: string | null): Promise<void> {
    if (!companyId) {
      return;
    }
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, archivedAt: null },
    });
    if (!company) {
      throw new BadRequestException('Company does not exist');
    }
  }
}
