import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getLoanTotals } from "@/lib/payments";
import { verifyWebhookSignature, parseWebhookEvent } from "@/lib/payments-provider";

export async function POST(req: NextRequest) {
  // ── Signature verification (stub) ──────────────────────────────────────────
  // TODO (REQUIRED before production): Replace stub with real provider HMAC verification.
  //      Never deploy without this — unverified webhooks are a critical security risk.
  const rawBody = await req.text();
  const signature = req.headers.get("x-webhook-signature") ?? "";
  if (!verifyWebhookSignature(signature, rawBody)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  // ── Parse payload ───────────────────────────────────────────────────────────
  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const event = parseWebhookEvent(payload);

  if (!event.reference || !event.providerAccountRef || event.amount <= 0) {
    return NextResponse.json({ error: "Malformed event" }, { status: 400 });
  }

  // ── Find loan by providerAccountRef ────────────────────────────────────────
  const virtualAccount = await prisma.virtualAccount.findUnique({
    where: { providerAccountRef: event.providerAccountRef },
    include: {
      loan: {
        select: {
          id: true,
          status: true,
          totalRepayable: true,
          totalDueAmount: true,
          payments: { select: { amount: true, status: true } },
        },
      },
    },
  });

  if (!virtualAccount) {
    return NextResponse.json({ error: "Virtual account not found" }, { status: 404 });
  }

  const { loan } = virtualAccount;

  if (loan.status !== "ACTIVE") {
    return NextResponse.json({ error: "Loan is not active" }, { status: 400 });
  }

  // ── Idempotency: reject duplicate references ────────────────────────────────
  const existing = await prisma.payment.findUnique({ where: { reference: event.reference } });
  if (existing) {
    return NextResponse.json({ ok: true, duplicate: true, paymentId: existing.id });
  }

  // ── Overpayment check ───────────────────────────────────────────────────────
  const { balance } = getLoanTotals(loan);
  const flagged = event.amount > balance;

  // ── Create payment (auto-approved) ─────────────────────────────────────────
  const payment = await prisma.payment.create({
    data: {
      loanId: loan.id,
      amount: event.amount,
      paymentDate: new Date(),
      source: "WEBHOOK",
      status: "APPROVED",
      reference: event.reference,
      flagged,
    },
  });

  // ── Auto-complete loan if fully paid ───────────────────────────────────────
  const allPayments = [...loan.payments, { amount: payment.amount, status: "APPROVED" }];
  const { balance: newBalance } = getLoanTotals(loan, allPayments);
  if (newBalance <= 0) {
    await prisma.loan.update({ where: { id: loan.id }, data: { status: "COMPLETED" } });
  }

  return NextResponse.json({ ok: true, paymentId: payment.id, flagged });
}
