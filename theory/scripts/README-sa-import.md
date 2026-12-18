# Service Agency (SA) theory bank import

## სწრაფი B-ბანკი (~898) — ფაილი არ გაქვს?

თუ ხელით ექსპორტი არ გაქვს, შეგიძლია ავტომატური bootstrap (საჯარო JSON → ჩვენი ფორმატი → DB):

```bash
cd theory
pnpm prisma:deploy
pnpm bootstrap:bank-b
node scripts/qa-import-check.mjs
```

ეს იტვირთება community მონაცემები (`driver-tickets` რეპოზიტორი), პირველი **898** კითხვა იყოფა **30 თემად** ([`topics-b-ka.json`](./topics-b-ka.json)).
საბოლოო შემოწმება მაინც უნდა გაუკეთო **my.sa.gov.ge**-სთან, როცა ოფიციალურ წყაროზე წვდომა გექნება.

## ხელით / ოფიციალური ექსპორტი

1. გადაიყვანე კითხვები [`sa-bank.schema.json`](./sa-bank.schema.json) ფორმატში (2–4 პასუხი).
2. ნიმუში: [`fixtures/sa-bank-b.sample.json`](./fixtures/sa-bank-b.sample.json).
3. იმპორტი:

```bash
pnpm import:sa-bank -- --file=./path/to/sa-bank-b.json --publish
node scripts/qa-import-check.mjs
```

ცალკე ნაბიჯები:

```bash
pnpm fetch:driver-tickets
pnpm build:sa-bank-b
pnpm import:sa-bank -- --file=scripts/fixtures/sa-bank-b.generated.json --publish
```

B-ის გამოცდა ინგება მინიმუმ **30** გამოქვეყნებული კითხვის შემდეგ.

## AM / A ბანკი (მოტო ჯგუფი)

სწავლის ბანკი **A** კატეგორიაზე; გამოცდის უფროსი AM ბანკი **AM**-ზე (20 კითხვა). Bootstrap Prava open bank-იდან (Service Agency–სთან შესადარებლად):

```bash
cd theory
pnpm prisma:deploy
pnpm bootstrap:bank-moto
node scripts/qa-import-check.mjs
```

ხელით:

```bash
pnpm fetch:prava-bank
pnpm build:sa-bank-a
pnpm build:sa-bank-am
pnpm import:sa-bank -- --file=scripts/fixtures/sa-bank-a.generated.json --publish --skip-images
pnpm import:sa-bank -- --file=scripts/fixtures/sa-bank-am.generated.json --publish --skip-images
```

საბოლოო შემოწმება: **my.sa.gov.ge** (A ~864, AM ~328 კითხვა).

## C / C1 ბანკი (სატვირთო ჯგუფი)

სწავლა **C** ბანკზე; გამოცდა **C1** ან **C** (ცალკე პულები).

```bash
cd theory
pnpm bootstrap:bank-truck
node scripts/qa-import-check.mjs
```

## D / D1 ბანკი (ავტობუსი ჯგუფი)

```bash
cd theory
pnpm bootstrap:bank-bus
node scripts/qa-import-check.mjs
```

## T / S ბანკი (ტრაქტორი / სავარსკვლავო ჯგუფი)

სწავლა **T** ბანკზე; გამოცდა **T** ან **S** (ცალკე პულები, იგივე ფორმატი: 30 კითხვა / 3 შეცდომა).

```bash
cd theory
pnpm prisma:deploy
pnpm bootstrap:bank-tractor
node scripts/qa-import-check.mjs
```

## TRAM / MIL ბანკი (ტრამვაი და სამხედრო B+C1)

```bash
cd theory
pnpm bootstrap:bank-tram-mil
node scripts/qa-import-check.mjs
```
