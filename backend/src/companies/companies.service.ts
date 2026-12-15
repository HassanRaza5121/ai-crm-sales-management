import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { companyScope, isAdmin, leadScope } from '../common/access/access-rules';
import type { AuthUser } from '../common/types/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { CompaniesQueryDto } from './dto/companies-query.dto';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateCompanyDto) {
    return this.prisma.company.create({
      data: { name: dto.name, website: dto.website, industry: dto.industry },
    });
  }

  async findAll(query: CompaniesQueryDto, user: AuthUser) {
    const { page, limit, search } = query;
    const where: Prisma.CompanyWhereInput = {
      AND: [
        companyScope(user),
        search ? { name: { contains: search, mode: Prisma.QueryMode.insensitive } } : {},
      ],
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.company.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.company.count({ where }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: string, user: AuthUser) {
    const company = await this.prisma.company.findFirst({
      where: { AND: [{ id }, companyScope(user)] },
      include: {
        contacts: {
          where: { archivedAt: null },
          select: { id: true, name: true, email: true, phone: true },
        },
        leads: { where: leadScope(user), select: { id: true, name: true, status: true } },
        deals: {
          where: { archivedAt: null, ...(isAdmin(user) ? {} : { ownerId: user.id }) },
          select: { id: true, title: true, stage: true, value: true },
        },
      },
    });
    if (!company) {
      throw new NotFoundException('Company not found');
    }
    return company;
  }

  async update(id: string, dto: UpdateCompanyDto, user: AuthUser) {
    await this.findOne(id, user);
    return this.prisma.company.update({
      where: { id },
      data: { name: dto.name, website: dto.website, industry: dto.industry },
    });
  }

  async archive(id: string, user: AuthUser) {
    await this.findOne(id, user);
    await this.prisma.company.update({ where: { id }, data: { archivedAt: new Date() } });
    return { message: 'Company archived' };
  }
}
