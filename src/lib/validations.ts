import { z } from "zod";
import { normalizePhone } from "./phone";

export const customerSchema = z.object({
  fullName: z.string().min(1, "Name required"),
  phone: z.string().min(1, "Phone required"),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().optional(),
  bvn: z.string().optional(),
  idType: z.string().optional(),
  idNumber: z.string().optional(),
  documentPath: z.string().optional(),
  assignedStaffId: z.string().optional().nullable(),
});

export const guarantorSchema = z.object({
  fullName: z.string().min(1, "Name required"),
  phone: z.string().min(1, "Phone required"),
  relationship: z.string().optional(),
  address: z.string().optional(),
  documentPath: z.string().optional(),
});

export const loanSchema = z.object({
  customerId: z.string().min(1),
  guarantorId: z.string().min(1),
  principal: z.number().int().positive(),
  interestRatePercent: z.number().int().min(0),
  startDate: z.string(),
  endDate: z.string(),
}).refine((d) => new Date(d.endDate) >= new Date(d.startDate), {
  message: "End date must be after start date",
  path: ["endDate"],
});

/** Bulk reassign: JSON `null` unassigns; non-empty string is target staff id. Omitted, `""`, or wrong type fails. */
export const reassignCustomersSchema = z.object({
  assigneeId: z.union([z.string().min(1), z.null()]),
});

export const paymentSchema = z.object({
  amount: z.number().int().positive(),
  paymentDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid payment date")
    .refine((value) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }, "Invalid payment date")
    .refine((value) => {
      const today = new Date().toISOString().slice(0, 10);
      return value <= today;
    }, "Payment date cannot be in the future"),
});

export function withPhoneNormalized<T extends { phone: string }>(data: T) {
  return { ...data, phoneNormalized: normalizePhone(data.phone) };
}
