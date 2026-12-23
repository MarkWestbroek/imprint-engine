import type { MailMessage } from "@imprint/extension-api";
import { textsIn } from "./messages";
import { formatMoney } from "./money";
import type { Order, OrderLine } from "./store";

/** The confirmation: what was bought, when and where, the tickets as attached QR codes, and the way back to the order page. */
export function ticketsMail(o: { site: string; order: Order; lines: OrderLine[]; when: string; place: string; orderUrl: string; qr: Buffer[] }): MailMessage {
  const t = textsIn(o.order.locale);
  return {
    to: o.order.buyerEmail,
    subject: t.mailSubject(o.order.title),
    text: [
      t.mailHello(o.order.buyerName),
      "",
      t.mailThanks(o.order.title),
      ...(o.order.test ? ["", t.test] : []),
      "",
      ...(o.when ? [`${t.when}: ${o.when}`] : []),
      ...(o.place ? [`${t.where}: ${o.place}`] : []),
      `${t.number}: ${o.order.ref}`,
      "",
      ...o.lines.map((l) => `${l.quantity} × ${l.name}: ${l.unitCents ? formatMoney(l.unitCents * l.quantity, o.order.locale) : t.free}`),
      `${t.total}: ${formatMoney(o.order.totalCents, o.order.locale)}`,
      "",
      t.mailTickets(o.qr.length),
      t.mailPage,
      o.orderUrl,
      "",
      o.site,
    ].join("\n"),
    attachments: o.qr.map((content, i) => ({ filename: `ticket-${o.order.ref}-${i + 1}.png`, content, contentType: "image/png" })),
  };
}
