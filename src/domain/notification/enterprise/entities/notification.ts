import { Entity } from "@/core/entities/entity";
import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import { Optional } from "@/core/types/optional";

export interface NotificationProps {
  recipientId: UniqueEntityID;
  packetId: UniqueEntityID;
  idempotencyKey: string;
  title: string;
  content: string;
  readAt?: Date | null;
  createdAt: Date;
}

export class Notification extends Entity<NotificationProps> {
  get recipientId() {
    return this.props.recipientId;
  }

  get packetId() {
    return this.props.packetId;
  }

  get idempotencyKey() {
    return this.props.idempotencyKey;
  }

  get title() {
    return this.props.title;
  }

  get content() {
    return this.props.content;
  }

  get readAt() {
    return this.props.readAt;
  }

  get createdAt() {
    return this.props.createdAt;
  }

  read() {
    if (!this.props.readAt) {
      this.props.readAt = new Date();
    }
  }

  static create(
    props: Optional<NotificationProps, "createdAt" | "readAt">,
    id?: UniqueEntityID,
  ) {
    const notification = new Notification(
      {
        ...props,
        readAt: props.readAt ?? null,
        createdAt: props.createdAt ?? new Date(),
      },
      id,
    );

    return notification;
  }
}
