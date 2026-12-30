import { Entity } from "@/core/entities/entity";
import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import { Optional } from "@/core/types/optional";

import { PacketStatus } from "./packet";

export interface PacketStatusEventProps {
  packetId: UniqueEntityID;
  fromStatus: PacketStatus | null;
  toStatus: PacketStatus;
  changedById: UniqueEntityID | null;
  delivererId: UniqueEntityID | null;
  reason: string | null;
  createdAt: Date;
}

export class PacketStatusEvent extends Entity<PacketStatusEventProps> {
  get packetId() {
    return this.props.packetId;
  }

  get fromStatus() {
    return this.props.fromStatus;
  }

  get toStatus() {
    return this.props.toStatus;
  }

  get changedById() {
    return this.props.changedById;
  }

  get delivererId() {
    return this.props.delivererId;
  }

  get reason() {
    return this.props.reason;
  }

  get createdAt() {
    return this.props.createdAt;
  }

  static create(
    props: Optional<PacketStatusEventProps, "createdAt">,
    id?: UniqueEntityID,
  ) {
    const packetStatusEvent = new PacketStatusEvent(
      {
        ...props,
        createdAt: props.createdAt ?? new Date(),
      },
      id,
    );

    return packetStatusEvent;
  }
}
