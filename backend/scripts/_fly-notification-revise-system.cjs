const { PrismaNeon } = require('@prisma/adapter-neon');
const { PrismaClient } = require('@prisma/client');

const TITLE = 'ახალი განახლება';
const BODY = `მოგესალმებით, ყველას!

ჩვენს პლატფორმას დაემატა ახალი ფუნქციონალი, რომლის საშუალებითაც შეგიძლიათ მოსწავლეებს აჩვენოთ საგამოცდო სისტემაში არსებული 20 კითხვა.

ასევე დაემატა შეფასების სისტემა: ყველაზე მაღალი შეფასების მქონე ინსტრუქტორები მთავარ გვერდზე გამოჩნდებიან და მეტი ხილვადობით ისარგებლებენ.

ამისთვის საჭიროა, რომ მოსწავლეები დარეგისტრირდნენ პლატფორმაზე და ინსტრუქტორის კოდით მოიწვევოთ და გააწევრიანოთ თქვენს ჯგუფში. შემდეგ მათ შეეძლებათ მოგანიჭონ ვარსკვლავი და დაგიწერონ კომენტარი.

გარდა ამისა, დაემატა მოსწავლეების შეცდომების აღრიცხვის ფუნქცია: შეგიძლიათ აირჩიოთ კონკრეტული მოსწავლე და მიუთითოთ ის შეცდომები, რომლებსაც უშვებს. ეს ინფორმაცია გამოჩნდება როგორც თქვენთვის, ისე მოსწავლისთვის.

გისურვებთ წარმატებებს!`;

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL missing');
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString: url }),
});

async function main() {
  const updated = await prisma.notification.updateMany({
    where: {
      type: 'SYSTEM_MESSAGE',
      title: TITLE,
    },
    data: { title: TITLE, body: BODY },
  });
  console.log(JSON.stringify({ updatedCount: updated.count }, null, 2));
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());