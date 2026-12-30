import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import {
  PacketStatusEvent,
  PacketStatusEventProps,
} from "@/domain/order/enterprise/entities/packet-status-event";

export function packetStatusEventMaker(
  override: Partial<PacketStatusEventProps> = {},
  id?: UniqueEntityID,
) {
  const packetStatusEvent = PacketStatusEvent.create(
    {
      packetId: new UniqueEntityID(),
      fromStatus: null,
      toStatus: "AWAITING_WITHDRAWAL",
      changedById: null,
      delivererId: null,
      reason: null,
      ...override,
    },
    id,
  );

  return packetStatusEvent;
}
