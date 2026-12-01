import { INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { DestinationFactory } from "test/factories/destination/destination-factory";
import { NotificationFactory } from "test/factories/notification/notification-factory";
import { PacketFactory } from "test/factories/packet/packet-factory";
import { UserFactory } from "test/factories/user/user-factory";

import { Role } from "@/domain/user/enterprise/entities/value-objects/role";
import { AppModule } from "@/infra/app.module";
import { DatabaseModule } from "@/infra/database/database.module";

describe("Notification List Controller (E2E)", () => {
  let app: INestApplication;
  let userFactory: UserFactory;
  let destinationFactory: DestinationFactory;
  let packetFactory: PacketFactory;
  let notificationFactory: NotificationFactory;
  let jwt: JwtService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, DatabaseModule],
      providers: [
        UserFactory,
        DestinationFactory,
        PacketFactory,
        NotificationFactory,
      ],
    }).compile();

    app = moduleRef.createNestApplication();

    userFactory = moduleRef.get(UserFactory);
    destinationFactory = moduleRef.get(DestinationFactory);
    packetFactory = moduleRef.get(PacketFactory);
    notificationFactory = moduleRef.get(NotificationFactory);
    jwt = moduleRef.get(JwtService);

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("[GET] /notifications - should list only the authenticated recipient notifications ordered by most recent", async () => {
    const recipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const otherRecipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const accessToken = jwt.sign({
      sub: recipient.id.toString(),
      role: recipient.role.value,
    });

    const destination = await destinationFactory.makePrismaDestination({
      recipientId: recipient.id,
    });
    const otherDestination = await destinationFactory.makePrismaDestination({
      recipientId: otherRecipient.id,
    });

    const packet = await packetFactory.makePrismaPacket({
      destinationId: destination.id,
    });
    const otherPacket = await packetFactory.makePrismaPacket({
      destinationId: otherDestination.id,
    });

    await notificationFactory.makePrismaNotification({
      recipientId: recipient.id,
      packetId: packet.id,
      title: "Older notification",
      createdAt: new Date("2026-11-01T10:00:00Z"),
    });
    await notificationFactory.makePrismaNotification({
      recipientId: recipient.id,
      packetId: packet.id,
      title: "Newer notification",
      createdAt: new Date("2026-11-02T10:00:00Z"),
    });
    await notificationFactory.makePrismaNotification({
      recipientId: otherRecipient.id,
      packetId: otherPacket.id,
      title: "Other recipient notification",
    });

    const response = await request(app.getHttpServer())
      .get("/notifications")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.notifications).toHaveLength(2);
    expect(response.body.notifications[0]).toMatchObject({
      recipientId: recipient.id.toString(),
      packetId: packet.id.toString(),
      title: "Newer notification",
      readAt: null,
    });
    expect(response.body.notifications[0]).not.toHaveProperty("idempotencyKey");
    expect(response.body.notifications[1]).toMatchObject({
      title: "Older notification",
    });
  });

  it("[GET] /notifications?unreadOnly=true - should return only unread notifications", async () => {
    const recipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const accessToken = jwt.sign({
      sub: recipient.id.toString(),
      role: recipient.role.value,
    });

    const destination = await destinationFactory.makePrismaDestination({
      recipientId: recipient.id,
    });
    const packet = await packetFactory.makePrismaPacket({
      destinationId: destination.id,
    });

    await notificationFactory.makePrismaNotification({
      recipientId: recipient.id,
      packetId: packet.id,
      title: "Unread notification",
      readAt: null,
    });
    await notificationFactory.makePrismaNotification({
      recipientId: recipient.id,
      packetId: packet.id,
      title: "Read notification",
      readAt: new Date("2026-11-02T12:00:00Z"),
    });

    const response = await request(app.getHttpServer())
      .get("/notifications?unreadOnly=true")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.notifications).toHaveLength(1);
    expect(response.body.notifications[0]).toMatchObject({
      title: "Unread notification",
      readAt: null,
    });
  });

  it("[GET] /notifications?page=2 - should paginate notifications", async () => {
    const recipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const accessToken = jwt.sign({
      sub: recipient.id.toString(),
      role: recipient.role.value,
    });

    const destination = await destinationFactory.makePrismaDestination({
      recipientId: recipient.id,
    });
    const packet = await packetFactory.makePrismaPacket({
      destinationId: destination.id,
    });

    for (let i = 1; i <= 22; i++) {
      await notificationFactory.makePrismaNotification({
        recipientId: recipient.id,
        packetId: packet.id,
        createdAt: new Date(2026, 10, i),
      });
    }

    const response = await request(app.getHttpServer())
      .get("/notifications?page=2")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.notifications).toHaveLength(2);
  });

  it("[GET] /notifications - should return 400 when query params are invalid", async () => {
    const recipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const accessToken = jwt.sign({
      sub: recipient.id.toString(),
      role: recipient.role.value,
    });

    const invalidPageResponse = await request(app.getHttpServer())
      .get("/notifications?page=0")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(invalidPageResponse.statusCode).toBe(400);

    const invalidUnreadOnlyResponse = await request(app.getHttpServer())
      .get("/notifications?unreadOnly=invalid")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(invalidUnreadOnlyResponse.statusCode).toBe(400);
  });

  it("[GET] /notifications - should return 401 when unauthenticated", async () => {
    const response = await request(app.getHttpServer()).get("/notifications");

    expect(response.statusCode).toBe(401);
  });

  it("[GET] /notifications - should return 403 when authenticated as ADMIN or DELIVERER", async () => {
    const admin = await userFactory.makePrismaUser({
      role: Role.create("ADMIN"),
    });
    const deliverer = await userFactory.makePrismaUser({
      role: Role.create("DELIVERER"),
    });

    const adminToken = jwt.sign({
      sub: admin.id.toString(),
      role: admin.role.value,
    });
    const delivererToken = jwt.sign({
      sub: deliverer.id.toString(),
      role: deliverer.role.value,
    });

    const adminResponse = await request(app.getHttpServer())
      .get("/notifications")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(adminResponse.statusCode).toBe(403);

    const delivererResponse = await request(app.getHttpServer())
      .get("/notifications")
      .set("Authorization", `Bearer ${delivererToken}`);

    expect(delivererResponse.statusCode).toBe(403);
  });
});
