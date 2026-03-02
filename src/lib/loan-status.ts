import type { LoanStatus } from "./schema-types";

const VALID_TRANSITIONS: Record<LoanStatus, LoanStatus[]> = {
  PENDING: ["APPROVED", "REJECTED"],
  APPROVED: ["ACTIVE"],
  ACTIVE: ["COMPLETED"],
  COMPLETED: [],
  REJECTED: [],
};

export function canTransition(from: LoanStatus, to: LoanStatus): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}
