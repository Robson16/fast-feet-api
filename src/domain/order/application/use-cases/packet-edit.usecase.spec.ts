import { destinationMaker } from "test/factories/destination/destination-maker";
import { packetMaker } from "test/factories/packet/packet-maker";
import { userMaker } from "test/factories/user/user-maker";
import { InMemoryDestinationsRepository } from "test/repositories/in-memory-destinations-repository";
import { InMemoryNotificationsRepository } from "test/repositories/in-memory-notifications-repository";
import { InMemoryPacketsRepository } from "test/repositories/in-memory-packets-repository";
import { InMemoryTransactionManager } from "test/repositories/in-memory-transaction-manager";
import { InMemoryUsersRepository } from "test/repositories/in-memory-users-repository";
import { vi } from "vitest";

import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import { NotAllowedError } from "@/core/errors/not-allowed-error";
import { ResourceNotFoundError } from "@/core/errors/resource-not-found-error";
import { NotificationCreateUseCase } from "@/domain/notification/application/use-cases/notification-create.usecase";
import { Role } from "@/domain/user/enterprise/entities/value-objects/role";

import {
  InvalidDelivererRoleError,
  PacketEditUseCase,
} from "./packet-edit.usecase";

let inMemoryUsersRepository: InMemoryUsersRepository;
let inMemoryDestinationsRepository: InMemoryDestinationsRepository;
let inMemoryPacketsRepository: InMemoryPacketsRepository;
let inMemoryNotificationsRepository: InMemoryNotificationsRepository;
let notificationCreateUseCase: NotificationCreateUseCase;
let inMemoryTransactionManager: InMemoryTransactionManager;
let sut: PacketEditUseCase;

