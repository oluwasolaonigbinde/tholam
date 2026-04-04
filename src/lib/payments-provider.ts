/**
 * payments-provider.ts
 *
 * Provider-agnostic scaffold for automated payment integration.
 * All functions here are STUBS — they return mock data and do NOT call any real API.
 *
 * TODO (before production): Replace each stub with the real provider SDK calls.
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export type VirtualAccountDetails = {
  provider: string;
  accountNumber: string;
  accountName: string;
  bankName: string;
  providerAccountRef: string;
  status: string;
};

export type WebhookEvent = {
  reference: string;
  amount: number; // in NGN (integer kobo or full NGN — match your provider)
  providerAccountRef: string;
};

// ─── Stub functions ───────────────────────────────────────────────────────────

/**
 * createVirtualAccountForLoan
 *
 * Called when a loan transitions to ACTIVE.
 * Returns mock virtual account details to be stored on the loan.
 *
 * TODO: Replace with real provider API call (e.g. Flutterwave, Paystack, Monnify).
 *       The provider should create a dedicated virtual account tied to this loan's
 *       reference and return account number, bank name, etc.
 */
export async function createVirtualAccountForLoan(loanId: string): Promise<VirtualAccountDetails> {
  // TODO: Call provider API to provision a virtual account for this loan.
  return {
    provider: "stub-provider",
    accountNumber: "0000000000",
    accountName: "Tholam Inc — STUB",
    bankName: "Stub Bank",
    providerAccountRef: `stub-ref-${loanId}`,
    status: "ACTIVE",
  };
}

/**
 * verifyWebhookSignature
 *
 * Validates that an incoming webhook request originates from the provider.
 * Currently a STUB — always returns true.
 *
 * TODO (REQUIRED before production): Replace with real HMAC/signature verification
 *      using the provider's secret key. Never skip this in production — accepting
 *      unverified webhooks is a critical security vulnerability.
 *
 * @param signature  The signature header value from the incoming request
 * @param rawBody    The raw request body as a string (required for HMAC verification)
 */
export function verifyWebhookSignature(signature: string, rawBody: string): boolean {
  // TODO: Compute HMAC-SHA512 (or provider equivalent) over rawBody using secret key.
  //       Compare against the signature header. Reject if mismatch.
  void signature;
  void rawBody;
  return true; // STUB: always passes — local/dev scaffold behaviour only
}

/**
 * parseWebhookEvent
 *
 * Extracts a normalised WebhookEvent from the provider's raw payload.
 * Currently returns a mock event directly from the payload fields.
 *
 * TODO: Map the real provider payload shape to WebhookEvent.
 *       Validate required fields; throw on malformed payloads.
 */
export function parseWebhookEvent(payload: Record<string, unknown>): WebhookEvent {
  // TODO: Map provider-specific payload structure.
  //       e.g. for Paystack: payload.data.reference, payload.data.amount, etc.
  return {
    reference: String(payload.reference ?? ""),
    amount: Number(payload.amount ?? 0),
    providerAccountRef: String(payload.providerAccountRef ?? ""),
  };
}
