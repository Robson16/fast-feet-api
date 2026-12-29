import { Packet } from "@/domain/order/enterprise/entities/packet";

export class PacketPresenter {
  static toHTTP(packet: Packet) {
    return {
      id: packet.id.toString(),
      destinationId: packet.destinationId.toString(),
      delivererId: packet.delivererId?.toString() ?? null,
      status: packet.status,
      withdrawnAt: packet.withdrawnAt ?? null,
      deliveredAt: packet.deliveredAt ?? null,
      returnedAt: packet.returnedAt ?? null,
      returnReason: packet.returnReason ?? null,
      createdAt: packet.createdAt,
      updatedAt: packet.updatedAt ?? null,
    };
  }
}
