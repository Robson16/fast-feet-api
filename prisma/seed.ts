import "dotenv/config";

import { readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

import { PrismaPg } from "@prisma/adapter-pg";
import { PacketStatus, PrismaClient } from "@prisma/client";
import { Pool } from "pg";

import { CPF } from "@/domain/user/enterprise/entities/value-objects/cpf";
import { BcryptHasher } from "@/infra/cryptography/bcrypt-hasher";

interface SeedUser {
  id: string;
  name: string;
  cpf: string;
  email: string;
  role: "ADMIN" | "DELIVERER" | "RECIPIENT";
}

interface SeedDestination {
  id: string;
  recipientId: string;
  title: string;
  addressStreet: string;
  addressNumber: string;
  addressComplement: string;
  addressZipCode: string;
  addressNeighborhood: string;
  addressCity: string;
  addressState: string;
  addressCountry: string;
  latitude: number;
  longitude: number;
}

interface SeedPacket {
  id: string;
  status: PacketStatus;
  delivererId: string | null;
  destinationId: string;
  createdDaysAgo: number;
  updatedDaysAgo: number | null;
}

interface SeedNotification {
  id: string;
  recipientId: string;
  packetId: string;
  idempotencyKey: string;
  title: string;
  content: string;
  isRead: boolean;
  createdDaysAgo: number;
}

interface SeedData {
  users: SeedUser[];
  destinations: SeedDestination[];
  packets: SeedPacket[];
  notifications: SeedNotification[];
}

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({ adapter });

function daysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function loadSeedData(): SeedData {
  const seedFilePath = path.resolve(process.cwd(), "prisma", "seed.json");
  const rawContent = readFileSync(seedFilePath, "utf-8");
  return JSON.parse(rawContent) as SeedData;
}

async function main() {
  const hasher = new BcryptHasher();
  const seedData = loadSeedData();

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

  const defaultPasswordHash = await hasher.hash("123456");
  const userIdMap = new Map<string, string>();

  for (const user of seedData.users) {
    const dbUser = await prisma.user.upsert({
      where: { cpf: user.cpf },
      update: {
        name: user.name,
        email: user.email,
        role: user.role,
      },
      create: {
        id: user.id,
        name: user.name,
        cpf: user.cpf,
        email: user.email,
        password: defaultPasswordHash,
        role: user.role,
      },
    });

    userIdMap.set(user.id, dbUser.id);
  }
  console.log(`✅ ${seedData.users.length} test users synced.`);

  for (const destination of seedData.destinations) {
    const recipientId =
      userIdMap.get(destination.recipientId) ?? destination.recipientId;

    await prisma.destination.upsert({
      where: { id: destination.id },
      update: {
        recipientId,
        title: destination.title,
        addressStreet: destination.addressStreet,
        addressNumber: destination.addressNumber,
        addressComplement: destination.addressComplement,
        addressZipCode: destination.addressZipCode,
        addressNeighborhood: destination.addressNeighborhood,
        addressCity: destination.addressCity,
        addressState: destination.addressState,
        addressCountry: destination.addressCountry,
        latitude: destination.latitude,
        longitude: destination.longitude,
      },
      create: {
        id: destination.id,
        recipientId,
        title: destination.title,
        addressStreet: destination.addressStreet,
        addressNumber: destination.addressNumber,
        addressComplement: destination.addressComplement,
        addressZipCode: destination.addressZipCode,
        addressNeighborhood: destination.addressNeighborhood,
        addressCity: destination.addressCity,
        addressState: destination.addressState,
        addressCountry: destination.addressCountry,
        latitude: destination.latitude,
        longitude: destination.longitude,
      },
    });
  }
  console.log(`✅ ${seedData.destinations.length} destinations synced.`);

  for (const packet of seedData.packets) {
    const createdAt = daysAgo(packet.createdDaysAgo);
    const updatedAt =
      packet.updatedDaysAgo !== null ? daysAgo(packet.updatedDaysAgo) : null;
    const delivererId = packet.delivererId
      ? (userIdMap.get(packet.delivererId) ?? packet.delivererId)
      : null;

    await prisma.packet.upsert({
      where: { id: packet.id },
      update: {
        status: packet.status,
        delivererId,
        destinationId: packet.destinationId,
        createdAt,
        updatedAt,
      },
      create: {
        id: packet.id,
        status: packet.status,
        delivererId,
        destinationId: packet.destinationId,
        createdAt,
        updatedAt,
      },
    });
  }
  console.log(`✅ ${seedData.packets.length} packets synced.`);

  for (const notification of seedData.notifications) {
    const createdAt = daysAgo(notification.createdDaysAgo);
    const recipientId =
      userIdMap.get(notification.recipientId) ?? notification.recipientId;

    await prisma.notification.upsert({
      where: { id: notification.id },
      update: {
        recipientId,
        packetId: notification.packetId,
        title: notification.title,
        content: notification.content,
        readAt: notification.isRead ? createdAt : null,
      },
      create: {
        id: notification.id,
        recipientId,
        packetId: notification.packetId,
        idempotencyKey: notification.idempotencyKey,
        title: notification.title,
        content: notification.content,
        readAt: notification.isRead ? createdAt : null,
        createdAt,
      },
    });
  }
  console.log(`✅ ${seedData.notifications.length} notifications synced.`);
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
