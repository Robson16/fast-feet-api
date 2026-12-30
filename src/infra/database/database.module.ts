import { Module } from "@nestjs/common";

import { TransactionManager } from "@/core/repositories/transaction-manager";
import { NotificationsRepository } from "@/domain/notification/application/repositories/notifications-repository";
import { DestinationsRepository } from "@/domain/order/application/repositories/destinations-repository";
import { PacketStatusEventsRepository } from "@/domain/order/application/repositories/packet-status-events-repository";
import { PacketsRepository } from "@/domain/order/application/repositories/packets-repository";
import { UsersRepository } from "@/domain/user/application/repositories/users-repository";

import { PrismaService } from "./prisma/prisma.service";
import { PrismaTransactionManager } from "./prisma/prisma-transaction-manager";
import { PrismaDestinationsRepository } from "./prisma/repositories/prisma-destinations-repository";
import { PrismaNotificationsRepository } from "./prisma/repositories/prisma-notifications-repository";
import { PrismaPacketStatusEventsRepository } from "./prisma/repositories/prisma-packet-status-events-repository";
import { PrismaPacketsRepository } from "./prisma/repositories/prisma-packets-repository";
import { PrismaUsersRepository } from "./prisma/repositories/prisma-users-repository";

@Module({
  imports: [],
  providers: [
    PrismaService,
    PrismaTransactionManager,
    {
      provide: TransactionManager,
      useExisting: PrismaTransactionManager,
    },
    {
      provide: UsersRepository,
      useClass: PrismaUsersRepository,
    },
    {
      provide: PacketsRepository,
      useClass: PrismaPacketsRepository,
    },
    {
      provide: PacketStatusEventsRepository,
      useClass: PrismaPacketStatusEventsRepository,
    },
    {
      provide: DestinationsRepository,
      useClass: PrismaDestinationsRepository,
    },
    {
      provide: NotificationsRepository,
      useClass: PrismaNotificationsRepository,
    },
  ],
  exports: [
    PrismaService,
    TransactionManager,
    UsersRepository,
    PacketsRepository,
    PacketStatusEventsRepository,
    DestinationsRepository,
    NotificationsRepository,
  ],
})
export class DatabaseModule {}
