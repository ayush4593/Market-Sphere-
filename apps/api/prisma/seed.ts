import { PrismaClient, Role, SellerStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();

async function main() {
  const accounts = [
    { name: "MarketSphere Admin", email: "admin@marketsphere.local", password: "Admin@12345", role: Role.ADMIN },
    { name: "Demo Seller", email: "seller@marketsphere.local", password: "Seller@12345", role: Role.SELLER },
    { name: "Demo Customer", email: "customer@marketsphere.local", password: "Customer@12345", role: Role.CUSTOMER }
  ];
  for (const a of accounts) {
    const user = await prisma.user.upsert({
      where: { email: a.email },
      update: {},
      create: { name: a.name, email: a.email, passwordHash: await bcrypt.hash(a.password, 12), role: a.role }
    });
    if (a.role === Role.SELLER) {
      await prisma.seller.upsert({
        where: { userId: user.id }, update: { status: SellerStatus.APPROVED },
        create: { userId: user.id, storeName: "Demo Store", status: SellerStatus.APPROVED }
      });
    }
  }
  const seller = await prisma.seller.findFirst({ where: { status: SellerStatus.APPROVED } });
  if (seller) {
    const samples = [
      ["Everyday Backpack", "Durable everyday backpack with laptop sleeve.", "MS-BAG-001", 1299, 25],
      ["Wireless Mouse", "Ergonomic wireless mouse for work and study.", "MS-MOU-002", 799, 40],
      ["Desk Lamp", "Adjustable LED desk lamp.", "MS-LMP-003", 999, 18]
    ] as const;
    for (const [name, description, sku, price, stock] of samples) {
      await prisma.product.upsert({
        where: { sku }, update: {},
        create: { sellerId: seller.id, name, description, sku, price, stock }
      });
    }
  }
}
main().finally(() => prisma.$disconnect());
