import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";

import { CPF } from "@/domain/user/enterprise/entities/value-objects/cpf";
import { AppModule } from "@/infra/app.module";
import { PrismaService } from "@/infra/database/prisma/prisma.service";

describe("POST /accounts (E2E)", () => {
  const validCpf = CPF.generate().value;
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();

    prisma = moduleRef.get(PrismaService);

    await app.init();
  });

  test("[POST] /accounts - creates a DELIVERER account by default", async () => {
    const response = await request(app.getHttpServer()).post("/accounts").send({
      name: "John Doe",
      cpf: validCpf,
      email: "jonhdoe@example.com",
      password: "123456",
    });

    expect(response.statusCode).toBe(201);

    const userOnDatabase = await prisma.user.findUnique({
      where: {
        email: "jonhdoe@example.com",
      },
    });

    expect(userOnDatabase).toBeTruthy();
    expect(userOnDatabase?.role).toBe("DELIVERER");
  });

  test("[POST] /accounts - rejects a password shorter than six characters", async () => {
    const response = await request(app.getHttpServer()).post("/accounts").send({
      name: "Short Password",
      cpf: CPF.generate().value,
      email: "short-password@example.com",
      password: "12345",
    });

    expect(response.statusCode).toBe(400);
    expect(
      await prisma.user.findUnique({
        where: { email: "short-password@example.com" },
      }),
    ).toBeNull();
  });

  test("[POST] /accounts - assigns DELIVERER when the request asks for ADMIN", async () => {
    const response = await request(app.getHttpServer()).post("/accounts").send({
      name: "Admin Hacker",
      cpf: CPF.generate().value,
      email: "hacker@example.com",
      password: "123456",
      role: "ADMIN",
    });

    expect(response.statusCode).toBe(201);

    const userOnDatabase = await prisma.user.findUnique({
      where: {
        email: "hacker@example.com",
      },
    });

    expect(userOnDatabase).toBeTruthy();
    expect(userOnDatabase?.role).toEqual("DELIVERER");
  });

  test("[POST] /accounts - assigns DELIVERER when the request asks for RECIPIENT", async () => {
    const response = await request(app.getHttpServer()).post("/accounts").send({
      name: "Recipient Hacker",
      cpf: CPF.generate().value,
      email: "recipient-hacker@example.com",
      password: "123456",
      role: "RECIPIENT",
    });

    expect(response.statusCode).toBe(201);

    const userOnDatabase = await prisma.user.findUnique({
      where: {
        email: "recipient-hacker@example.com",
      },
    });

    expect(userOnDatabase).toBeTruthy();
    expect(userOnDatabase?.role).toBe("DELIVERER");
  });
});
