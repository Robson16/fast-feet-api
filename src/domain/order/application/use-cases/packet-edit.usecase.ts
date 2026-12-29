import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";

import { Either, left, right } from "@/core/either";
import { NotAllowedError } from "@/core/errors/not-allowed-error";
import { ResourceNotFoundError } from "@/core/errors/resource-not-found-error";
import { TransactionManager } from "@/core/repositories/transaction-manager";
import { PacketNotificationStatus } from "@/domain/notification/application/templates/packet-status-notification-template";
import { NotificationCreateUseCase } from "@/domain/notification/application/use-cases/notification-create.usecase";
import { DestinationsRepository } from "@/domain/order/application/repositories/destinations-repository";
import { PacketsRepository } from "@/domain/order/application/repositories/packets-repository";
import { Packet } from "@/domain/order/enterprise/entities/packet";
import { UsersRepository } from "@/domain/user/application/repositories/users-repository";

export class InvalidDelivererRoleError extends Error {
  constructor() {
    super("Assigned user must have DELIVERER role.");
  }
}

export interface PacketEditUseCaseRequest {
  packetId: string;
  destinationId?: string;
  delivererId?: string | null;
  idempotencyKey?: string;
}

type PacketEditUseCaseResponse = Either<
  ResourceNotFoundError | NotAllowedError | InvalidDelivererRoleError,
  { packet: Packet }
>;

@Injectable()
export class PacketEditUseCase {
  constructor(
    private packetsRepository: PacketsRepository,
    private destinationsRepository: DestinationsRepository,
    private usersRepository: UsersRepository,
    private notificationCreateUseCase: NotificationCreateUseCase,
    private transactionManager: TransactionManager,
  ) {}

  async execute({
    packetId,
    destinationId,
    delivererId,
    idempotencyKey,
  }: PacketEditUseCaseRequest): Promise<PacketEditUseCaseResponse> {
    const packet = await this.packetsRepository.findById(packetId);

    if (!packet) {
      return left(new ResourceNotFoundError("Packet not found."));
    }

    if (packet.status === "DELIVERED" || packet.status === "RETURNED") {
      return left(
        new NotAllowedError("Delivered or returned packets cannot be edited."),
      );
    }

    const currentDestination = await this.destinationsRepository.findById(
      packet.destinationId.toString(),
    );

    if (!currentDestination) {
      return left(new ResourceNotFoundError("Destination not found."));
    }

    let nextRecipientId = currentDestination.recipientId.toString();
    let hasChanges = false;
    let notificationStatus: PacketNotificationStatus | null = null;

    if (
      destinationId !== undefined &&
      destinationId !== packet.destinationId.toString()
    ) {
      const nextDestination =
        await this.destinationsRepository.findById(destinationId);

      if (!nextDestination) {
        return left(new ResourceNotFoundError("Destination not found."));
      }

      packet.destinationId = nextDestination.id;
      nextRecipientId = nextDestination.recipientId.toString();
      hasChanges = true;
    }

    if (delivererId === null) {
      if (packet.status === "WITHDRAWN") {
        packet.delivererId = undefined;
        packet.status = "AWAITING_WITHDRAWAL";
        packet.withdrawnAt = undefined;
        hasChanges = true;
        notificationStatus = "AWAITING_WITHDRAWAL";
      } else if (packet.delivererId) {
        packet.delivererId = undefined;
        packet.withdrawnAt = undefined;
        hasChanges = true;
      }
    } else if (delivererId !== undefined) {
      const deliverer = await this.usersRepository.findById(delivererId);

      if (!deliverer) {
        return left(new ResourceNotFoundError("Deliverer not found."));
      }

      if (deliverer.role.value !== "DELIVERER") {
        return left(new InvalidDelivererRoleError());
      }

      if (packet.status === "AWAITING_WITHDRAWAL") {
        packet.delivererId = deliverer.id;
        packet.status = "WITHDRAWN";
        packet.withdrawnAt = new Date();
        hasChanges = true;
        notificationStatus = "WITHDRAWN";
      } else if (packet.delivererId?.toString() !== deliverer.id.toString()) {
        packet.delivererId = deliverer.id;
        packet.withdrawnAt = new Date();
        hasChanges = true;
      }
    }

    if (!hasChanges) {
      return right({ packet });
    }

    if (!notificationStatus) {
      await this.packetsRepository.save(packet);

      return right({ packet });
    }

    const notificationIdempotencyKey =
      idempotencyKey?.trim() ||
      `packet:${packet.id.toString()}:status:${notificationStatus}:${randomUUID()}`;

    await this.transactionManager.run(async () => {
      await this.packetsRepository.save(packet);

      await this.notificationCreateUseCase.execute({
        recipientId: nextRecipientId,
        packetId: packet.id.toString(),
        status: notificationStatus,
        idempotencyKey: notificationIdempotencyKey,
      });
    });

    return right({ packet });
  }
}
