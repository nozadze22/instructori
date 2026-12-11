import type { AdminPaymentInvoice, PaymentInvoice } from "@/features/payments/api/payments";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** HTML entity — avoids ₾ rendering as £ in some browsers. */
const LARI = "&#8382;";

function formatInvoiceDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("ka-GE", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatDuration(days: number | null) {
  if (days == null) return "—";
  return `${days} დღე`;
}

const providerLabel: Record<PaymentInvoice["paymentProvider"], string> = {
  BOG: "საქართველოს ბანკი (BOG)",
  MOCK: "სატესტო გადახდა (მხოლოდ განვითარება)",
};

function invoiceFileStem(invoice: PaymentInvoice) {
  const num = invoice.invoiceNumber?.trim();
  if (num) return num.replaceAll(/[^\w.-]+/g, "_");
  return `invoice_${invoice.id.slice(0, 8)}`;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export type InvoiceDownloadParty = {
  name: string;
  email?: string;
};

function buildInvoiceHtmlDocument(
  invoice: PaymentInvoice,
  party: InvoiceDownloadParty,
) {
  const invoiceNumber = invoice.invoiceNumber ?? "—";
  const packageName = invoice.serviceName ?? "ინსტრუქტორის პაკეტი";
  const amount = String(invoice.amountGel);
  const currency = escapeHtml(invoice.currency);
  const paidAt = escapeHtml(formatInvoiceDate(invoice.paidAt));
  const duration = escapeHtml(formatDuration(invoice.durationDays));
  const provider = escapeHtml(providerLabel[invoice.paymentProvider]);
  const orderId = escapeHtml(invoice.id);
  const buyerName = escapeHtml(party.name);
  const buyerEmail = party.email ? escapeHtml(party.email) : "—";
  const issuedOn = escapeHtml(
    new Intl.DateTimeFormat("ka-GE", { dateStyle: "long" }).format(new Date()),
  );

  return `<!DOCTYPE html>
<html lang="ka">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>ინვოისი ${escapeHtml(invoiceNumber)}</title>
  <style>
    :root {
      --ink: #0f172a;
      --muted: #64748b;
      --line: #e2e8f0;
      --brand: #2563eb;
      --brand-soft: #eff6ff;
      --ok: #059669;
      --ok-soft: #ecfdf5;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 2rem 1rem;
      font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
      font-size: 15px;
      line-height: 1.5;
      color: var(--ink);
      background: #f1f5f9;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #fff;
      border: 1px solid var(--line);
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 20px 50px rgba(15, 23, 42, 0.08);
    }
    .head {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 1rem;
      padding: 1.75rem 2rem;
      background: linear-gradient(135deg, var(--brand-soft) 0%, #fff 55%, #f0fdf4 100%);
      border-bottom: 1px solid var(--line);
    }
    .brand {
      font-size: 1.125rem;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: var(--brand);
    }
    .brand small {
      display: block;
      margin-top: 0.25rem;
      font-size: 0.8rem;
      font-weight: 500;
      color: var(--muted);
    }
    .invoice-title {
      text-align: right;
    }
    .invoice-title h1 {
      margin: 0;
      font-size: 1.5rem;
      font-weight: 800;
      letter-spacing: -0.03em;
    }
    .invoice-title .num {
      margin-top: 0.35rem;
      font-family: ui-monospace, Consolas, monospace;
      font-size: 0.95rem;
      font-weight: 700;
      color: var(--brand);
    }
    .status {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      margin-top: 0.5rem;
      padding: 0.25rem 0.65rem;
      border-radius: 999px;
      background: var(--ok-soft);
      color: var(--ok);
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .body { padding: 1.75rem 2rem 2rem; }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem 1.5rem;
      margin-bottom: 1.75rem;
    }
    @media (max-width: 560px) {
      .grid { grid-template-columns: 1fr; }
    }
    .field label {
      display: block;
      font-size: 0.7rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
      margin-bottom: 0.25rem;
    }
    .field .val {
      font-weight: 600;
      word-break: break-word;
    }
    .field .val.mono {
      font-family: ui-monospace, Consolas, monospace;
      font-size: 0.85rem;
      font-weight: 600;
      color: #334155;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid var(--line);
      border-radius: 12px;
      overflow: hidden;
    }
    thead th {
      text-align: left;
      padding: 0.75rem 1rem;
      font-size: 0.7rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.07em;
      color: var(--muted);
      background: #f8fafc;
      border-bottom: 1px solid var(--line);
    }
    thead th:last-child { text-align: right; }
    tbody td {
      padding: 1rem;
      border-bottom: 1px solid var(--line);
      vertical-align: top;
    }
    tbody td:last-child {
      text-align: right;
      font-weight: 700;
      white-space: nowrap;
    }
    .pkg-name { font-weight: 700; font-size: 1.05rem; }
    .pkg-meta { margin-top: 0.35rem; font-size: 0.85rem; color: var(--muted); }
    .totals {
      margin-top: 1.25rem;
      display: flex;
      justify-content: flex-end;
    }
    .totals-box {
      min-width: 260px;
      border: 1px solid var(--line);
      border-radius: 12px;
      overflow: hidden;
    }
    .totals-row {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.65rem 1rem;
      border-bottom: 1px solid var(--line);
      font-size: 0.9rem;
    }
    .totals-row:last-child {
      border-bottom: 0;
      background: var(--brand-soft);
      font-size: 1.15rem;
      font-weight: 800;
    }
    .amount-lg { font-variant-numeric: tabular-nums; }
    .foot {
      margin-top: 2rem;
      padding-top: 1.25rem;
      border-top: 1px dashed var(--line);
      font-size: 0.8rem;
      color: var(--muted);
      line-height: 1.6;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .sheet { box-shadow: none; border: none; border-radius: 0; max-width: none; }
      .head { padding: 1rem 1.25rem; }
      .body { padding: 1rem 1.25rem; }
    }
  </style>
</head>
<body>
  <div class="sheet" role="document">
    <header class="head">
      <div>
        <div class="brand">Instructorebi
          <small>ინსტრუქტორების პლატფორმა</small>
        </div>
      </div>
      <div class="invoice-title">
        <h1>ინვოისი</h1>
        <div class="num">${escapeHtml(invoiceNumber)}</div>
        <span class="status">&#10003; გადახდილი</span>
      </div>
    </header>

    <div class="body">
      <div class="grid">
        <div class="field">
          <label>მიმღები (ინსტრუქტორი)</label>
          <div class="val">${buyerName}</div>
        </div>
        <div class="field">
          <label>ელფოსტა</label>
          <div class="val">${buyerEmail}</div>
        </div>
        <div class="field">
          <label>გადახდის თარიღი</label>
          <div class="val">${paidAt}</div>
        </div>
        <div class="field">
          <label>გადახდის მეთოდი</label>
          <div class="val">${provider}</div>
        </div>
        <div class="field">
          <label>შეკვეთის ID</label>
          <div class="val mono">${orderId}</div>
        </div>
        <div class="field">
          <label>ინვოისის გამომცემის თარიღი</label>
          <div class="val">${issuedOn}</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>აღწერა</th>
            <th>თანხა</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <div class="pkg-name">${escapeHtml(packageName)}</div>
              <div class="pkg-meta">პერიოდი: ${duration} · პლატფორმის გამოწერა</div>
            </td>
            <td class="amount-lg">${LARI}${amount} ${currency}</td>
          </tr>
        </tbody>
      </table>

      <div class="totals">
        <div class="totals-box">
          <div class="totals-row">
            <span>ქვეჯამი</span>
            <span class="amount-lg">${LARI}${amount} ${currency}</span>
          </div>
          <div class="totals-row">
            <span>სულ გადახდილი</span>
            <span class="amount-lg">${LARI}${amount} ${currency}</span>
          </div>
        </div>
      </div>

      <footer class="foot">
        <p>ეს დოკუმენტი ადასტურებს წარმატებულ გადახდას Instructorebi პლატფორმაზე.
        ინვოისის ნომერი: <strong>${escapeHtml(invoiceNumber)}</strong>.
        კითხვების შემთხვევაში დაუკავშირდით მხარდაჭერას.</p>
      </footer>
    </div>
  </div>
</body>
</html>`;
}

export function downloadInvoiceHtml(
  invoice: PaymentInvoice,
  party: InvoiceDownloadParty,
) {
  const html = buildInvoiceHtmlDocument(invoice, party);
  const blob = new Blob(["\uFEFF" + html], { type: "text/html;charset=utf-8" });
  triggerBlobDownload(blob, `${invoiceFileStem(invoice)}.html`);
}

function csvCell(value: string | number | null | undefined) {
  const raw = value == null ? "" : String(value);
  return `"${raw.replaceAll('"', '""')}"`;
}

export function downloadInvoicesCsv(
  items: PaymentInvoice[],
  options?: { includeInstructor?: boolean },
) {
  const includeInstructor = options?.includeInstructor ?? false;
  const header = includeInstructor
    ? [
        "invoiceNumber",
        "orderId",
        "instructorName",
        "instructorEmail",
        "serviceName",
        "durationDays",
        "paidAt",
        "amountGel",
        "currency",
        "paymentProvider",
      ]
    : [
        "invoiceNumber",
        "orderId",
        "serviceName",
        "durationDays",
        "paidAt",
        "amountGel",
        "currency",
        "paymentProvider",
      ];

  const rows = items.map((invoice) => {
    const adminRow = invoice as AdminPaymentInvoice;
    const base = [
      invoice.invoiceNumber,
      invoice.id,
      invoice.serviceName,
      invoice.durationDays,
      invoice.paidAt,
      invoice.amountGel,
      invoice.currency,
      invoice.paymentProvider,
    ];
    if (includeInstructor) {
      return [
        invoice.invoiceNumber,
        invoice.id,
        adminRow.instructor?.fullName ?? "",
        adminRow.instructor?.email ?? "",
        ...base.slice(2),
      ];
    }
    return base;
  });

  const lines = [
    header.join(","),
    ...rows.map((row) => row.map(csvCell).join(",")),
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8",
  });
  triggerBlobDownload(blob, `invoices_${new Date().toISOString().slice(0, 10)}.csv`);
}