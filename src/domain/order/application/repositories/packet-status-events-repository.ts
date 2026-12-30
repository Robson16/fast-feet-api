import { PacketStatusEvent } from "@/domain/order/enterprise/entities/packet-status-event";

export abstract class PacketStatusEventsRepository {
  abstract create(packetStatusEvent: PacketStatusEvent): Promise<void>;
  abstract findManyByPacketId(packetId: string): Promise<PacketStatusEvent[]>;
}
