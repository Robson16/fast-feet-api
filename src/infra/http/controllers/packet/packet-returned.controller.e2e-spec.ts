import { randomUUID } from "node:crypto";

import { INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { DestinationFactory } from "test/factories/destination/destination-factory";
import { PacketFactory } from "test/factories/packet/packet-factory";
import { UserFactory } from "test/factories/user/user-factory";

import { Role } from "@/domain/user/enterprise/entities/value-objects/role";
import { AppModule } from "@/infra/app.module";
import { DatabaseModule } from "@/infra/database/database.module";
import { PrismaService } from "@/infra/database/prisma/prisma.service";

describe("Packet Returned Controller (E2E)", () => {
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

  it("[POST] /packets/:id/returned - should be able to mark a withdrawn packet as returned as an ADMIN, clear delivererId, and create a notification", async () => {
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
    });

    const response = await request(app.getHttpServer())
      .post(`/packets/${packet.id.toString()}/returned`)
      .set("Authorization", `Bearer ${accessToken}`)
      .set("Idempotency-Key", "e2e-returned-1");

    expect(response.statusCode).toBe(200);

    const notifications = await prisma.notification.findMany({
      where: { packetId: packet.id.toString() },
    });

    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toMatchObject({
      recipientId: recipient.id.toString(),
      packetId: packet.id.toString(),
      idempotencyKey: "e2e-returned-1",
      title: "Packet returned",
      readAt: null,
    });

    expect(response.body.packet).toMatchObject({
      id: packet.id.toString(),
      destinationId: destination.id.toString(),
      delivererId: null,
      status: "RETURNED",
      returnedAt: expect.any(String),
      returnReason: null,
    });

    const packetOnDatabase = await prisma.packet.findUnique({
      where: { id: packet.id.toString() },
    });

    expect(packetOnDatabase).toMatchObject({
      id: packet.id.toString(),
      delivererId: null,
      status: "RETURNED",
      returnedAt: expect.any(Date),
      returnReason: null,
    });

    expect(response.body.packet.returnedAt).toBe(
      packetOnDatabase?.returnedAt?.toISOString(),
    );

    const statusEvents = await prisma.packetStatusEvent.findMany({
      where: { packetId: packet.id.toString() },
    });

    expect(statusEvents).toHaveLength(1);
    expect(statusEvents[0]).toMatchObject({
      packetId: packet.id.toString(),
      fromStatus: "WITHDRAWN",
      toStatus: "RETURNED",
      changedById: admin.id.toString(),
      delivererId: deliverer.id.toString(),
      reason: null,
      createdAt: packetOnDatabase?.returnedAt,
    });
  });

  it("[POST] /packets/:id/returned - should persist optional returnReason on packet and status event", async () => {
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
    });

    const response = await request(app.getHttpServer())
      .post(`/packets/${packet.id.toString()}/returned`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ returnReason: "  Recipient absent  " });

    expect(response.statusCode).toBe(200);
    expect(response.body.packet).toMatchObject({
      id: packet.id.toString(),
      destinationId: destination.id.toString(),
      delivererId: null,
      status: "RETURNED",
      returnedAt: expect.any(String),
      returnReason: "Recipient absent",
    });

    const packetOnDatabase = await prisma.packet.findUnique({
      where: { id: packet.id.toString() },
    });

    expect(packetOnDatabase).toMatchObject({
      id: packet.id.toString(),
      delivererId: null,
      status: "RETURNED",
      returnedAt: expect.any(Date),
      returnReason: "Recipient absent",
    });

    expect(response.body.packet.returnedAt).toBe(
      packetOnDatabase?.returnedAt?.toISOString(),
    );

    const statusEvents = await prisma.packetStatusEvent.findMany({
      where: { packetId: packet.id.toString() },
    });

    expect(statusEvents).toHaveLength(1);
    expect(statusEvents[0]).toMatchObject({
      packetId: packet.id.toString(),
      fromStatus: "WITHDRAWN",
      toStatus: "RETURNED",
      changedById: admin.id.toString(),
      delivererId: deliverer.id.toString(),
      reason: "Recipient absent",
      createdAt: packetOnDatabase?.returnedAt,
    });
  });

  it("[POST] /packets/:id/returned - should return 400 when returnReason is blank", async () => {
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
    });

    const response = await request(app.getHttpServer())
      .post(`/packets/${packet.id.toString()}/returned`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ returnReason: "   " });

    expect(response.statusCode).toBe(400);

    const notificationsCount = await prisma.notification.count({
      where: { packetId: packet.id.toString() },
    });
    expect(notificationsCount).toBe(0);

    const statusEventsCount = await prisma.packetStatusEvent.count({
      where: { packetId: packet.id.toString() },
    });
    expect(statusEventsCount).toBe(0);
  });

  it("[POST] /packets/:id/returned - should return 400 when id is not a valid UUID", async () => {
    const admin = await userFactory.makePrismaUser({
      role: Role.create("ADMIN"),
    });
    const accessToken = jwt.sign({
      sub: admin.id.toString(),
      role: admin.role.value,
    });

    const response = await request(app.getHttpServer())
      .post("/packets/invalid-uuid/returned")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(400);
  });

  it("[POST] /packets/:id/returned - should return 401 when unauthenticated", async () => {
    const response = await request(app.getHttpServer()).post(
      `/packets/${randomUUID()}/returned`,
    );

    expect(response.statusCode).toBe(401);
  });

  it("[POST] /packets/:id/returned - should return 403 when authenticated as a DELIVERER", async () => {
    const deliverer = await userFactory.makePrismaUser({
      role: Role.create("DELIVERER"),
    });
    const accessToken = jwt.sign({
      sub: deliverer.id.toString(),
      role: deliverer.role.value,
    });

    const response = await request(app.getHttpServer())
      .post(`/packets/${randomUUID()}/returned`)
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(403);
  });

  it("[POST] /packets/:id/returned - should return 403 when authenticated as a RECIPIENT", async () => {
    const recipient = await userFactory.makePrismaUser({
      role: Role.create("RECIPIENT"),
    });
    const accessToken = jwt.sign({
      sub: recipient.id.toString(),
      role: recipient.role.value,
    });

    const response = await request(app.getHttpServer())
      .post(`/packets/${randomUUID()}/returned`)
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(403);
  });

  it("[POST] /packets/:id/returned - should return 404 when packet does not exist", async () => {
    const admin = await userFactory.makePrismaUser({
      role: Role.create("ADMIN"),
    });
    const accessToken = jwt.sign({
      sub: admin.id.toString(),
      role: admin.role.value,
    });

    const packetId = randomUUID();

    const response = await request(app.getHttpServer())
      .post(`/packets/${packetId}/returned`)
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(404);

    const statusEventsCount = await prisma.packetStatusEvent.count({
      where: { packetId },
    });
    expect(statusEventsCount).toBe(0);
  });

  it("[POST] /packets/:id/returned - should return 409 when packet is already returned", async () => {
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
      status: "RETURNED",
    });

    const response = await request(app.getHttpServer())
      .post(`/packets/${packet.id.toString()}/returned`)
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(409);

    const notificationsCount = await prisma.notification.count({
      where: { packetId: packet.id.toString() },
    });
    expect(notificationsCount).toBe(0);

    const statusEventsCount = await prisma.packetStatusEvent.count({
      where: { packetId: packet.id.toString() },
    });
    expect(statusEventsCount).toBe(0);
  });

  it("[POST] /packets/:id/returned - should return 409 when packet is still awaiting withdrawal", async () => {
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

    const response = await request(app.getHttpServer())
      .post(`/packets/${packet.id.toString()}/returned`)
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.statusCode).toBe(409);

    const notificationsCount = await prisma.notification.count({
      where: { packetId: packet.id.toString() },
    });
    expect(notificationsCount).toBe(0);

    const statusEventsCount = await prisma.packetStatusEvent.count({
      where: { packetId: packet.id.toString() },
    });
    expect(statusEventsCount).toBe(0);
  });
});
