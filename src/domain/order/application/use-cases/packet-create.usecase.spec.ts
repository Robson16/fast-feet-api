import { destinationMaker } from "test/factories/destination/destination-maker";
import { InMemoryDestinationsRepository } from "test/repositories/in-memory-destinations-repository";
import { InMemoryPacketStatusEventsRepository } from "test/repositories/in-memory-packet-status-events-repository";
import { InMemoryPacketsRepository } from "test/repositories/in-memory-packets-repository";
import { InMemoryTransactionManager } from "test/repositories/in-memory-transaction-manager";
import { InMemoryUsersRepository } from "test/repositories/in-memory-users-repository";

import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import { ResourceNotFoundError } from "@/core/errors/resource-not-found-error";

import { PacketCreateUseCase } from "./packet-create.usecase";

let inMemoryUsersRepository: InMemoryUsersRepository;
let inMemoryDestinationsRepository: InMemoryDestinationsRepository;
let inMemoryPacketsRepository: InMemoryPacketsRepository;
let inMemoryPacketStatusEventsRepository: InMemoryPacketStatusEventsRepository;
let inMemoryTransactionManager: InMemoryTransactionManager;
let sut: PacketCreateUseCase; // Subject Under Test

describe("Create Packet", () => {
  beforeEach(() => {
    inMemoryUsersRepository = new InMemoryUsersRepository();
    inMemoryDestinationsRepository = new InMemoryDestinationsRepository();
    inMemoryPacketsRepository = new InMemoryPacketsRepository(
      inMemoryUsersRepository,
      inMemoryDestinationsRepository,
    );
    inMemoryPacketStatusEventsRepository =
      new InMemoryPacketStatusEventsRepository();
    inMemoryTransactionManager = new InMemoryTransactionManager();
    sut = new PacketCreateUseCase(
      inMemoryDestinationsRepository,
      inMemoryPacketsRepository,
      inMemoryPacketStatusEventsRepository,
      inMemoryTransactionManager,
    );
  });

  it("should be able to create a packet and record the initial status event", async () => {
    const adminId = new UniqueEntityID();
    const destination = destinationMaker();

    await inMemoryDestinationsRepository.create(destination);

    const result = await sut.execute({
      destinationId: destination.id.toString(),
      changedById: adminId.toString(),
    });

    expect(result.isRight()).toBe(true);

    const createdPacket = inMemoryPacketsRepository.items[0];
    expect(createdPacket).toMatchObject({
      status: "AWAITING_WITHDRAWAL",
    });

    expect(inMemoryPacketStatusEventsRepository.items).toHaveLength(1);

    const createdEvent = inMemoryPacketStatusEventsRepository.items[0];
    expect(createdEvent.packetId.toString()).toBe(createdPacket.id.toString());
    expect(createdEvent.changedById?.toString()).toBe(adminId.toString());
    expect(createdEvent).toMatchObject({
      fromStatus: null,
      toStatus: "AWAITING_WITHDRAWAL",
      delivererId: null,
      reason: null,
      createdAt: createdPacket.createdAt,
    });
  });

  it("should not be able to create a packet with an invalid destination", async () => {
    const result = await sut.execute({
      destinationId: "invalid-destination-id",
      changedById: new UniqueEntityID().toString(),
    });

    expect(result.isLeft()).toBe(true);
    expect(result.value).toBeInstanceOf(ResourceNotFoundError);
    expect(inMemoryPacketsRepository.items).toHaveLength(0);
    expect(inMemoryPacketStatusEventsRepository.items).toHaveLength(0);
  });
});
