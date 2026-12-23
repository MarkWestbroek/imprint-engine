import type { NewPayment, Payment, PaymentProvider, PaymentStatus } from "../src/provider";

/** A stand-in for Mollie: payments that become what the test says. */
export class FakeProvider implements PaymentProvider {
  name = "fake";
  test = true;
  down = false;
  asked = 0;
  payments = new Map<string, Payment>();
  made: NewPayment[] = [];
  async create(p: NewPayment) {
    if (this.down) throw new Error("down");
    this.made.push(p);
    const id = `tr_${this.payments.size + 1}${Math.random().toString(36).slice(2, 8)}`;
    this.payments.set(id, { id, status: "open", amountCents: p.amountCents, currency: "EUR", test: this.test, site: p.site, ref: p.ref });
    return { id, checkoutUrl: `https://pay.example/${id}` };
  }
  async get(id: string) {
    this.asked++;
    if (this.down) throw new Error("down");
    const p = this.payments.get(id);
    return p ? { ...p } : null;
  }
  idOf(ref: string) {
    return [...this.payments.values()].find((p) => p.ref === ref)!.id;
  }
  become(ref: string, status: PaymentStatus) {
    const id = this.idOf(ref);
    this.payments.get(id)!.status = status;
    return id;
  }
}
