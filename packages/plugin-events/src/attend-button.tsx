"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { messagesFor } from "@imprint/content-core/messages";
import type { PluginCall } from "@imprint/runtime-admin";
import type { AttendanceStatus } from "@imprint/content-core/user-store";
import type { ActionResult, AttendStatus } from "./actions";
import { eventHref } from "./href";
import { EVENTS_LOCALE, messages } from "./messages";

const CHOICES: AttendanceStatus[] = ["attending", "maybe", "not"];

/**
 * Komt / misschien / komt niet, on a prerendered event page: who is looking
 * is asked in the browser (the `status` action), so the HTML is the same for
 * everyone. The privacy text stands with the buttons; choosing is agreeing.
 */
export function AttendButton({
  slug,
  call,
  loginHref,
  organizer,
  locale = EVENTS_LOCALE,
}: {
  slug: string;
  call?: PluginCall;
  loginHref: string;
  organizer: string;
  locale?: string;
}) {
  const t = messagesFor(messages, locale);
  const [state, setState] = useState<AttendStatus | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!call) return;
    setState((await call("events", "status", slug)) as AttendStatus | null);
  }, [call, slug]);

  useEffect(() => {
    refresh().catch(() => setState(null));
  }, [refresh]);

  const answer = async (choice: AttendanceStatus | "withdraw") => {
    if (!call) return;
    setBusy(true);
    setError(null);
    const result = (choice === "withdraw"
      ? await call("events", "withdraw", slug)
      : await call("events", "attend", slug, choice)) as ActionResult;
    if (!result.ok) setError(result.code ? t.errors[result.code] : (result.error ?? t.failed));
    await refresh();
    setBusy(false);
  };

  if (!call || state === undefined) return <p className="text-sm text-muted">{t.loading}</p>;
  if (state === null || !state.open) return null;

  const tally = (
    <p className="text-sm text-muted">
      {t.attending(state.counts.attending)}
      {state.counts.maybe > 0 && ` · ${t.maybe(state.counts.maybe)}`}
      {state.full && ` · ${t.full}`}
    </p>
  );

  if (!state.signedIn) {
    return (
      <div className="space-y-2">
        {tally}
        <Link href={loginHref} className="inline-block rounded-md bg-accent px-4 py-2 text-sm font-semibold text-background hover:bg-accent-strong">
          {t.login}
        </Link>
      </div>
    );
  }
  if (!state.verified) {
    return (
      <div className="space-y-2">
        {tally}
        <p className="text-sm text-muted">
          <Link href="/account" className="underline">
            {t.verifyFirst}
          </Link>
        </p>
      </div>
    );
  }

  const base = "rounded-md border px-4 py-2 text-sm font-semibold disabled:opacity-60";
  const chosen = "border-accent bg-accent text-background";
  const plain = "border-line bg-background hover:bg-surface";
  return (
    <div className="space-y-3">
      {tally}
      <div className="flex flex-wrap gap-2">
        {CHOICES.map((choice) => (
          <button
            key={choice}
            type="button"
            disabled={busy || (choice === "attending" && state.full && state.mine !== "attending")}
            onClick={() => answer(choice)}
            className={`${base} ${state.mine === choice ? chosen : plain}`}
            aria-pressed={state.mine === choice}
          >
            {t.answers[choice]}
          </button>
        ))}
        {state.mine && (
          <button type="button" disabled={busy} onClick={() => answer("withdraw")} className="text-sm text-muted underline-offset-2 hover:underline">
            {t.withdraw}
          </button>
        )}
      </div>
      {state.canManage && (
        <p className="text-sm">
          <Link href={`${eventHref(slug)}/attendees`} className="text-accent underline">
            {t.viewAttendees}
          </Link>
        </p>
      )}
      {error && <p className="text-sm text-red-700">{error}</p>}
      <p className="text-xs text-muted">{t.consent(organizer)}</p>
    </div>
  );
}
