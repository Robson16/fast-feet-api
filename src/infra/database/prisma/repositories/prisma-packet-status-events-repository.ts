import { Injectable } from "@nestjs/common";

import { PacketStatusEventsRepository } from "@/domain/order/application/repositories/packet-status-events-repository";
import { PacketStatusEvent } from "@/domain/order/enterprise/entities/packet-status-event";

import { PrismaPacketStatusEventMapper } from "../mappers/prisma-packet-status-event-mapper";
import { PrismaTransactionManager } from "../prisma-transaction-manager";

@Injectable()
export class PrismaPacketStatusEventsRepository implements PacketStatusEventsRepository {
  constructor(private transactionManager: PrismaTransactionManager) {}

  private get prisma() {
    return this.transactionManager.getClient();
  }

  async create(packetStatusEvent: PacketStatusEvent): Promise<void> {
    const data = PrismaPacketStatusEventMapper.toPrisma(packetStatusEvent);

    await this.prisma.packetStatusEvent.create({
      data,
    });
  }

  async findManyByPacketId(packetId: string): Promise<PacketStatusEvent[]> {
    const packetStatusEvents = await this.prisma.packetStatusEvent.findMany({
      where: {
        packetId,
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });

    return packetStatusEvents.map(PrismaPacketStatusEventMapper.toDomain);
  }
}
