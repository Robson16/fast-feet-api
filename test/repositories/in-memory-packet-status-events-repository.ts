import { PacketStatusEventsRepository } from "@/domain/order/application/repositories/packet-status-events-repository";
import { PacketStatusEvent } from "@/domain/order/enterprise/entities/packet-status-event";

export class InMemoryPacketStatusEventsRepository implements PacketStatusEventsRepository {
  public items: PacketStatusEvent[] = [];

  async create(packetStatusEvent: PacketStatusEvent): Promise<void> {
    this.items.push(packetStatusEvent);
  }

  async findManyByPacketId(packetId: string): Promise<PacketStatusEvent[]> {
    return this.items
      .filter((item) => item.packetId.toString() === packetId)
      .sort((a, b) => {
        const dateDiff = b.createdAt.getTime() - a.createdAt.getTime();
        if (dateDiff !== 0) return dateDiff;
        return b.id.toString().localeCompare(a.id.toString());
      });
  }
}
