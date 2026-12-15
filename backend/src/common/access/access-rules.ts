import { ForbiddenException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import type { AuthUser } from '../types/auth.types';

export function isAdmin(user: AuthUser): boolean {
  return user.role === Role.ADMIN;
}

/** Admin sees all active leads. A rep sees only the leads assigned to them. */
export function leadScope(user: AuthUser): Prisma.LeadWhereInput {
  return isAdmin(user) ? { archivedAt: null } : { archivedAt: null, ownerId: user.id };
}

/** A rep sees companies linked to their own leads or deals. */
export function companyScope(user: AuthUser): Prisma.CompanyWhereInput {
  if (isAdmin(user)) {
    return { archivedAt: null };
  }
  return {
    archivedAt: null,
    OR: [
      { leads: { some: { ownerId: user.id, archivedAt: null } } },
      { deals: { some: { ownerId: user.id, archivedAt: null } } },
    ],
  };
}

/** A rep sees contacts linked to their own leads or deals. */
export function contactScope(user: AuthUser): Prisma.ContactWhereInput {
  if (isAdmin(user)) {
    return { archivedAt: null };
  }
  return {
    archivedAt: null,
    OR: [
      { leads: { some: { ownerId: user.id, archivedAt: null } } },
      { deals: { some: { ownerId: user.id, archivedAt: null } } },
    ],
  };
}

/**
 * Decides who owns a lead. Admin may assign anyone (default: themselves).
 * A rep can only keep leads for themselves and can never reassign.
 */
export function resolveOwnerId(requestedOwnerId: string | undefined, user: AuthUser): string {
  if (isAdmin(user)) {
    return requestedOwnerId ?? user.id;
  }
  if (requestedOwnerId && requestedOwnerId !== user.id) {
    throw new ForbiddenException('Only admins can assign leads to another user');
  }
  return user.id;
}
