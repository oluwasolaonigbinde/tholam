import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const STAFF_COUNT = 7;
const DEFAULT_PASSWORD = "ChangeMe123!";

async function main() {
  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@microfinance.local" },
    update: {},
    create: {
      email: "admin@microfinance.local",
      name: "Admin",
      passwordHash,
      role: "ADMIN",
    },
  });

  console.log("Created admin:", admin.email);

  for (let i = 1; i <= STAFF_COUNT; i++) {
    const staff = await prisma.user.upsert({
      where: { email: `staff${i}@microfinance.local` },
      update: {},
      create: {
        email: `staff${i}@microfinance.local`,
        name: `Staff ${i}`,
        passwordHash,
        role: "STAFF",
      },
    });
    console.log("Created staff:", staff.email);
  }

  console.log("\nSeed complete. Login with:");
  console.log("  Admin: admin@microfinance.local /", DEFAULT_PASSWORD);
  console.log("  Staff: staff1@microfinance.local /", DEFAULT_PASSWORD);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
