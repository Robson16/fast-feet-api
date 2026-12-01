import { DEFAULT_PER_PAGE } from "@/core/repositories/pagination-params";
import {
  FindManyNotificationsByRecipientParams,
  NotificationsRepository,
} from "@/domain/notification/application/repositories/notifications-repository";
import { Notification } from "@/domain/notification/enterprise/entities/notification";

export class InMemoryNotificationsRepository implements NotificationsRepository {
  public items: Notification[] = [];

  async create(notification: Notification): Promise<void> {
    this.items.push(notification);
  }

  async findById(id: string): Promise<Notification | null> {
    const notification = this.items.find((item) => item.id.toString() === id);

    return notification ?? null;
  }

  async findByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<Notification | null> {
    const notification = this.items.find(
      (item) => item.idempotencyKey === idempotencyKey,
    );

    return notification ?? null;
  }

  async findManyByRecipientId(
    recipientId: string,
    { page, unreadOnly }: FindManyNotificationsByRecipientParams,
  ): Promise<Notification[]> {
    return this.items
      .filter((item) => {
        if (item.recipientId.toString() !== recipientId) return false;
        if (unreadOnly && item.readAt !== null && item.readAt !== undefined) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dateDiff = b.createdAt.getTime() - a.createdAt.getTime();
        if (dateDiff !== 0) return dateDiff;
        return b.id.toString().localeCompare(a.id.toString());
      })
      .slice((page - 1) * DEFAULT_PER_PAGE, page * DEFAULT_PER_PAGE);
  }

  async save(notification: Notification): Promise<void> {
    const itemIndex = this.items.findIndex((item) =>
      item.id.equals(notification.id),
    );

    if (itemIndex >= 0) {
      this.items[itemIndex] = notification;
    }
  }
}
