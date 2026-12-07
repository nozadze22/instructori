/**
 * One-off: update a system message broadcast in prod main DB + chat + notification.
 * Usage: tsx scripts/revise-system-message-prod.mjs [--dry-run]
 */
import 'dotenv/config';
import { PrismaNeon } from '@prisma/adapter-neon';

const TITLE = 'ახალი განახლება';
const BODY = `მოგესალმებით, ყველას!

ჩვენს პლატფორმას დაემატა ახალი ფუნქციონალი, რომლის საშუალებითაც შეგიძლიათ მოსწავლეებს აჩვენოთ საგამოცდო სისტემაში არსებული 20 კითხვა.

ასევე დაემატა შეფასების სისტემა: ყველაზე მაღალი შეფასების მქონე ინსტრუქტორები მთავარ გვერდზე გამოჩნდებიან და მეტი ხილვადობით ისარგებლებენ.

ამისთვის საჭიროა, რომ მოსწავლეები დარეგისტრირდნენ პლატფორმაზე და ინსტრუქტორის კოდით მოიწვევოთ და გააწევრიანოთ თქვენს ჯგუფში. შემდეგ მათ შეეძლებათ მოგანიჭონ ვარსკვლავი და დაგიწერონ კომენტარი.

გარდა ამისა, დაემატა მოსწავლეების შეცდომების აღრიცხვის ფუნქცია: შეგიძლიათ აირჩიოთ კონკრეტული მოსწავლე და მიუთითოთ ის შეცდომები, რომლებსაც უშვებს. ეს ინფორმაცია გამოჩნდება როგორც თქვენთვის, ისე მოსწავლისთვის.

გისურვებთ წარმატებებს!`;

const dryRun = process.argv.includes('--dry-run');

const CHAT_URL =
  process.env.CHAT_SERVICE_URL_PROD?.trim() ||
  'https://simdrive-pro-chat.fly.dev';
const NOTIFICATION_URL =
  process.env.NOTIFICATION_SERVICE_URL_PROD?.trim() ||
  'https://simdrive-pro-notification.fly.dev';

async function main() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) throw new Error('DATABASE_URL missing');

  const chatSecret = process.env.CHAT_INTERNAL_SECRET?.trim();
  const notificationSecret = process.env.NOTIFICATION_INTERNAL_SECRET?.trim();
  if (!chatSecret || !notificationSecret) {
    throw new Error('CHAT_INTERNAL_SECRET / NOTIFICATION_INTERNAL_SECRET missing');
  }

  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient({
    adapter: new PrismaNeon({ connectionString }),
  });

  try {
    const rows = await prisma.systemMessageBroadcast.findMany({
      where: { title: TITLE },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, title: true, body: true, createdAt: true },
    });

    if (rows.length === 0) {
      const latest = await prisma.systemMessageBroadcast.findMany({
        orderBy: { createdAt: 'desc' },
        take: 3,
        select: { id: true, title: true, createdAt: true },
      });
      console.error('No broadcast with title:', TITLE);
      console.error('Latest broadcasts:', latest);
      process.exit(1);
    }

    const target = rows[0];
    console.log('Target broadcast:', {
      id: target.id,
      createdAt: target.createdAt.toISOString(),
      bodyPreview: target.body.slice(0, 80),
    });

    if (dryRun) {
      console.log('--dry-run: skipping updates');
      return;
    }

    await prisma.systemMessageBroadcast.update({
      where: { id: target.id },
      data: { title: TITLE, body: BODY },
    });
    console.log('Main DB updated');

    const payload = JSON.stringify({
      broadcastId: target.id,
      title: TITLE,
      body: BODY,
    });

    const chatRes = await fetch(
      `${CHAT_URL.replace(/\/$/, '')}/internal/events/system-broadcast`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Chat-Secret': chatSecret,
        },
        body: payload,
      },
    );
    const chatText = await chatRes.text();
    console.log('Chat PATCH:', chatRes.status, chatText.slice(0, 200));
    if (!chatRes.ok) process.exitCode = 1;

    const notifyRes = await fetch(
      `${NOTIFICATION_URL.replace(/\/$/, '')}/internal/events/system-message`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-notification-secret': notificationSecret,
        },
        body: payload,
      },
    );
    const notifyText = await notifyRes.text();
    console.log('Notification PATCH:', notifyRes.status, notifyText.slice(0, 200));
    if (!notifyRes.ok) process.exitCode = 1;

    console.log('Done.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});