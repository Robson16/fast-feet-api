import { INestApplication } from "@nestjs/common";
import { OpenAPIObject } from "@nestjs/swagger";
import { Test } from "@nestjs/testing";
import request from "supertest";

import { AppModule } from "@/infra/app.module";
import { setupSwagger } from "@/infra/swagger";

describe("Swagger document (E2E)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    setupSwagger(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("documents essential routes and bearer authentication", async () => {
    const response = await request(app.getHttpServer())
      .get("/api-json")
      .expect(200);
    const document = response.body as OpenAPIObject;

    expect(document.paths["/auth"]?.post).toBeDefined();
    expect(document.paths["/users"]?.get).toBeDefined();
    expect(document.paths["/profile"]?.get).toBeDefined();
    expect(document.paths["/destinations"]?.get).toBeDefined();
    expect(document.paths["/packets"]?.get).toBeDefined();
    expect(document.paths["/notifications"]?.get).toBeDefined();
    expect(document.paths["/notifications/{id}/read"]?.patch).toBeDefined();
    expect(document.components?.securitySchemes?.bearer).toMatchObject({
      type: "http",
      scheme: "bearer",
    });
    expect(document.paths["/notifications"]?.get?.security).toContainEqual({
      bearer: [],
    });
  });

  it("documents response DTOs without user secrets", async () => {
    const response = await request(app.getHttpServer())
      .get("/api-json")
      .expect(200);
    const document = response.body as OpenAPIObject;
    const schemas = document.components?.schemas;

    expect(schemas).toHaveProperty("UserResponseDto");
    expect(schemas).toHaveProperty("DestinationResponseDto");
    expect(schemas).toHaveProperty("PacketResponseDto");
    expect(schemas).toHaveProperty("NotificationResponseDto");

    const userResponseSchema = schemas?.UserResponseDto;
    expect(userResponseSchema).toBeDefined();

    if (!userResponseSchema || "$ref" in userResponseSchema) {
      throw new Error("UserResponseDto must be an OpenAPI schema.");
    }

    expect(userResponseSchema.properties).not.toHaveProperty("password");
    expect(userResponseSchema.properties).not.toHaveProperty("passwordHash");
    expect(userResponseSchema.properties).not.toHaveProperty("hash");
  });
});
