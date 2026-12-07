"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import * as members from "@imprint/runtime-admin/admin-server";
import { admin, auth } from "@/lib/admin";
import { imprint } from "@/lib/content";
import { DEMO_MEMBERS, PLAYGROUND, VISITOR_PREFIX, VISITORS_PER_IP_PER_HOUR, VISITORS_PER_NIGHT, rateLimiter } from "@/lib/demo";

/**
 * Signing in on the demo (docs/design/editor-demo.md): no passwords to know.
 * A member button sets a fresh random password on that demo member and signs
 * in with it; the studio button makes a throwaway editor. Registration,
 * password reset and mail do not exist here.
 */

const perIp = rateLimiter(VISITORS_PER_IP_PER_HOUR, 3600_000);
const secret = () => randomBytes(24).toString("base64url");

export async function memberLoginAction(formData: FormData): Promise<void> {
  const users = imprint.users;
  const name = String(formData.get("member") ?? "");
  if (!users || !DEMO_MEMBERS.some((m) => m.name === name)) redirect("/probeer?fout=1");
  const password = secret();
  await users.setPassword(name, password);
  if (!(await auth.signIn(name, password))) redirect("/probeer?fout=1");
  redirect("/groups");
}

export async function visitorLoginAction(): Promise<void> {
  const users = imprint.users;
  if (!users) redirect("/probeer?fout=1");
  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0]!.trim() || "local";
  if (!perIp(ip)) redirect("/probeer?fout=druk");
  const visitors = (await users.list()).filter((u) => u.name.startsWith(VISITOR_PREFIX)).length;
  if (visitors >= VISITORS_PER_NIGHT) redirect("/probeer?fout=druk");
  const name = `${VISITOR_PREFIX}${randomBytes(3).toString("hex")}`;
  const password = secret();
  await users.create(name, password, "editor");
  await auth.signIn(name, password);
  redirect(`/admin/page/edit/${PLAYGROUND}`);
}

export async function logoutAction(): Promise<void> {
  return members.signOutMember(admin, "/");
}
