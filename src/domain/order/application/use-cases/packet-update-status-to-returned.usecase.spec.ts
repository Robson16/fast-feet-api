import { destinationMaker } from "test/factories/destination/destination-maker";
import { packetMaker } from "test/factories/packet/packet-maker";
import { InMemoryDestinationsRepository } from "test/repositories/in-memory-destinations-repository";
import { InMemoryNotificationsRepository } from "test/repositories/in-memory-notifications-repository";
import { InMemoryPacketStatusEventsRepository } from "test/repositories/in-memory-packet-status-events-repository";
import { InMemoryPacketsRepository } from "test/repositories/in-memory-packets-repository";
import { InMemoryTransactionManager } from "test/repositories/in-memory-transaction-manager";
import { InMemoryUsersRepository } from "test/repositories/in-memory-users-repository";

import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import { NotAllowedError } from "@/core/errors/not-allowed-error";
import { ResourceNotFoundError } from "@/core/errors/resource-not-found-error";
import { NotificationCreateUseCase } from "@/domain/notification/application/use-cases/notification-create.usecase";

import { PacketUpdateStatusToReturnedUseCase } from "./packet-update-status-to-returned.usecase";

let inMemoryUsersRepository: InMemoryUsersRepository;
let inMemoryDestinationsRepository: InMemoryDestinationsRepository;
let inMemoryPacketsRepository: InMemoryPacketsRepository;
let inMemoryPacketStatusEventsRepository: InMemoryPacketStatusEventsRepository;
let inMemoryNotificationsRepository: InMemoryNotificationsRepository;
let notificationCreateUseCase: NotificationCreateUseCase;
let inMemoryTransactionManager: InMemoryTransactionManager;
let sut: PacketUpdateStatusToReturnedUseCase; // Subject Under Test

describe("Return Packet", () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    inMemoryDestinationsRepository = new InMemoryDestinationsRepository();
    inMemoryPacketsRepository = new InMemoryPacketsRepository(
      inMemoryUsersRepository,
      inMemoryDestinationsRepository,
    );
    inMemoryPacketStatusEventsRepository =
      new InMemoryPacketStatusEventsRepository();
    inMemoryNotificationsRepository = new InMemoryNotificationsRepository();
    notificationCreateUseCase = new NotificationCreateUseCase(
      inMemoryNotificationsRepository,
    );
    inMemoryTransactionManager = new InMemoryTransactionManager();
    sut = new PacketUpdateStatusToReturnedUseCase(
      inMemoryPacketsRepository,
      inMemoryDestinationsRepository,
      inMemoryPacketStatusEventsRepository,
      notificationCreateUseCase,
      inMemoryTransactionManager,
    );
  });

  it("should be able to return a packet, preserve previous deliverer in the status event, and create a notification", async () => {
    const adminId = new UniqueEntityID();
    const previousDelivererId = new UniqueEntityID();
    const destination = destinationMaker();
    await inMemoryDestinationsRepository.create(destination);

    const packet = packetMaker({
      destinationId: destination.id,
      delivererId: previousDelivererId,
      status: "WITHDRAWN",
    });

    await inMemoryPacketsRepository.create(packet);

    const result = await sut.execute({
      packetId: packet.id.toString(),
      changedById: adminId.toString(),
      idempotencyKey: "req-returned-1",
    });

    expect(result.isRight()).toBe(true);

    const updatedPacket = inMemoryPacketsRepository.items[0];
    expect(updatedPacket).toMatchObject({
      delivererId: undefined,
      status: "RETURNED",
      returnedAt: expect.any(Date),
      returnReason: undefined,
    });

    expect(inMemoryPacketStatusEventsRepository.items).toHaveLength(1);
    expect(inMemoryPacketStatusEventsRepository.items[0]).toMatchObject({
      packetId: packet.id,
      fromStatus: "WITHDRAWN",
      toStatus: "RETURNED",
      changedById: adminId,
      delivererId: previousDelivererId,
      reason: null,
      createdAt: updatedPacket.returnedAt,
    });

    expect(inMemoryNotificationsRepository.items).toHaveLength(1);
    expect(inMemoryNotificationsRepository.items[0]).toMatchObject({
      recipientId: destination.recipientId,
      packetId: packet.id,
      idempotencyKey: "req-returned-1",
      title: "Packet returned",
    });
  });

  it("should trim and persist optional returnReason on both packet and status event", async () => {
    const adminId = new UniqueEntityID();
    const previousDelivererId = new UniqueEntityID();
    const destination = destinationMaker();
    await inMemoryDestinationsRepository.create(destination);

    const packet = packetMaker({
      destinationId: destination.id,
      delivererId: previousDelivererId,
      status: "WITHDRAWN",
    });

    await inMemoryPacketsRepository.create(packet);

    const result = await sut.execute({
      packetId: packet.id.toString(),
      changedById: adminId.toString(),
      returnReason: "  Recipient absent  ",
    });

    expect(result.isRight()).toBe(true);
    expect(inMemoryPacketsRepository.items[0]).toMatchObject({
      delivererId: undefined,
      status: "RETURNED",
      returnedAt: expect.any(Date),
      returnReason: "Recipient absent",
    });
    expect(inMemoryPacketStatusEventsRepository.items).toHaveLength(1);
    expect(inMemoryPacketStatusEventsRepository.items[0]).toMatchObject({
      packetId: packet.id,
      fromStatus: "WITHDRAWN",
      toStatus: "RETURNED",
      changedById: adminId,
      delivererId: previousDelivererId,
      reason: "Recipient absent",
    });
  });

  it("should not be able to return a non existing packet", async () => {
    const result = await sut.execute({
      packetId: "non-existing-packet-id",
      changedById: new UniqueEntityID().toString(),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
    expect(inMemoryPacketStatusEventsRepository.items).toHaveLength(0);
    expect(inMemoryNotificationsRepository.items).toHaveLength(0);
  });

  it("should not be able to return a packet when destination does not exist", async () => {
    const packet = packetMaker({
      delivererId: new UniqueEntityID(),
      status: "WITHDRAWN",
    });

    await inMemoryPacketsRepository.create(packet);

    const result = await sut.execute({
      packetId: packet.id.toString(),
      changedById: new UniqueEntityID().toString(),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
    expect(inMemoryPacketStatusEventsRepository.items).toHaveLength(0);
    expect(inMemoryNotificationsRepository.items).toHaveLength(0);
  });

  it("should not be able to define a packet as returned that already is defined as it", async () => {
    const packet = packetMaker({
      delivererId: undefined,
      status: "RETURNED",
    });

    await inMemoryPacketsRepository.create(packet);

    const result = await sut.execute({
      packetId: packet.id.toString(),
      changedById: new UniqueEntityID().toString(),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inMemoryPacketStatusEventsRepository.items).toHaveLength(0);
    expect(inMemoryNotificationsRepository.items).toHaveLength(0);
  });

  it("should not be able to return a packet that is still awaiting withdrawal", async () => {
    const packet = packetMaker({
      delivererId: undefined,
      status: "AWAITING_WITHDRAWAL",
    });

    await inMemoryPacketsRepository.create(packet);

    const result = await sut.execute({
      packetId: packet.id.toString(),
      changedById: new UniqueEntityID().toString(),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(NotAllowedError);
    expect(inMemoryPacketStatusEventsRepository.items).toHaveLength(0);
    expect(inMemoryNotificationsRepository.items).toHaveLength(0);
  });
});
