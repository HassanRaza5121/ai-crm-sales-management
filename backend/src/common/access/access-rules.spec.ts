import { ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { companyScope, leadScope, resolveOwnerId } from './access-rules';

const admin = { id: 'admin-1', email: 'admin@crm.example.com', role: Role.ADMIN };
const rep = { id: 'rep-1', email: 'rep@crm.example.com', role: Role.SALES_REP };

describe('access rules', () => {
  it('lets an admin see all active leads', () => {
    expect(leadScope(admin)).toEqual({ archivedAt: null });
  });

  it('limits a rep to their own leads', () => {
    expect(leadScope(rep)).toEqual({ archivedAt: null, ownerId: 'rep-1' });
  });

  it('limits a rep to companies related to their own work', () => {
    expect(companyScope(rep)).toHaveProperty('OR');
    expect(companyScope(admin)).toEqual({ archivedAt: null });
  });

  it('assigns a new lead to the admin by default', () => {
    expect(resolveOwnerId(undefined, admin)).toBe('admin-1');
  });

  it('lets an admin assign a lead to someone else', () => {
    expect(resolveOwnerId('rep-1', admin)).toBe('rep-1');
  });

  it('assigns a rep-created lead to the rep', () => {
    expect(resolveOwnerId(undefined, rep)).toBe('rep-1');
  });

  it('blocks a rep from assigning a lead to another user', () => {
    expect(() => resolveOwnerId('rep-2', rep)).toThrow(ForbiddenException);
  });
});
