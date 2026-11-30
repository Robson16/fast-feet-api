import { destinationMaker } from "test/factories/destination/destination-maker";
import { packetMaker } from "test/factories/packet/packet-maker";
import { InMemoryDestinationsRepository } from "test/repositories/in-memory-destinations-repository";
import { InMemoryNotificationsRepository } from "test/repositories/in-memory-notifications-repository";
import { InMemoryPacketsRepository } from "test/repositories/in-memory-packets-repository";
import { InMemoryTransactionManager } from "test/repositories/in-memory-transaction-manager";
import { InMemoryUsersRepository } from "test/repositories/in-memory-users-repository";

import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import { NotAllowedError } from "@/core/errors/not-allowed-error";
import { ResourceNotFoundError } from "@/core/errors/resource-not-found-error";
import { NotificationCreateUseCase } from "@/domain/notification/application/use-cases/notification-create.usecase";

import { PacketUpdateStatusToAwaitingWithdrawalUseCase } from "./packet-update-status-to-awaiting-withdrawal.usecase";

let inMemoryUsersRepository: InMemoryUsersRepository;
let inMemoryDestinationsRepository: InMemoryDestinationsRepository;
let inMemoryPacketsRepository: InMemoryPacketsRepository;
let inMemoryNotificationsRepository: InMemoryNotificationsRepository;
let notificationCreateUseCase: NotificationCreateUseCase;
let inMemoryTransactionManager: InMemoryTransactionManager;
let sut: PacketUpdateStatusToAwaitingWithdrawalUseCase; // Subject Under Test

describe("Define Packet as Awaiting Withdrawal", () => {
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
    sut = new PacketUpdateStatusToAwaitingWithdrawalUseCase(
      inMemoryPacketsRepository,
      inMemoryDestinationsRepository,
      notificationCreateUseCase,
      inMemoryTransactionManager,
    );
  });

  it("should be able to define packet as awaiting withdrawal and create a notification", async () => {
    const destination = destinationMaker();
    await inMemoryDestinationsRepository.create(destination);

    const packet = packetMaker({
      destinationId: destination.id,
      delivererId: new UniqueEntityID(),
      status: "WITHDRAWN",
    });

    await inMemoryPacketsRepository.create(packet);

    const result = await sut.execute({
      packetId: packet.id.toString(),
      idempotencyKey: "req-awaiting-1",
    });

    expect(result.isRight()).toBe(true);
    expect(inMemoryPacketsRepository.items[0]).toMatchObject({
      delivererId: undefined,
      status: "AWAITING_WITHDRAWAL",
    });

    expect(inMemoryNotificationsRepository.items).toHaveLength(1);
    expect(inMemoryNotificationsRepository.items[0]).toMatchObject({
      recipientId: destination.recipientId,
      packetId: packet.id,
      idempotencyKey: "req-awaiting-1",
      title: "Pacote aguardando retirada",
    });
  });

  it("should not be able to define a non existing packet as awaiting withdrawal", async () => {
    const result = await sut.execute({
      packetId: "non-existing-packet-id",
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
    expect(inMemoryNotificationsRepository.items).toHaveLength(0);
  });

  it("should not be able to define packet as awaiting withdrawal when destination does not exist", async () => {
    const packet = packetMaker({
      delivererId: new UniqueEntityID(),
      status: "WITHDRAWN",
    });

    await inMemoryPacketsRepository.create(packet);

    const result = await sut.execute({
      packetId: packet.id.toString(),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
    expect(inMemoryNotificationsRepository.items).toHaveLength(0);
  });

  it("should not be able to define a packet as awaiting withdrawal that already is defined as it", async () => {
    const packet = packetMaker({
      delivererId: undefined,
      status: "AWAITING_WITHDRAWAL",
    });

    await inMemoryPacketsRepository.create(packet);

    const result = await sut.execute({
      packetId: packet.id.toString(),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inMemoryNotificationsRepository.items).toHaveLength(0);
  });

  it("should not be able to reopen a packet that is already delivered", async () => {
    const packet = packetMaker({
      delivererId: new UniqueEntityID(),
      status: "DELIVERED",
    });

    await inMemoryPacketsRepository.create(packet);

    const result = await sut.execute({
      packetId: packet.id.toString(),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inMemoryNotificationsRepository.items).toHaveLength(0);
  });
});
