"use client";

import { useState } from "react";
import type { PluginCall } from "@imprint/runtime-admin";

/** Removes one offer for good, after asking. */
export function RemoveOffer({ id, label, call }: { id: number; label: string; call: PluginCall }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      className="text-xs text-muted underline underline-offset-2 hover:text-foreground disabled:opacity-50"
      onClick={async () => {
        if (!window.confirm(`Remove the offer "${label}" for good? This cannot be undone.`)) return;
        setBusy(true);
        await call("locaties", "remove", id).catch(() => null);
        window.location.reload();
      }}
    >
      Remove
    </button>
  );
}
