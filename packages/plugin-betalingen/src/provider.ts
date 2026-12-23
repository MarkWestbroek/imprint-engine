/**
 * What the plugin needs from a payment service, and no more, so that another
 * one (Stripe) fits behind it. Refunding comes with step 3.
 */
export type PaymentStatus = "open" | "paid" | "canceled" | "expired" | "failed";

export type Payment = {
  id: string;
  status: PaymentStatus;
  amountCents: number;
  currency: string;
  test: boolean;
  /** As we gave them when creating it: which site and which order. */
  site: string;
  ref: string;
};

export type NewPayment = {
  amountCents: number;
  description: string;
  site: string;
  ref: string;
  locale: string;
  returnUrl: string;
  /** Absent on an address the service cannot reach (localhost). */
  webhookUrl?: string;
};

export interface PaymentProvider {
  name: string;
  /** No real money moves. */
  test: boolean;
  create(payment: NewPayment): Promise<{ id: string; checkoutUrl: string }>;
  /** The payment as the service knows it now; null when it does not know the id. */
  get(id: string): Promise<Payment | null>;
}
