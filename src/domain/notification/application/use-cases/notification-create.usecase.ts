import { Injectable } from "@nestjs/common";

import { Either, right } from "@/core/either";
import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import { NotificationsRepository } from "@/domain/notification/application/repositories/notifications-repository";
import {
  buildPacketStatusNotificationTemplate,
  PacketNotificationStatus,
} from "@/domain/notification/application/templates/packet-status-notification-template";
import { Notification } from "@/domain/notification/enterprise/entities/notification";

export interface NotificationCreateUseCaseRequest {
  recipientId: string;
  packetId: string;
  status: PacketNotificationStatus;
  idempotencyKey: string;
}

type NotificationCreateUseCaseResponse = Either<
  null,
  {
    notification: Notification;
  }
>;

@Injectable()
export class NotificationCreateUseCase {
  constructor(private notificationsRepository: NotificationsRepository) {}

  async execute({
    recipientId,
    packetId,
    status,
    idempotencyKey,
  }: NotificationCreateUseCaseRequest): Promise<NotificationCreateUseCaseResponse> {
    const existingNotification =
      await this.notificationsRepository.findByIdempotencyKey(idempotencyKey);

    if (existingNotification) {
      return right({ notification: existingNotification });
    }

    const { title, content } = buildPacketStatusNotificationTemplate(
      status,
      packetId,
    );

    const notification = Notification.create({
      recipientId: new UniqueEntityID(recipientId),
      packetId: new UniqueEntityID(packetId),
      idempotencyKey,
      title,
      content,
    });

    await this.notificationsRepository.create(notification);

    return right({ notification });
  }
}
