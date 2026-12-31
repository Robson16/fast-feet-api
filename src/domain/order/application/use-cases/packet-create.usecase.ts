import { Injectable } from "@nestjs/common";

import { Either, left, right } from "@/core/either";
import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import { ResourceNotFoundError } from "@/core/errors/resource-not-found-error";
import { TransactionManager } from "@/core/repositories/transaction-manager";
import { DestinationsRepository } from "@/domain/order/application/repositories/destinations-repository";
import { PacketStatusEventsRepository } from "@/domain/order/application/repositories/packet-status-events-repository";
import { PacketsRepository } from "@/domain/order/application/repositories/packets-repository";
import { Packet } from "@/domain/order/enterprise/entities/packet";
import { PacketStatusEvent } from "@/domain/order/enterprise/entities/packet-status-event";

interface PacketCreateUseCaseRequest {
  destinationId: string;
  changedById: string;
}

type PacketCreateUseCaseResponse = Either<
  ResourceNotFoundError,
  {
    packet: Packet;
  }
>;

@Injectable()
export class PacketCreateUseCase {
  constructor(
    private destinationsRepository: DestinationsRepository,
    private packetsRepository: PacketsRepository,
    private packetStatusEventsRepository: PacketStatusEventsRepository,
    private transactionManager: TransactionManager,
  ) {}

  private async isDestinationExistent(destinationId: string): Promise<boolean> {
    const destination =
      await this.destinationsRepository.findById(destinationId);

    return !!destination;
  }

  async execute({
    destinationId,
    changedById,
  }: PacketCreateUseCaseRequest): Promise<PacketCreateUseCaseResponse> {
    if (!(await this.isDestinationExistent(destinationId))) {
      return left(new ResourceNotFoundError("Destination not found."));
    }

    const packet = Packet.create({
      destinationId: new UniqueEntityID(destinationId),
    });
    const packetStatusEvent = PacketStatusEvent.create({
      packetId: packet.id,
      fromStatus: null,
      toStatus: packet.status,
      changedById: new UniqueEntityID(changedById),
      delivererId: null,
      reason: null,
      createdAt: packet.createdAt,
    });

    await this.transactionManager.run(async () => {
      await this.packetsRepository.create(packet);
      await this.packetStatusEventsRepository.create(packetStatusEvent);
    });

    return right({
      packet,
    });
  }
}