describe("Edit Packet", () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    inMemoryDestinationsRepository = new InMemoryDestinationsRepository();
    inMemoryPacketsRepository = new InMemoryPacketsRepository(
      inMemoryUsersRepository,
      inMemoryDestinationsRepository,
    );
    inMemoryNotificationsRepository = new InMemoryNotificationsRepository();
    notificationCreateUseCase = new NotificationCreateUseCase(
      inMemoryNotificationsRepository,
    );
    inMemoryTransactionManager = new InMemoryTransactionManager();
    sut = new PacketEditUseCase(
      inMemoryPacketsRepository,
      inMemoryDestinationsRepository,
      inMemoryUsersRepository,
      notificationCreateUseCase,
      inMemoryTransactionManager,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be able to update destinationId on an awaiting packet without creating a notification", async () => {
    const currentDestination = destinationMaker();
    const nextDestination = destinationMaker();
    await inMemoryDestinationsRepository.create(currentDestination);
    await inMemoryDestinationsRepository.create(nextDestination);

    const packet = packetMaker({
      destinationId: currentDestination.id,
      status: "AWAITING_WITHDRAWAL",
    });
    await inMemoryPacketsRepository.create(packet);

    const transactionSpy = vi.spyOn(inMemoryTransactionManager, "run");

    const result = await sut.execute({
      packetId: packet.id.toString(),
      destinationId: nextDestination.id.toString(),
    });

    expect(result.isRight()).toBe(true);
    expect(inMemoryPacketsRepository.items[0].destinationId).toEqual(
      nextDestination.id,
    );
    expect(inMemoryNotificationsRepository.items).toHaveLength(0);
    expect(transactionSpy).not.toHaveBeenCalled();
  });

  it("should assign a deliverer, move packet to WITHDRAWN, set withdrawnAt, and create a notification", async () => {
    const destination = destinationMaker();
    const deliverer = userMaker({ role: Role.create("DELIVERER") });
    await inMemoryDestinationsRepository.create(destination);
    await inMemoryUsersRepository.create(deliverer);

    const packet = packetMaker({
      destinationId: destination.id,
      status: "AWAITING_WITHDRAWAL",
    });
    await inMemoryPacketsRepository.create(packet);

    const transactionSpy = vi.spyOn(inMemoryTransactionManager, "run");

    const result = await sut.execute({
      packetId: packet.id.toString(),
      delivererId: deliverer.id.toString(),
      idempotencyKey: "req-edit-withdraw-1",
    });

    expect(result.isRight()).toBe(true);
    expect(inMemoryPacketsRepository.items[0]).toMatchObject({
      delivererId: deliverer.id,
      status: "WITHDRAWN",
    });
    expect(inMemoryPacketsRepository.items[0].withdrawnAt).toBeInstanceOf(Date);
    expect(transactionSpy).toHaveBeenCalledTimes(1);
    expect(inMemoryNotificationsRepository.items).toHaveLength(1);
    expect(inMemoryNotificationsRepository.items[0]).toMatchObject({
      recipientId: destination.recipientId,
      packetId: packet.id,
      idempotencyKey: "req-edit-withdraw-1",
    });
  });

  it("should notify the new destination recipient when updating destination and assigning deliverer together", async () => {
    const currentDestination = destinationMaker();
    const nextDestination = destinationMaker();
    const deliverer = userMaker({ role: Role.create("DELIVERER") });
    await inMemoryDestinationsRepository.create(currentDestination);
    await inMemoryDestinationsRepository.create(nextDestination);
    await inMemoryUsersRepository.create(deliverer);

    const packet = packetMaker({
      destinationId: currentDestination.id,
      status: "AWAITING_WITHDRAWAL",
    });
    await inMemoryPacketsRepository.create(packet);

    const result = await sut.execute({
      packetId: packet.id.toString(),
      destinationId: nextDestination.id.toString(),
      delivererId: deliverer.id.toString(),
      idempotencyKey: "req-edit-both-1",
    });

    expect(result.isRight()).toBe(true);
    expect(inMemoryPacketsRepository.items[0].destinationId).toEqual(
      nextDestination.id,
    );
    expect(inMemoryNotificationsRepository.items).toHaveLength(1);
    expect(inMemoryNotificationsRepository.items[0].recipientId).toEqual(
      nextDestination.recipientId,
    );
  });

  it("should reassign deliverer on a WITHDRAWN packet and update withdrawnAt without creating a notification", async () => {
    const destination = destinationMaker();
    const firstDeliverer = userMaker({ role: Role.create("DELIVERER") });
    const secondDeliverer = userMaker({ role: Role.create("DELIVERER") });
    await inMemoryDestinationsRepository.create(destination);
    await inMemoryUsersRepository.create(firstDeliverer);
    await inMemoryUsersRepository.create(secondDeliverer);

    const initialWithdrawnAt = new Date("2026-01-01T10:00:00.000Z");
    const packet = packetMaker({
      destinationId: destination.id,
      delivererId: firstDeliverer.id,
      status: "WITHDRAWN",
      withdrawnAt: initialWithdrawnAt,
    });
    await inMemoryPacketsRepository.create(packet);

    const transactionSpy = vi.spyOn(inMemoryTransactionManager, "run");

    const result = await sut.execute({
      packetId: packet.id.toString(),
      delivererId: secondDeliverer.id.toString(),
    });

    expect(result.isRight()).toBe(true);
    expect(inMemoryPacketsRepository.items[0]).toMatchObject({
      delivererId: secondDeliverer.id,
      status: "WITHDRAWN",
    });
    expect(
      inMemoryPacketsRepository.items[0].withdrawnAt!.getTime(),
    ).toBeGreaterThan(initialWithdrawnAt.getTime());
    expect(inMemoryNotificationsRepository.items).toHaveLength(0);
    expect(transactionSpy).not.toHaveBeenCalled();
  });

  it("should unassign deliverer on a WITHDRAWN packet, return to AWAITING_WITHDRAWAL, clear withdrawnAt, and notify", async () => {
    const destination = destinationMaker();
    const deliverer = userMaker({ role: Role.create("DELIVERER") });
    await inMemoryDestinationsRepository.create(destination);
    await inMemoryUsersRepository.create(deliverer);

    const packet = packetMaker({
      destinationId: destination.id,
      delivererId: deliverer.id,
      status: "WITHDRAWN",
      withdrawnAt: new Date("2026-01-01T10:00:00.000Z"),
    });
    await inMemoryPacketsRepository.create(packet);

    const transactionSpy = vi.spyOn(inMemoryTransactionManager, "run");

    const result = await sut.execute({
      packetId: packet.id.toString(),
      delivererId: null,
      idempotencyKey: "req-edit-unassign-1",
    });

    expect(result.isRight()).toBe(true);
    expect(inMemoryPacketsRepository.items[0]).toMatchObject({
      delivererId: undefined,
      status: "AWAITING_WITHDRAWAL",
      withdrawnAt: undefined,
    });
    expect(transactionSpy).toHaveBeenCalledTimes(1);
    expect(inMemoryNotificationsRepository.items).toHaveLength(1);
    expect(inMemoryNotificationsRepository.items[0]).toMatchObject({
      recipientId: destination.recipientId,
      packetId: packet.id,
      idempotencyKey: "req-edit-unassign-1",
      title: "Packet awaiting pickup",
    });
  });

  it("should be a no-op when values do not change or delivererId is null on an awaiting packet", async () => {
    const destination = destinationMaker();
    await inMemoryDestinationsRepository.create(destination);

    const packet = packetMaker({
      destinationId: destination.id,
      status: "AWAITING_WITHDRAWAL",
    });
    await inMemoryPacketsRepository.create(packet);

    const saveSpy = vi.spyOn(inMemoryPacketsRepository, "save");

    const result = await sut.execute({
      packetId: packet.id.toString(),
      destinationId: destination.id.toString(),
      delivererId: null,
    });

    expect(result.isRight()).toBe(true);
    expect(saveSpy).not.toHaveBeenCalled();
    expect(inMemoryNotificationsRepository.items).toHaveLength(0);
  });

  it("should not duplicate notifications when reusing the same idempotencyKey across transitions", async () => {
    const destination = destinationMaker();
    const deliverer = userMaker({ role: Role.create("DELIVERER") });
    await inMemoryDestinationsRepository.create(destination);
    await inMemoryUsersRepository.create(deliverer);

    const packet = packetMaker({
      destinationId: destination.id,
      status: "AWAITING_WITHDRAWAL",
    });
    await inMemoryPacketsRepository.create(packet);

    await sut.execute({
      packetId: packet.id.toString(),
      delivererId: deliverer.id.toString(),
      idempotencyKey: "shared-key",
    });

    await sut.execute({
      packetId: packet.id.toString(),
      delivererId: null,
      idempotencyKey: "shared-key",
    });

    expect(inMemoryNotificationsRepository.items).toHaveLength(1);
    expect(inMemoryNotificationsRepository.items[0].idempotencyKey).toBe(
      "shared-key",
    );
  });

  it("should propagate notification creation failures inside transactionManager.run", async () => {
    const destination = destinationMaker();
    const deliverer = userMaker({ role: Role.create("DELIVERER") });
    await inMemoryDestinationsRepository.create(destination);
    await inMemoryUsersRepository.create(deliverer);

    const packet = packetMaker({
      destinationId: destination.id,
      status: "AWAITING_WITHDRAWAL",
    });
    await inMemoryPacketsRepository.create(packet);

    const transactionSpy = vi.spyOn(inMemoryTransactionManager, "run");
    vi.spyOn(notificationCreateUseCase, "execute").mockRejectedValueOnce(
      new Error("Notification persistence failed"),
    );

    await expect(
      sut.execute({
        packetId: packet.id.toString(),
        delivererId: deliverer.id.toString(),
      }),
    ).rejects.toThrow("Notification persistence failed");

    expect(transactionSpy).toHaveBeenCalledTimes(1);
  });

  it("should return ResourceNotFoundError when packet does not exist", async () => {
    const result = await sut.execute({
      packetId: "non-existing-packet-id",
      delivererId: null,
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("should return NotAllowedError when packet is DELIVERED or RETURNED", async () => {
    const destination = destinationMaker();
    await inMemoryDestinationsRepository.create(destination);

    const deliveredPacket = packetMaker({
      destinationId: destination.id,
      delivererId: new UniqueEntityID(),
      status: "DELIVERED",
    });
    const returnedPacket = packetMaker({
      destinationId: destination.id,
      status: "RETURNED",
    });
    await inMemoryPacketsRepository.create(deliveredPacket);
    await inMemoryPacketsRepository.create(returnedPacket);

    const deliveredResult = await sut.execute({
      packetId: deliveredPacket.id.toString(),
      delivererId: null,
    });
    const returnedResult = await sut.execute({
      packetId: returnedPacket.id.toString(),
      destinationId: destination.id.toString(),
    });

    expect(deliveredResult.isLeft()).toBe(true);
    expect(deliveredResult.value).toBeInstanceOf(NotAllowedError);
    expect(returnedResult.isLeft()).toBe(true);
    expect(returnedResult.value).toBeInstanceOf(NotAllowedError);
  });

  it("should return ResourceNotFoundError when new destination does not exist", async () => {
    const destination = destinationMaker();
    await inMemoryDestinationsRepository.create(destination);

    const packet = packetMaker({
      destinationId: destination.id,
      status: "AWAITING_WITHDRAWAL",
    });
    await inMemoryPacketsRepository.create(packet);

    const result = await sut.execute({
      packetId: packet.id.toString(),
      destinationId: "non-existing-destination-id",
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("should return ResourceNotFoundError when deliverer does not exist", async () => {
    const destination = destinationMaker();
    await inMemoryDestinationsRepository.create(destination);

    const packet = packetMaker({
      destinationId: destination.id,
      status: "AWAITING_WITHDRAWAL",
    });
    await inMemoryPacketsRepository.create(packet);

    const result = await sut.execute({
      packetId: packet.id.toString(),
      delivererId: "non-existing-deliverer-id",
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
  });

  it("should return InvalidDelivererRoleError when selected user is not a DELIVERER", async () => {
    const destination = destinationMaker();
    const recipient = userMaker({ role: Role.create("RECIPIENT") });
    await inMemoryDestinationsRepository.create(destination);
    await inMemoryUsersRepository.create(recipient);

    const packet = packetMaker({
      destinationId: destination.id,
      status: "AWAITING_WITHDRAWAL",
    });
    await inMemoryPacketsRepository.create(packet);

    const result = await sut.execute({
      packetId: packet.id.toString(),
      delivererId: recipient.id.toString(),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(InvalidDelivererRoleError);
    expect(inMemoryNotificationsRepository.items).toHaveLength(0);
  });
});
