type PaymentSummary = {
  amount: number;
  status: string;
};

type LoanWithPayments = {
  totalRepayable: number;
  totalDueAmount: number | null;
  payments?: PaymentSummary[];
};

export function getLoanTotals(
  loan: LoanWithPayments,
  payments?: PaymentSummary[]
): { totalDue: number; approvedPaid: number; balance: number } {
  const totalDue = loan.totalDueAmount ?? loan.totalRepayable;
  const list = payments ?? loan.payments ?? [];
  const approvedPaid = list
    .filter((p) => p.status === "APPROVED")
    .reduce((sum, p) => sum + p.amount, 0);
  const balance = totalDue - approvedPaid;
  return { totalDue, approvedPaid, balance };
}
