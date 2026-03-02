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

export const paymentSchema = z.object({
  amount: z.number().int().positive(),
  paymentDate: z.string(),
});

export function withPhoneNormalized<T extends { phone: string }>(data: T) {
  return { ...data, phoneNormalized: normalizePhone(data.phone) };
}
