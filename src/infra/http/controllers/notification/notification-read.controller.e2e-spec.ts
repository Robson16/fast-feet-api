import { randomUUID } from "node:crypto";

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
import { PrismaService } from "@/infra/database/prisma/prisma.service";

describe("Notification Read Controller (E2E)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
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

    prisma = moduleRef.get(PrismaService);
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

  it("[PATCH] /notifications/:id/read - should mark notification as read and return 204", async () => {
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
    const notification = await notificationFactory.makePrismaNotification({
      recipientId: recipient.id,
      packetId: packet.id,
    });

    const response = await request(app.getHttpServer())
      .patch(`/notifications/${notification.id.toString()}/read`)
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(204);

    const notificationOnDatabase = await prisma.notification.findUnique({
      where: { id: notification.id.toString() },
    });

    expect(notificationOnDatabase?.readAt).toBeInstanceOf(Date);
  });

  it("[PATCH] /notifications/:id/read - should be idempotent and preserve original readAt", async () => {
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

    const originalReadAt = new Date("2026-11-10T10:00:00Z");
    const notification = await notificationFactory.makePrismaNotification({
      recipientId: recipient.id,
      packetId: packet.id,
      readAt: originalReadAt,
    });

    const response = await request(app.getHttpServer())
      .patch(`/notifications/${notification.id.toString()}/read`)
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(204);

    const notificationOnDatabase = await prisma.notification.findUnique({
      where: { id: notification.id.toString() },
    });

    expect(notificationOnDatabase?.readAt).toEqual(originalReadAt);
  });

  it("[PATCH] /notifications/:id/read - should return 400 when id is not a valid UUID", async () => {
    const recipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const accessToken = jwt.sign({
      sub: recipient.id.toString(),
      role: recipient.role.value,
    });

    const response = await request(app.getHttpServer())
      .patch("/notifications/invalid-uuid/read")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(400);
  });

  it("[PATCH] /notifications/:id/read - should return 401 when unauthenticated", async () => {
    const response = await request(app.getHttpServer()).patch(
      `/notifications/${randomUUID()}/read`,
    );

    expect(response.statusCode).toBe(401);
  });

  it("[PATCH] /notifications/:id/read - should return 403 when authenticated as ADMIN or DELIVERER", async () => {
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
      .patch(`/notifications/${randomUUID()}/read`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(adminResponse.statusCode).toBe(403);

    const delivererResponse = await request(app.getHttpServer())
      .patch(`/notifications/${randomUUID()}/read`)
      .set("Authorization", `Bearer ${delivererToken}`);

    expect(delivererResponse.statusCode).toBe(403);
  });

  it("[PATCH] /notifications/:id/read - should return the same 404 for another recipient and an unknown notification", async () => {
    const ownerRecipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const otherRecipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const otherToken = jwt.sign({
      sub: otherRecipient.id.toString(),
      role: otherRecipient.role.value,
    });

    const destination = await destinationFactory.makePrismaDestination({
      recipientId: ownerRecipient.id,
    });
    const packet = await packetFactory.makePrismaPacket({
      destinationId: destination.id,
    });
    const notification = await notificationFactory.makePrismaNotification({
      recipientId: ownerRecipient.id,
      packetId: packet.id,
    });

    const response = await request(app.getHttpServer())
      .patch(`/notifications/${notification.id.toString()}/read`)
      .set("Authorization", `Bearer ${otherToken}`);

    const notFoundResponse = await request(app.getHttpServer())
      .patch(`/notifications/${randomUUID()}/read`)
      .set("Authorization", `Bearer ${otherToken}`);

    expect(response.statusCode).toBe(404);
    expect(response.body).toEqual(notFoundResponse.body);

    const notificationOnDatabase = await prisma.notification.findUnique({
      where: { id: notification.id.toString() },
    });

    expect(notificationOnDatabase?.readAt).toBeNull();
  });

  it("[PATCH] /notifications/:id/read - should return 404 when notification does not exist", async () => {
    const recipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const accessToken = jwt.sign({
      sub: recipient.id.toString(),
      role: recipient.role.value,
    });

    const response = await request(app.getHttpServer())
      .patch(`/notifications/${randomUUID()}/read`)
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(404);
  });
});
