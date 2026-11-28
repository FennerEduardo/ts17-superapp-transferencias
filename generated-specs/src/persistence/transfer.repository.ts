import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { currentTenant } from '../infrastructure/multitenancy/tenant.storage';
import type { Transfer } from '@prisma/client';

@Injectable()
export class TransferRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<Transfer | null> {
    return this.prisma.tenant.transfer.findUnique({ where: { id } });
  }

  /** Creates a row for the tenant of the authenticated request (never a default tenant). */
  async save(data: Omit<Transfer, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>): Promise<Transfer> {
    return this.prisma.tenant.transfer.create({
      data: { ...data, tenantId: currentTenant() },
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.tenant.transfer.delete({ where: { id } });
  }
}
