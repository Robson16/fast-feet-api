import "dotenv/config";

import process from "node:process";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";

import { CPF } from "@/domain/user/enterprise/entities/value-objects/cpf";
import { BcryptHasher } from "@/infra/cryptography/bcrypt-hasher";

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({ adapter });

async function main() {
  const hasher = new BcryptHasher();

  const adminExists = await prisma.user.findFirst({
    where: { role: "ADMIN" },
  });

  if (!adminExists) {
    const adminPassword = process.env.APP_ADMIN_PASSWORD;

    if (!adminPassword) {
      throw new Error(
        "APP_ADMIN_PASSWORD must be set to create the initial administrator.",
      );
    }

    const adminCpf = process.env.APP_ADMIN_CPF;

    if (!adminCpf || !CPF.validate(adminCpf)) {
      throw new Error("APP_ADMIN_CPF must be set to a valid CPF.");
    }

    const adminPasswordHash = await hasher.hash(adminPassword);

    await prisma.user.create({
      data: {
        name: "FastFeet Administrator",
        email: "admin@example.com",
        cpf: adminCpf,
        password: adminPasswordHash,
        role: "ADMIN",
      },
    });

    console.log("🚀 Master administrator created successfully!");
  } else {
    console.log("✅ Administrator already exists in the database.");
  }

  const delivererExists = await prisma.user.findUnique({
    where: { cpf: "12345678909" },
  });

  if (!delivererExists) {
    const delivererPasswordHash = await hasher.hash("123456");

    await prisma.user.create({
      data: {
        name: "Entregador Teste",
        email: "entregador@example.com",
        cpf: "12345678909",
        password: delivererPasswordHash,
        role: "DELIVERER",
      },
    });

    console.log("🚀 Default deliverer created successfully!");
  } else {
    console.log("✅ Default deliverer already exists in the database.");
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool.end();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    await pool.end();
    process.exit(1);
  });
