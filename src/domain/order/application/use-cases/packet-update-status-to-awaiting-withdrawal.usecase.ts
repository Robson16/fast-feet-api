import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";

import { Either, left, right } from "@/core/either";
import { NotAllowedError } from "@/core/errors/not-allowed-error";
import { ResourceNotFoundError } from "@/core/errors/resource-not-found-error";
import { TransactionManager } from "@/core/repositories/transaction-manager";
import { NotificationCreateUseCase } from "@/domain/notification/application/use-cases/notification-create.usecase";
import { DestinationsRepository } from "@/domain/order/application/repositories/destinations-repository";
import { PacketsRepository } from "@/domain/order/application/repositories/packets-repository";
import { Packet } from "@/domain/order/enterprise/entities/packet";

interface PacketUpdateStatusToAwaitingWithdrawalUseCaseRequest {
  packetId: string;
  idempotencyKey?: string;
}

type PacketUpdateStatusToAwaitingWithdrawalUseCaseResponse = Either<
  ResourceNotFoundError | NotAllowedError,
  {
    packet: Packet;
  }
>;

@Injectable()
export class PacketUpdateStatusToAwaitingWithdrawalUseCase {
  constructor(
    private packetsRepository: PacketsRepository,
    private destinationsRepository: DestinationsRepository,
    private notificationCreateUseCase: NotificationCreateUseCase,
    private transactionManager: TransactionManager,
  ) {}

  async execute({
    packetId,
    idempotencyKey,
  }: PacketUpdateStatusToAwaitingWithdrawalUseCaseRequest): Promise<PacketUpdateStatusToAwaitingWithdrawalUseCaseResponse> {
    const packet = await this.packetsRepository.findById(packetId);

    if (!packet) {
      return left(new ResourceNotFoundError("Packet not found."));
    }

    if (packet.status === "AWAITING_WITHDRAWAL") {
      return left(new NotAllowedError("Packet already awaiting withdrawal."));
    }

    if (packet.status === "DELIVERED") {
      return left(new NotAllowedError("Packet already delivered."));
    }

    const destination = await this.destinationsRepository.findById(
      packet.destinationId.toString(),
    );

    if (!destination) {
      return left(new ResourceNotFoundError("Destination not found."));
    }

    packet.delivererId = undefined;
    packet.status = "AWAITING_WITHDRAWAL";

    const notificationIdempotencyKey =
      idempotencyKey ??
      `packet:${packet.id.toString()}:status:${packet.status}:${randomUUID()}`;

    await this.transactionManager.run(async () => {
      await this.packetsRepository.save(packet);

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
