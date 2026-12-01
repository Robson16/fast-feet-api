import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { DestinationFactory } from "test/factories/destination/destination-factory";
import { notificationMaker } from "test/factories/notification/notification-maker";
import { packetMaker } from "test/factories/packet/packet-maker";
import { UserFactory } from "test/factories/user/user-factory";

import { TransactionManager } from "@/core/repositories/transaction-manager";
import { NotificationsRepository } from "@/domain/notification/application/repositories/notifications-repository";
import { PacketsRepository } from "@/domain/order/application/repositories/packets-repository";
import { Role } from "@/domain/user/enterprise/entities/value-objects/role";
import { AppModule } from "@/infra/app.module";
import { DatabaseModule } from "@/infra/database/database.module";

describe("PrismaNotificationsRepository (Integration)", () => {
  let app: INestApplication;
  let userFactory: UserFactory;
  let destinationFactory: DestinationFactory;
  let packetsRepository: PacketsRepository;
  let notificationsRepository: NotificationsRepository;
  let transactionManager: TransactionManager;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, DatabaseModule],
      providers: [UserFactory, DestinationFactory],
    }).compile();

    app = moduleRef.createNestApplication();
    userFactory = moduleRef.get(UserFactory);
    destinationFactory = moduleRef.get(DestinationFactory);
    packetsRepository = moduleRef.get(PacketsRepository);
    notificationsRepository = moduleRef.get(NotificationsRepository);
    transactionManager = moduleRef.get(TransactionManager);

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  async function makeRecipientAndPacket() {
    const recipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const destination = await destinationFactory.makePrismaDestination({
      recipientId: recipient.id,
    });
    const packet = packetMaker({
      destinationId: destination.id,
      status: "AWAITING_WITHDRAWAL",
    });

    await packetsRepository.create(packet);

    return { recipient, destination, packet };
  }

  test("create and findById", async () => {
    const { recipient, packet } = await makeRecipientAndPacket();

    const notification = notificationMaker({
      recipientId: recipient.id,
      packetId: packet.id,
      idempotencyKey: `packet:${packet.id.toString()}:withdrawn:1`,
      title: "Packet picked up for delivery",
      content: `Your packet ${packet.id.toString()} has been picked up.`,
    });

    await notificationsRepository.create(notification);

    const found = await notificationsRepository.findById(
      notification.id.toString(),
    );

    expect(found).not.toBeNull();
    expect(found?.id.toString()).toBe(notification.id.toString());
    expect(found?.recipientId.toString()).toBe(recipient.id.toString());
    expect(found?.packetId.toString()).toBe(packet.id.toString());
    expect(found?.idempotencyKey).toBe(notification.idempotencyKey);
    expect(found?.readAt).toBeNull();

    const missing = await notificationsRepository.findById(
      "00000000-0000-0000-0000-000000000000",
    );
    expect(missing).toBeNull();
  });

  test("findByIdempotencyKey and unique constraint enforcement", async () => {
    const { recipient, packet } = await makeRecipientAndPacket();
    const key = `packet:${packet.id.toString()}:delivered:unique-key`;

    const first = notificationMaker({
      recipientId: recipient.id,
      packetId: packet.id,
      idempotencyKey: key,
    });

    await notificationsRepository.create(first);

    const found = await notificationsRepository.findByIdempotencyKey(key);
    expect(found?.id.toString()).toBe(first.id.toString());

    const missing =
      await notificationsRepository.findByIdempotencyKey("non-existent-key");
    expect(missing).toBeNull();

    const duplicate = notificationMaker({
      recipientId: recipient.id,
      packetId: packet.id,
      idempotencyKey: key,
    });

    await expect(notificationsRepository.create(duplicate)).rejects.toThrow();
  });

  test("findManyByRecipientId isolates recipients, orders by createdAt desc, and paginates", async () => {
    const { recipient: recipient1, packet: packet1 } =
      await makeRecipientAndPacket();
    const { recipient: recipient2, packet: packet2 } =
      await makeRecipientAndPacket();

    for (let i = 1; i <= 22; i++) {
      await notificationsRepository.create(
        notificationMaker({
          recipientId: recipient1.id,
          packetId: packet1.id,
          createdAt: new Date(2026, 0, i),
        }),
      );
    }

    await notificationsRepository.create(
      notificationMaker({
        recipientId: recipient2.id,
        packetId: packet2.id,
        createdAt: new Date(2026, 1, 1),
      }),
    );

    const page1 = await notificationsRepository.findManyByRecipientId(
      recipient1.id.toString(),
      { page: 1 },
    );
    const page2 = await notificationsRepository.findManyByRecipientId(
      recipient1.id.toString(),
      { page: 2 },
    );
    const page3 = await notificationsRepository.findManyByRecipientId(
      recipient1.id.toString(),
      { page: 3 },
    );

    expect(page1).toHaveLength(20);
    expect(page2).toHaveLength(2);
    expect(page3).toHaveLength(0);
    expect(page1[0].createdAt.getTime()).toBeGreaterThan(
      page1[1].createdAt.getTime(),
    );
    expect(page1.every((item) => item.recipientId.equals(recipient1.id))).toBe(
      true,
    );
  });

  test("save updates readAt", async () => {
    const { recipient, packet } = await makeRecipientAndPacket();

    const notification = notificationMaker({
      recipientId: recipient.id,
      packetId: packet.id,
    });

    await notificationsRepository.create(notification);

    notification.read();
    await notificationsRepository.save(notification);

    const updated = await notificationsRepository.findById(
      notification.id.toString(),
    );

    expect(updated?.readAt).toBeInstanceOf(Date);
  });

  test("rolls back packet update and notification creation together on transaction failure", async () => {
    const { recipient, packet } = await makeRecipientAndPacket();
    const duplicatedKey = `packet:${packet.id.toString()}:rollback-test`;

    await notificationsRepository.create(
      notificationMaker({
        recipientId: recipient.id,
        packetId: packet.id,
        idempotencyKey: duplicatedKey,
      }),
    );

    await expect(
      transactionManager.run(async () => {
        packet.status = "RETURNED";
        await packetsRepository.save(packet);

        await notificationsRepository.create(
          notificationMaker({
            recipientId: recipient.id,
            packetId: packet.id,
            idempotencyKey: duplicatedKey,
          }),
        );
      }),
    ).rejects.toThrow();

    const persistedPacket = await packetsRepository.findById(
      packet.id.toString(),
    );
    expect(persistedPacket?.status).toBe("AWAITING_WITHDRAWAL");
  });
});
