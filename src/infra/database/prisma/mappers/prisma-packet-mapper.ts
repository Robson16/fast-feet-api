import { Packet as PrismaPacket, Prisma } from "@prisma/client";

import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import {
  Packet,
  PacketStatus,
} from "@/domain/order/enterprise/entities/packet";

export class PrismaPacketMapper {
  static toDomain(raw: PrismaPacket): Packet {
    return Packet.create(
      {
        destinationId: new UniqueEntityID(raw.destinationId),
        delivererId: raw.delivererId
          ? new UniqueEntityID(raw.delivererId)
          : undefined,
        status: raw.status as PacketStatus,
        deliveryPhotoKey: raw.deliveryPhotoKey ?? undefined,
        deliveryPhotoMimeType: raw.deliveryPhotoMimeType ?? undefined,
        deliveryPhotoSize: raw.deliveryPhotoSize ?? undefined,
        deliveryPhotoUploadedAt: raw.deliveryPhotoUploadedAt ?? undefined,
        withdrawnAt: raw.withdrawnAt ?? undefined,
        deliveredAt: raw.deliveredAt ?? undefined,
        returnedAt: raw.returnedAt ?? undefined,
        returnReason: raw.returnReason ?? undefined,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(packet: Packet): Prisma.PacketUncheckedCreateInput {
    return {
      id: packet.id.toString(),
      destinationId: packet.destinationId.toString(),
      delivererId: packet.delivererId ? packet.delivererId.toString() : null,
      status: packet.status,
      deliveryPhotoKey: packet.deliveryPhotoKey ?? null,
      deliveryPhotoMimeType: packet.deliveryPhotoMimeType ?? null,
      deliveryPhotoSize: packet.deliveryPhotoSize ?? null,
      deliveryPhotoUploadedAt: packet.deliveryPhotoUploadedAt ?? null,
      withdrawnAt: packet.withdrawnAt ?? null,
      deliveredAt: packet.deliveredAt ?? null,
      returnedAt: packet.returnedAt ?? null,
      returnReason: packet.returnReason ?? null,
      createdAt: packet.createdAt,
      updatedAt: packet.updatedAt,
    };
  }
}
