import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { DestinationFactory } from "test/factories/destination/destination-factory";
import { PacketFactory } from "test/factories/packet/packet-factory";
import { PacketStatusEventFactory } from "test/factories/packet-status-event/packet-status-event-factory";
import { packetStatusEventMaker } from "test/factories/packet-status-event/packet-status-event-maker";
import { UserFactory } from "test/factories/user/user-factory";

import { UniqueEntityID } from "@/core/entities/unique-entity-id";
import { TransactionManager } from "@/core/repositories/transaction-manager";
import { PacketStatusEventsRepository } from "@/domain/order/application/repositories/packet-status-events-repository";
import { Role } from "@/domain/user/enterprise/entities/value-objects/role";
import { AppModule } from "@/infra/app.module";
import { DatabaseModule } from "@/infra/database/database.module";
import { PrismaService } from "@/infra/database/prisma/prisma.service";

describe("Prisma Packet Status Events Repository (E2E)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let sut: PacketStatusEventsRepository;
  let transactionManager: TransactionManager;
  let userFactory: UserFactory;
  let destinationFactory: DestinationFactory;
  let packetFactory: PacketFactory;
  let packetStatusEventFactory: PacketStatusEventFactory;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, DatabaseModule],
      providers: [
        UserFactory,
        DestinationFactory,
        PacketFactory,
        PacketStatusEventFactory,
      ],
    }).compile();

    app = moduleRef.createNestApplication();

    prisma = moduleRef.get(PrismaService);
    sut = moduleRef.get(PacketStatusEventsRepository);
    transactionManager = moduleRef.get(TransactionManager);
    userFactory = moduleRef.get(UserFactory);
    destinationFactory = moduleRef.get(DestinationFactory);
    packetFactory = moduleRef.get(PacketFactory);
    packetStatusEventFactory = moduleRef.get(PacketStatusEventFactory);

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("should create a packet status event with all fields", async () => {
    const admin = await userFactory.makePrismaUser({
      role: Role.create("ADMIN"),
    });
    const deliverer = await userFactory.makePrismaUser({
      role: Role.create("DELIVERER"),
    });
    const recipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const destination = await destinationFactory.makePrismaDestination({
      recipientId: recipient.id,
    });
    const packet = await packetFactory.makePrismaPacket({
      destinationId: destination.id,
      delivererId: deliverer.id,
      status: "RETURNED",
    });

    const createdAt = new Date("2026-12-30T12:00:00.000Z");
    const event = packetStatusEventMaker({
      packetId: packet.id,
      fromStatus: "WITHDRAWN",
      toStatus: "RETURNED",
      changedById: admin.id,
      delivererId: deliverer.id,
      reason: "Recipient absent",
      createdAt,
    });

    await sut.create(event);

    const eventOnDatabase = await prisma.packetStatusEvent.findUnique({
      where: { id: event.id.toString() },
    });

    expect(eventOnDatabase).toEqual({
      id: event.id.toString(),
      packetId: packet.id.toString(),
      fromStatus: "WITHDRAWN",
      toStatus: "RETURNED",
      changedById: admin.id.toString(),
      delivererId: deliverer.id.toString(),
      reason: "Recipient absent",
      createdAt,
    });
  });

  it("should create a packet status event with nullable fields as null", async () => {
    const recipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const destination = await destinationFactory.makePrismaDestination({
      recipientId: recipient.id,
    });
    const packet = await packetFactory.makePrismaPacket({
      destinationId: destination.id,
      status: "AWAITING_WITHDRAWAL",
    });

    const event = packetStatusEventMaker({
      packetId: packet.id,
      fromStatus: null,
      toStatus: "AWAITING_WITHDRAWAL",
      changedById: null,
      delivererId: null,
      reason: null,
    });

    await sut.create(event);

    const eventOnDatabase = await prisma.packetStatusEvent.findUnique({
      where: { id: event.id.toString() },
    });

    expect(eventOnDatabase).toMatchObject({
      id: event.id.toString(),
      packetId: packet.id.toString(),
      fromStatus: null,
      toStatus: "AWAITING_WITHDRAWAL",
      changedById: null,
      delivererId: null,
      reason: null,
    });
  });

  it("should return only events for the requested packet ordered by createdAt desc and id desc", async () => {
    const recipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const destination = await destinationFactory.makePrismaDestination({
      recipientId: recipient.id,
    });
    const packet = await packetFactory.makePrismaPacket({
      destinationId: destination.id,
    });
    const otherPacket = await packetFactory.makePrismaPacket({
      destinationId: destination.id,
    });

    const olderDate = new Date("2026-12-29T10:00:00.000Z");
    const sameDate = new Date("2026-12-30T10:00:00.000Z");

    const oldestEvent =
      await packetStatusEventFactory.makePrismaPacketStatusEvent({
        packetId: packet.id,
        fromStatus: null,
        toStatus: "AWAITING_WITHDRAWAL",
        createdAt: olderDate,
      });
    const tiedLowIdEvent =
      await packetStatusEventFactory.makePrismaPacketStatusEvent(
        {
          packetId: packet.id,
          fromStatus: "AWAITING_WITHDRAWAL",
          toStatus: "WITHDRAWN",
          createdAt: sameDate,
        },
        new UniqueEntityID("00000000-0000-0000-0000-000000000001"),
      );
    const tiedHighIdEvent =
      await packetStatusEventFactory.makePrismaPacketStatusEvent(
        {
          packetId: packet.id,
          fromStatus: "WITHDRAWN",
          toStatus: "RETURNED",
          createdAt: sameDate,
        },
        new UniqueEntityID("00000000-0000-0000-0000-000000000002"),
      );
    await packetStatusEventFactory.makePrismaPacketStatusEvent({
      packetId: otherPacket.id,
      toStatus: "AWAITING_WITHDRAWAL",
      createdAt: sameDate,
    });

    const events = await sut.findManyByPacketId(packet.id.toString());

    expect(events.map((item) => item.id.toString())).toEqual([
      tiedHighIdEvent.id.toString(),
      tiedLowIdEvent.id.toString(),
      oldestEvent.id.toString(),
    ]);
  });

  it("should return an empty array when the packet has no events", async () => {
    const recipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const destination = await destinationFactory.makePrismaDestination({
      recipientId: recipient.id,
    });
    const packet = await packetFactory.makePrismaPacket({
      destinationId: destination.id,
    });

    const events = await sut.findManyByPacketId(packet.id.toString());

    expect(events).toEqual([]);
  });

  it("should roll back created event when transactionManager.run fails", async () => {
    const recipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const destination = await destinationFactory.makePrismaDestination({
      recipientId: recipient.id,
    });
    const packet = await packetFactory.makePrismaPacket({
      destinationId: destination.id,
    });

    const event = packetStatusEventMaker({
      packetId: packet.id,
      fromStatus: null,
      toStatus: "AWAITING_WITHDRAWAL",
    });

    await expect(
      transactionManager.run(async () => {
        await sut.create(event);
        throw new Error("Simulated failure");
      }),
    ).rejects.toThrow("Simulated failure");

    const eventsCount = await prisma.packetStatusEvent.count({
      where: { packetId: packet.id.toString() },
    });

    expect(eventsCount).toBe(0);
  });
});
