import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { currentTenant } from '../infrastructure/multitenancy/tenant.storage';
import type { Account } from '@prisma/client';

@Injectable()
export class AccountRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<Account | null> {
    return this.prisma.tenant.account.findUnique({ where: { id } });
  }

  /** Creates a row for the tenant of the authenticated request (never a default tenant). */
  async save(data: Omit<Account, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>): Promise<Account> {
    return this.prisma.tenant.account.create({
      data: { ...data, tenantId: currentTenant() },
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.tenant.account.delete({ where: { id } });
  }
}
