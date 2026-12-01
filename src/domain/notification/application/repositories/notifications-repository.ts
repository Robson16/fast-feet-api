import { PaginationParams } from "@/core/repositories/pagination-params";
import { Notification } from "@/domain/notification/enterprise/entities/notification";

export interface FindManyNotificationsByRecipientParams extends PaginationParams {
  unreadOnly?: boolean;
}

export abstract class NotificationsRepository {
  abstract create(notification: Notification): Promise<void>;
  abstract findById(id: string): Promise<Notification | null>;
  abstract findByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<Notification | null>;
  abstract findManyByRecipientId(
    recipientId: string,
    params: FindManyNotificationsByRecipientParams,
  ): Promise<Notification[]>;
  abstract save(notification: Notification): Promise<void>;
}
