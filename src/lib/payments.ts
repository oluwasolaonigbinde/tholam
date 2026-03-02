type LoanWithPayments = {
  principal: number;
  totalRepayable: number;
  totalDueAmount: number | null;
  endDate: Date;
  dueDate: Date | null;
  payments?: { amount: number; status: string }[];
};

export function getLoanTotals(
  loan: LoanWithPayments,
  payments?: { amount: number; status: string }[]
): { totalDue: number; approvedPaid: number; balance: number } {
  const totalDue = loan.totalDueAmount ?? loan.totalRepayable;
  const list = payments ?? loan.payments ?? [];
  const approvedPaid = list
    .filter((p) => p.status === "APPROVED")
    .reduce((sum, p) => sum + p.amount, 0);
  const balance = totalDue - approvedPaid;
  return { totalDue, approvedPaid, balance };
}
