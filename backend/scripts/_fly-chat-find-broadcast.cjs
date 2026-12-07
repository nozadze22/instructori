const { PrismaNeon } = require('@prisma/adapter-neon');
const { PrismaClient } = require('@prisma/client');

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL missing');
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString: url }),
});

async function main() {
  const row = await prisma.systemInboxMessage.findFirst({
    where: { title: 'ახალი განახლება' },
    orderBy: { createdAt: 'desc' },
    select: { broadcastId: true, title: true, body: true, createdAt: true },
  });
  console.log(JSON.stringify(row, null, 2));
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());