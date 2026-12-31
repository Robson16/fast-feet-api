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
import { UsersRepository } from "@/domain/user/application/repositories/users-repository";

import { UnavailablePacketError } from "./errors/unavailable-packet-error";

interface PacketUpdateStatusToWithdrawnUseCaseRequest {
  delivererId: string;
  packetId: string;
  idempotencyKey?: string;
}

type PacketUpdateStatusToWithdrawnUseCaseResponse = Either<
  ResourceNotFoundError | UnavailablePacketError | NotAllowedError,
  {
    packet: Packet;
  }
>;

@Injectable()
export class PacketUpdateStatusToWithdrawnUseCase {
  constructor(
    private usersRepository: UsersRepository,
    private packetsRepository: PacketsRepository,
    private destinationsRepository: DestinationsRepository,
    private packetStatusEventsRepository: PacketStatusEventsRepository,
    private notificationCreateUseCase: NotificationCreateUseCase,
    private transactionManager: TransactionManager,
  ) {}

  async execute({
    delivererId,
    packetId,
    idempotencyKey,
  }: PacketUpdateStatusToWithdrawnUseCaseRequest): Promise<PacketUpdateStatusToWithdrawnUseCaseResponse> {
    const deliverer = await this.usersRepository.findById(delivererId);

    if (!deliverer) {
      return left(new ResourceNotFoundError("Deliverer not found."));
    }

    if (deliverer.role.value !== "DELIVERER") {
      return left(new NotAllowedError("Only deliverers can withdraw packets."));
    }

    const packet = await this.packetsRepository.findById(packetId);

    if (!packet) {
      return left(new ResourceNotFoundError("Packet not found."));
    }

    if (packet.status !== "AWAITING_WITHDRAWAL") {
      return left(
        new UnavailablePacketError("Packet unavailable to withdrawal."),
      );
    }

    const destination = await this.destinationsRepository.findById(
      packet.destinationId.toString(),
    );

    if (!destination) {
      return left(new ResourceNotFoundError("Destination not found."));
    }

    const fromStatus = packet.status;
    const withdrawnAt = new Date();
    const delivererUniqueId = new UniqueEntityID(delivererId);

    packet.delivererId = delivererUniqueId;
    packet.status = "WITHDRAWN";
    packet.withdrawnAt = withdrawnAt;

    const packetStatusEvent = PacketStatusEvent.create({
      packetId: packet.id,
      fromStatus,
      toStatus: packet.status,
      changedById: delivererUniqueId,
      delivererId: delivererUniqueId,
      reason: null,
      createdAt: withdrawnAt,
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
