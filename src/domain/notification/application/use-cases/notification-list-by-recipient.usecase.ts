import { Injectable } from "@nestjs/common";

import { Either, right } from "@/core/either";
import { NotificationsRepository } from "@/domain/notification/application/repositories/notifications-repository";
import { Notification } from "@/domain/notification/enterprise/entities/notification";

interface NotificationListByRecipientUseCaseRequest {
  recipientId: string;
  page: number;
  unreadOnly?: boolean;
}

type NotificationListByRecipientUseCaseResponse = Either<
  null,
  {
    notifications: Notification[];
  }
>;

@Injectable()
export class NotificationListByRecipientUseCase {
  constructor(private notificationsRepository: NotificationsRepository) {}

  async execute({
    recipientId,
    page,
    unreadOnly,
  }: NotificationListByRecipientUseCaseRequest): Promise<NotificationListByRecipientUseCaseResponse> {
    const notifications =
      await this.notificationsRepository.findManyByRecipientId(recipientId, {
        page,
        unreadOnly,
      });

    return right({
      notifications,
    });
  }
}
