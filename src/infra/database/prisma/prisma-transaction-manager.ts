import { AsyncLocalStorage } from "node:async_hooks";

import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";

import { TransactionManager } from "@/core/repositories/transaction-manager";

import { PrismaService } from "./prisma.service";

@Injectable()
export class PrismaTransactionManager implements TransactionManager {
  private readonly als = new AsyncLocalStorage<Prisma.TransactionClient>();

  constructor(private prisma: PrismaService) {}

  getClient(): PrismaService | Prisma.TransactionClient {
    return this.als.getStore() ?? this.prisma;
  }

  async run<T>(callback: () => Promise<T>): Promise<T> {
    if (this.als.getStore()) {
      return callback();
    }

    return this.prisma.$transaction(async (tx) => {
      return this.als.run(tx, callback);
    });
  }
}
