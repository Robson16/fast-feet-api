import {
  PacketStatusEvent as PrismaPacketStatusEvent,
  Prisma,
} from "@prisma/client";

import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import { PacketStatus } from "@/domain/order/enterprise/entities/packet";
import { PacketStatusEvent } from "@/domain/order/enterprise/entities/packet-status-event";

export class PrismaPacketStatusEventMapper {
  static toDomain(raw: PrismaPacketStatusEvent): PacketStatusEvent {
    return PacketStatusEvent.create(
      {
        packetId: new UniqueEntityID(raw.packetId),
        fromStatus: raw.fromStatus as PacketStatus | null,
        toStatus: raw.toStatus as PacketStatus,
        changedById: raw.changedById
          ? new UniqueEntityID(raw.changedById)
          : null,
        delivererId: raw.delivererId
          ? new UniqueEntityID(raw.delivererId)
          : null,
        reason: raw.reason ?? null,
        createdAt: raw.createdAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(
    packetStatusEvent: PacketStatusEvent,
  ): Prisma.PacketStatusEventUncheckedCreateInput {
    return {
      id: packetStatusEvent.id.toString(),
      packetId: packetStatusEvent.packetId.toString(),
      fromStatus: packetStatusEvent.fromStatus ?? null,
      toStatus: packetStatusEvent.toStatus,
      changedById: packetStatusEvent.changedById
        ? packetStatusEvent.changedById.toString()
        : null,
      delivererId: packetStatusEvent.delivererId
        ? packetStatusEvent.delivererId.toString()
        : null,
      reason: packetStatusEvent.reason ?? null,
      createdAt: packetStatusEvent.createdAt,
    };
  }
}
