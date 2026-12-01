import { Injectable } from "@nestjs/common";

import { Either, left, right } from "@/core/either";
import { ResourceNotFoundError } from "@/core/errors/resource-not-found-error";
import { NotificationsRepository } from "@/domain/notification/application/repositories/notifications-repository";
import { Notification } from "@/domain/notification/enterprise/entities/notification";

interface NotificationReadUseCaseRequest {
  recipientId: string;
  notificationId: string;
}

type NotificationReadUseCaseResponse = Either<
  ResourceNotFoundError,
  {
    notification: Notification;
  }
>;

@Injectable()
export class NotificationReadUseCase {
  constructor(private notificationsRepository: NotificationsRepository) {}

  async execute({
    recipientId,
    notificationId,
  }: NotificationReadUseCaseRequest): Promise<NotificationReadUseCaseResponse> {
    const notification =
      await this.notificationsRepository.findById(notificationId);

    if (!notification) {
      return left(new ResourceNotFoundError("Notification not found."));
    }

    if (notification.recipientId.toString() !== recipientId) {
      return left(new ResourceNotFoundError("Notification not found."));
    }

    if (!notification.readAt) {
      notification.read();
      await this.notificationsRepository.save(notification);
    }

    return right({
      notification,
    });
  }
}
