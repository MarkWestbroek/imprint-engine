import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogLocales } from "@imprint/content-core/messages";
import { ticketsMail } from "../src/mail";
import { paymentTexts, textsIn } from "../src/messages";
import type { Order } from "../src/store";

const order = { ref: "ABCD2345", title: "Evening", locale: "en", buyerName: "Anna", buyerEmail: "anna@example.org", totalCents: 5000, test: false } as Order;

test("the mail says what was bought, in every language, with a QR code per ticket", () => {
  assert.deepEqual(catalogLocales(paymentTexts), ["en", "nl", "fr", "de", "bg", "es", "pl"]);
  for (const locale of catalogLocales(paymentTexts)) {
    const mail = ticketsMail({
      site: "Veda Tour",
      order: { ...order, locale },
      lines: [{ code: "regular", name: "Regular", unitCents: 2500, quantity: 2 }],
      when: "Saturday",
      place: "Cologne",
      orderUrl: "https://vedatour.org/tickets/order?token=x",
      qr: [Buffer.from("a"), Buffer.from("b")],
    });
    for (const part of ["ABCD2345", "2 × Regular", "Saturday", "Cologne", "https://vedatour.org/tickets/order?token=x", "50"]) assert.ok(mail.text.includes(part), `${locale}: ${part}`);
    assert.ok(!mail.text.includes(textsIn(locale).test));
    assert.deepEqual(mail.attachments!.map((a) => a.filename), ["ticket-ABCD2345-1.png", "ticket-ABCD2345-2.png"]);
    assert.ok(mail.subject.includes("Evening"));
  }
});
