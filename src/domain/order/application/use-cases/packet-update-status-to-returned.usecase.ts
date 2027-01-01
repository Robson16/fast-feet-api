import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";

import { Either, left, right } from "@/core/either";
import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import { NotAllowedError } from "@/core/errors/not-allowed-error";
import { ResourceNotFoundError } from "@/core/errors/resource-not-found-error";
import { TransactionManager } from "@/core/repositories/transaction-manager";
import { NotificationCreateUseCase } from "@/domain/notification/application/use-cases/notification-create.usecase";
import { DestinationsRepository } from "@/domain/order/application/repositories/destinations-repository";
import { PacketStatusEventsRepository } from "@/domain/order/application/repositories/packet-status-events-repository";
import { PacketsRepository } from "@/domain/order/application/repositories/packets-repository";
import { Packet } from "@/domain/order/enterprise/entities/packet";
import { PacketStatusEvent } from "@/domain/order/enterprise/entities/packet-status-event";

interface PacketUpdateStatusToReturnedUseCaseRequest {
  packetId: string;
  changedById: string;
  returnReason?: string;
  idempotencyKey?: string;
}

type PacketUpdateStatusToReturnedUseCaseResponse = Either<
  ResourceNotFoundError | NotAllowedError,
  {
    packet: Packet;
  }
>;

@Injectable()
export class PacketUpdateStatusToReturnedUseCase {
  constructor(
    private packetsRepository: PacketsRepository,
    private destinationsRepository: DestinationsRepository,
    private packetStatusEventsRepository: PacketStatusEventsRepository,
    private notificationCreateUseCase: NotificationCreateUseCase,
    private transactionManager: TransactionManager,
  ) {}

  async execute({
    packetId,
    changedById,
    returnReason,
    idempotencyKey,
  }: PacketUpdateStatusToReturnedUseCaseRequest): Promise<PacketUpdateStatusToReturnedUseCaseResponse> {
    const packet = await this.packetsRepository.findById(packetId);

    if (!packet) {
      return left(new ResourceNotFoundError("Packet not found."));
    }

    if (packet.status === "RETURNED") {
      return left(new NotAllowedError("Packet already returned."));
    }

    if (
      packet.status === "AWAITING_WITHDRAWAL" &&
      packet.delivererId === undefined
    ) {
      return left(new NotAllowedError("Packet still awaiting withdrawal."));
    }

    const destination = await this.destinationsRepository.findById(
      packet.destinationId.toString(),
    );

    if (!destination) {
      return left(new ResourceNotFoundError("Destination not found."));
    }

    const normalizedReturnReason = returnReason?.trim() || undefined;
    const fromStatus = packet.status;
    const previousDelivererId = packet.delivererId ?? null;
    const returnedAt = new Date();

    packet.delivererId = undefined;
    packet.status = "RETURNED";
    packet.returnedAt = returnedAt;
    packet.returnReason = normalizedReturnReason;

    const packetStatusEvent = PacketStatusEvent.create({
      packetId: packet.id,
      fromStatus,
      toStatus: packet.status,
      changedById: new UniqueEntityID(changedById),
      delivererId: previousDelivererId,
      reason: normalizedReturnReason ?? null,
      createdAt: returnedAt,
    });

    const notificationIdempotencyKey =
      idempotencyKey ??
      `packet:${packet.id.toString()}:status:${packet.status}:${randomUUID()}`;

    await this.transactionManager.run(async () => {
      await this.packetsRepository.save(packet);
      await this.packetStatusEventsRepository.create(packetStatusEvent);

      await this.notificationCreateUseCase.execute({
        recipientId: destination.recipientId.toString(),
        packetId: packet.id.toString(),
        status: packet.status,
        idempotencyKey: notificationIdempotencyKey,
      });
    });

    return right({
      packet,
    });
  }
}
