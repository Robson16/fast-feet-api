import { randomUUID } from "node:crypto";

import { INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { DestinationFactory } from "test/factories/destination/destination-factory";
import { PacketFactory } from "test/factories/packet/packet-factory";
import { UserFactory } from "test/factories/user/user-factory";
import { vi } from "vitest";

import { NotificationCreateUseCase } from "@/domain/notification/application/use-cases/notification-create.usecase";
import { Role } from "@/domain/user/enterprise/entities/value-objects/role";
import { AppModule } from "@/infra/app.module";
import { DatabaseModule } from "@/infra/database/database.module";
import { PrismaService } from "@/infra/database/prisma/prisma.service";

describe("Packet Edit Controller (E2E)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let userFactory: UserFactory;
  let destinationFactory: DestinationFactory;
  let packetFactory: PacketFactory;
  let jwt: JwtService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, DatabaseModule],
      providers: [UserFactory, DestinationFactory, PacketFactory],
    }).compile();

    app = moduleRef.createNestApplication();

    prisma = moduleRef.get(PrismaService);
    userFactory = moduleRef.get(UserFactory);
    destinationFactory = moduleRef.get(DestinationFactory);
    packetFactory = moduleRef.get(PacketFactory);
    jwt = moduleRef.get(JwtService);

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("[PUT] /packets/:id - should update destinationId as ADMIN without creating a notification", async () => {
    const admin = await userFactory.makePrismaUser({
      role: Role.create("ADMIN"),
    });
    const accessToken = jwt.sign({
      sub: admin.id.toString(),
      role: admin.role.value,
    });

    const recipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const currentDestination = await destinationFactory.makePrismaDestination({
      recipientId: recipient.id,
    });
    const nextDestination = await destinationFactory.makePrismaDestination({
      recipientId: recipient.id,
    });
    const packet = await packetFactory.makePrismaPacket({
      destinationId: currentDestination.id,
      status: "AWAITING_WITHDRAWAL",
    });

    const response = await request(app.getHttpServer())
      .put(`/packets/${packet.id.toString()}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ destinationId: nextDestination.id.toString() });

    expect(response.statusCode).toBe(200);
    expect(response.body.packet).toMatchObject({
      id: packet.id.toString(),
      destinationId: nextDestination.id.toString(),
      delivererId: null,
      status: "AWAITING_WITHDRAWAL",
    });

    const packetOnDatabase = await prisma.packet.findUnique({
      where: { id: packet.id.toString() },
    });
    expect(packetOnDatabase?.destinationId).toBe(nextDestination.id.toString());

    const notificationsCount = await prisma.notification.count({
      where: { packetId: packet.id.toString() },
    });
    expect(notificationsCount).toBe(0);
  });

  it("[PUT] /packets/:id - should assign a deliverer, transition to WITHDRAWN, set withdrawnAt, and create notification", async () => {
    const admin = await userFactory.makePrismaUser({
      role: Role.create("ADMIN"),
    });
    const accessToken = jwt.sign({
      sub: admin.id.toString(),
      role: admin.role.value,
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
      status: "AWAITING_WITHDRAWAL",
    });

    const response = await request(app.getHttpServer())
      .put(`/packets/${packet.id.toString()}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .set("Idempotency-Key", "e2e-edit-assign-1")
      .send({ delivererId: deliverer.id.toString() });

    expect(response.statusCode).toBe(200);
    expect(response.body.packet).toMatchObject({
      id: packet.id.toString(),
      destinationId: destination.id.toString(),
      delivererId: deliverer.id.toString(),
      status: "WITHDRAWN",
      withdrawnAt: expect.any(String),
    });

    const packetOnDatabase = await prisma.packet.findUnique({
      where: { id: packet.id.toString() },
    });
    expect(packetOnDatabase).toMatchObject({
      delivererId: deliverer.id.toString(),
      status: "WITHDRAWN",
    });
    expect(packetOnDatabase?.withdrawnAt).toBeInstanceOf(Date);

    const notifications = await prisma.notification.findMany({
      where: { packetId: packet.id.toString() },
    });
    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toMatchObject({
      recipientId: recipient.id.toString(),
      packetId: packet.id.toString(),
      idempotencyKey: "e2e-edit-assign-1",
      readAt: null,
    });
  });

  it("[PUT] /packets/:id - should unassign deliverer on a WITHDRAWN packet, clear withdrawnAt, and create notification", async () => {
    const admin = await userFactory.makePrismaUser({
      role: Role.create("ADMIN"),
    });
    const accessToken = jwt.sign({
      sub: admin.id.toString(),
      role: admin.role.value,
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
      status: "WITHDRAWN",
      withdrawnAt: new Date("2026-01-01T10:00:00.000Z"),
    });

    const response = await request(app.getHttpServer())
      .put(`/packets/${packet.id.toString()}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .set("Idempotency-Key", "e2e-edit-unassign-1")
      .send({ delivererId: null });

    expect(response.statusCode).toBe(200);
    expect(response.body.packet).toMatchObject({
      id: packet.id.toString(),
      delivererId: null,
      status: "AWAITING_WITHDRAWAL",
      withdrawnAt: null,
    });

    const notifications = await prisma.notification.findMany({
      where: { packetId: packet.id.toString() },
    });
    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toMatchObject({
      recipientId: recipient.id.toString(),
      idempotencyKey: "e2e-edit-unassign-1",
      title: "Packet awaiting pickup",
    });
  });

  it("[PUT] /packets/:id - should rollback packet update when notification creation fails", async () => {
    const admin = await userFactory.makePrismaUser({
      role: Role.create("ADMIN"),
    });
    const accessToken = jwt.sign({
      sub: admin.id.toString(),
      role: admin.role.value,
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
      status: "AWAITING_WITHDRAWAL",
    });

    const notificationCreateUseCase = app.get(NotificationCreateUseCase);
    const spy = vi
      .spyOn(notificationCreateUseCase, "execute")
      .mockRejectedValueOnce(new Error("Notification failure"));

    try {
      const response = await request(app.getHttpServer())
        .put(`/packets/${packet.id.toString()}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ delivererId: deliverer.id.toString() });

      expect(response.statusCode).toBe(500);
    } finally {
      spy.mockRestore();
    }

    const packetOnDatabase = await prisma.packet.findUnique({
      where: { id: packet.id.toString() },
    });
    expect(packetOnDatabase).toMatchObject({
      status: "AWAITING_WITHDRAWAL",
      delivererId: null,
      withdrawnAt: null,
    });

    const notificationsCount = await prisma.notification.count({
      where: { packetId: packet.id.toString() },
    });
    expect(notificationsCount).toBe(0);
  });

  it("[PUT] /packets/:id - should return 400 for invalid UUID, empty body, or non-DELIVERER user", async () => {
    const admin = await userFactory.makePrismaUser({
      role: Role.create("ADMIN"),
    });
    const accessToken = jwt.sign({
      sub: admin.id.toString(),
      role: admin.role.value,
    });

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

    const invalidIdResponse = await request(app.getHttpServer())
      .put("/packets/invalid-uuid")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ delivererId: null });
    expect(invalidIdResponse.statusCode).toBe(400);

    const emptyBodyResponse = await request(app.getHttpServer())
      .put(`/packets/${packet.id.toString()}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({});
    expect(emptyBodyResponse.statusCode).toBe(400);

    const wrongRoleResponse = await request(app.getHttpServer())
      .put(`/packets/${packet.id.toString()}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ delivererId: recipient.id.toString() });
    expect(wrongRoleResponse.statusCode).toBe(400);
  });

  it("[PUT] /packets/:id - should return 401 when unauthenticated", async () => {
    const response = await request(app.getHttpServer())
      .put(`/packets/${randomUUID()}`)
      .send({ delivererId: null });

    expect(response.statusCode).toBe(401);
  });

  it("[PUT] /packets/:id - should return 403 for DELIVERER and RECIPIENT", async () => {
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
      status: "AWAITING_WITHDRAWAL",
    });

    const delivererToken = jwt.sign({
      sub: deliverer.id.toString(),
      role: deliverer.role.value,
    });
    const recipientToken = jwt.sign({
      sub: recipient.id.toString(),
      role: recipient.role.value,
    });

    const delivererResponse = await request(app.getHttpServer())
      .put(`/packets/${packet.id.toString()}`)
      .set("Authorization", `Bearer ${delivererToken}`)
      .send({ delivererId: deliverer.id.toString() });
    expect(delivererResponse.statusCode).toBe(403);

    const recipientResponse = await request(app.getHttpServer())
      .put(`/packets/${packet.id.toString()}`)
      .set("Authorization", `Bearer ${recipientToken}`)
      .send({ delivererId: null });
    expect(recipientResponse.statusCode).toBe(403);
  });

  it("[PUT] /packets/:id - should return 404 when packet, destination, or deliverer does not exist", async () => {
    const admin = await userFactory.makePrismaUser({
      role: Role.create("ADMIN"),
    });
    const accessToken = jwt.sign({
      sub: admin.id.toString(),
      role: admin.role.value,
    });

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

    const missingPacket = await request(app.getHttpServer())
      .put(`/packets/${randomUUID()}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ delivererId: null });
    expect(missingPacket.statusCode).toBe(404);

    const missingDestination = await request(app.getHttpServer())
      .put(`/packets/${packet.id.toString()}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ destinationId: randomUUID() });
    expect(missingDestination.statusCode).toBe(404);

    const missingDeliverer = await request(app.getHttpServer())
      .put(`/packets/${packet.id.toString()}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ delivererId: randomUUID() });
    expect(missingDeliverer.statusCode).toBe(404);
  });

  it("[PUT] /packets/:id - should return 409 when packet is DELIVERED or RETURNED", async () => {
    const admin = await userFactory.makePrismaUser({
      role: Role.create("ADMIN"),
    });
    const accessToken = jwt.sign({
      sub: admin.id.toString(),
      role: admin.role.value,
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

    const deliveredPacket = await packetFactory.makePrismaPacket({
      destinationId: destination.id,
      delivererId: deliverer.id,
      status: "DELIVERED",
    });
    const returnedPacket = await packetFactory.makePrismaPacket({
      destinationId: destination.id,
      status: "RETURNED",
    });

    const deliveredResponse = await request(app.getHttpServer())
      .put(`/packets/${deliveredPacket.id.toString()}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ delivererId: null });
    expect(deliveredResponse.statusCode).toBe(409);

    const returnedResponse = await request(app.getHttpServer())
      .put(`/packets/${returnedPacket.id.toString()}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ destinationId: destination.id.toString() });
    expect(returnedResponse.statusCode).toBe(409);
  });
});
