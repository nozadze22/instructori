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
