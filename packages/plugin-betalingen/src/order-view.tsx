"use client";

import { useEffect, useState } from "react";
import type { PluginCall } from "@imprint/runtime-admin";
import type { OrderView, SingleTicketView } from "./actions";
import { textsIn, type Texts } from "./messages";

/** The secret from the address; the pages themselves are the same for everyone and prerender. */
const tokenOf = () => new URLSearchParams(window.location.search).get("token") ?? "";

function Facts({ t, facts }: { t: Texts; facts: { when: string; place: string; ref: string } }) {
  const rows = [
    [t.when, facts.when],
    [t.where, facts.place],
    [t.number, facts.ref],
  ].filter(([, v]) => v);
  return (
    <dl className="mt-4 grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="font-semibold">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const TestNote = ({ t }: { t: Texts }) => <p className="mt-4 rounded-md border border-line bg-surface px-3 py-2 text-sm">{t.test}</p>;

/** Where the buyer comes back after paying, and what the mail links to. Asks until the payment is decided. */
export function OrderPage({ call, locale }: { call?: PluginCall; locale: string }) {
  const t = textsIn(locale);
  const [order, setOrder] = useState<OrderView | null | undefined>(undefined);

  useEffect(() => {
    if (!call) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let live = true;
    let asked = 0;
    const ask = async () => {
      const got = (await call("betalingen", "status", tokenOf()).catch(() => undefined)) as OrderView | null | undefined;
      if (!live) return;
      if (got !== undefined) setOrder(got);
      asked++;
      // Quickly at first, then slower; after about half an hour the visitor can reload.
      if ((got === undefined || got?.status === "pending") && asked < 150) timer = setTimeout(ask, asked < 20 ? 3_000 : 15_000);
    };
    void ask();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [call]);

  if (order === undefined) return <p className="text-muted">{t.loading}</p>;
  if (order === null) return <p>{t.unknown}</p>;
  if (order.status === "pending")
    return (
      <div role="status">
        <h1 className="text-3xl font-semibold tracking-tight">{t.pendingTitle}</h1>
        <p>{t.pending}</p>
        {order.checkoutUrl && (
          <p className="mt-4">
            {t.notYet}{" "}
            <a href={order.checkoutUrl} className="font-semibold text-accent underline">
              {t.resume}
            </a>
          </p>
        )}
      </div>
    );
  if (order.status !== "paid")
    return (
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{t.stopped[order.status]}</h1>
        <p>{t.notPaid}</p>
        {order.href && (
          <p className="mt-4">
            <a href={order.href} className="font-semibold text-accent underline">
              {t.again}: {order.title}
            </a>
          </p>
        )}
      </div>
    );
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">{t.paidTitle}</h1>
      <p>
        {order.mailedTo && `${t.mailed(order.mailedTo)} `}
        {t.keepPage}
      </p>
      {order.test && <TestNote t={t} />}
      <h2 className="mt-8 text-2xl font-semibold tracking-tight">{order.title}</h2>
      <Facts t={t} facts={order} />
      <p className="mt-6">{t.showCode}</p>
      <ul className="mt-4 grid gap-5 sm:grid-cols-2">
        {order.tickets.map((ticket, i) => (
          <li key={ticket.url} className="break-inside-avoid rounded-md border border-line p-5 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- a data: address made for this order */}
            <img src={ticket.qr} alt={`${t.qrAlt} (${i + 1})`} width={240} height={240} className="mx-auto" />
            <p className="mt-2 font-semibold">{ticket.name}</p>
            <p className="text-sm text-muted">
              {t.ticket} {i + 1} / {order.tickets.length}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One ticket: what its QR code opens. */
export function TicketPage({ call, locale }: { call?: PluginCall; locale: string }) {
  const t = textsIn(locale);
  const [ticket, setTicket] = useState<SingleTicketView | null | undefined>(undefined);
  useEffect(() => {
    if (!call) return;
    let live = true;
    call("betalingen", "ticket", tokenOf()).then(
      (got) => live && setTicket(got as SingleTicketView | null),
      () => live && setTicket(null)
    );
    return () => {
      live = false;
    };
  }, [call]);
  if (ticket === undefined) return <p className="text-muted">{t.loading}</p>;
  if (ticket === null) return <p>{t.unknown}</p>;
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">{ticket.title}</h1>
      {ticket.test ? <TestNote t={t} /> : <p className="font-semibold">{t.valid}</p>}
      <p className="mt-4">
        <strong>{ticket.name}</strong> · {t.onName} {ticket.buyer}
      </p>
      <Facts t={t} facts={ticket} />
      {/* eslint-disable-next-line @next/next/no-img-element -- a data: address made for this ticket */}
      <img src={ticket.qr} alt={t.qrAlt} width={280} height={280} className="mt-6" />
    </div>
  );
}
