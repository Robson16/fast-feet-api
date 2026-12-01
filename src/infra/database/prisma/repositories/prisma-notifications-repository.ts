import { Injectable } from "@nestjs/common";

import { DEFAULT_PER_PAGE } from "@/core/repositories/pagination-params";
import {
  FindManyNotificationsByRecipientParams,
  NotificationsRepository,
} from "@/domain/notification/application/repositories/notifications-repository";
import { Notification } from "@/domain/notification/enterprise/entities/notification";

import { PrismaNotificationMapper } from "../mappers/prisma-notification-mapper";
import { PrismaTransactionManager } from "../prisma-transaction-manager";

@Injectable()
export class PrismaNotificationsRepository implements NotificationsRepository {
  constructor(private transactionManager: PrismaTransactionManager) {}

  private get prisma() {
    return this.transactionManager.getClient();
  }

  async create(notification: Notification): Promise<void> {
    const data = PrismaNotificationMapper.toPrisma(notification);

    await this.prisma.notification.create({
      data,
    });
  }

  async findById(id: string): Promise<Notification | null> {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
    });

    if (!notification) {
      return null;
    }

    return PrismaNotificationMapper.toDomain(notification);
  }

  async findByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<Notification | null> {
    const notification = await this.prisma.notification.findUnique({
      where: { idempotencyKey },
    });

    if (!notification) {
      return null;
    }

    return PrismaNotificationMapper.toDomain(notification);
  }

  async findManyByRecipientId(
    recipientId: string,
    { page, unreadOnly }: FindManyNotificationsByRecipientParams,
  ): Promise<Notification[]> {
    const notifications = await this.prisma.notification.findMany({
      where: {
        recipientId,
        ...(unreadOnly ? { readAt: null } : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: DEFAULT_PER_PAGE,
      skip: (page - 1) * DEFAULT_PER_PAGE,
    });

    return notifications.map(PrismaNotificationMapper.toDomain);
  }

  async save(notification: Notification): Promise<void> {
    const data = PrismaNotificationMapper.toPrisma(notification);

    await this.prisma.notification.update({
      where: { id: data.id },
      data,
    });
  }
}
