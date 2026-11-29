import { randomUUID } from "node:crypto";

import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import {
  Notification,
  NotificationProps,
} from "@/domain/notification/enterprise/entities/notification";

export function notificationMaker(
  override: Partial<NotificationProps> = {},
  id?: UniqueEntityID,
) {
  return Notification.create(
    {
      recipientId: new UniqueEntityID(),
      packetId: new UniqueEntityID(),
      idempotencyKey: `notification-${randomUUID()}`,
      title: "Pacote atualizado",
      content: "O status do seu pacote foi atualizado.",
      ...override,
    },
    id,
  );
}
