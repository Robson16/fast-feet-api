import { Injectable } from "@nestjs/common";

import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import {
  PacketStatusEvent,
  PacketStatusEventProps,
} from "@/domain/order/enterprise/entities/packet-status-event";
import { PrismaPacketStatusEventMapper } from "@/infra/database/prisma/mappers/prisma-packet-status-event-mapper";
import { PrismaService } from "@/infra/database/prisma/prisma.service";

import { packetStatusEventMaker } from "./packet-status-event-maker";

@Injectable()
export class PacketStatusEventFactory {
  constructor(private prisma: PrismaService) {}

  async makePrismaPacketStatusEvent(
    data: Partial<PacketStatusEventProps> = {},
    id?: UniqueEntityID,
  ): Promise<PacketStatusEvent> {
    const packetStatusEvent = packetStatusEventMaker(data, id);

    await this.prisma.packetStatusEvent.create({
      data: PrismaPacketStatusEventMapper.toPrisma(packetStatusEvent),
    });

    return packetStatusEvent;
  }
}
