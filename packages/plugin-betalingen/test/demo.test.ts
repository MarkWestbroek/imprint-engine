import assert from "node:assert/strict";
import { test } from "node:test";
import type { AdminContext } from "@imprint/runtime-admin";
import { betalingenPlugin } from "../src/index";
import { FakeProvider } from "./fake-provider";

type Offer = (admin: AdminContext, kind: string, item: string) => Promise<{ types: unknown[] } | null>;
const offerOf = (plugin: ReturnType<typeof betalingenPlugin>) => plugin.actions!.offer as unknown as Offer;

test("the trial purchase exists with a test key only", async () => {
  const closed = { imprint: { id: "x", mail: {}, pluginDatabase: () => ({ dialect: "postgres", db: { select: () => ({ from: () => ({ innerJoin: () => ({ where: () => ({ groupBy: async () => [] }) }) }) }) } }) } } as unknown as AdminContext;
  const provider = new FakeProvider();
  const offer = (test: boolean) => {
    provider.test = test;
    return offerOf(betalingenPlugin({ provider, sources: [] }))(closed, "demo", "demo");
  };
  assert.equal((await offer(true))!.types.length, 2);
  assert.equal(await offer(false), null);
  assert.equal(await offerOf(betalingenPlugin({ sources: [] }))(closed, "demo", "demo"), null);
});
