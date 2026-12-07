"use server";

import * as users from "@imprint/runtime-admin/admin-server";
import { admin } from "@/lib/admin";
import { DEMO_ADMIN } from "@/lib/demo";

/** Tokens and a password of your own only for the demo's admin: the rest signs in through /probeer. */
async function demoAdmin(): Promise<boolean> {
  return (await admin.auth.getSession())?.name === DEMO_ADMIN;
}
const NOT_HERE = "Niet in de demo: hier log je in via /probeer, zonder wachtwoord of token.";

/** Same shape as the package's UserActionResult (a re-export trips the "use server" scanner). */
export type UserActionResult = { ok: boolean; error?: string; message?: string };

// One-line wrappers around the shared admin's user actions; see app/admin/actions.ts.
export async function createUserAction(prev: UserActionResult | null, formData: FormData): Promise<UserActionResult> {
  return users.createUser(admin, prev, formData);
}

export async function resetPasswordAction(prev: UserActionResult | null, formData: FormData): Promise<UserActionResult> {
  return users.resetPassword(admin, prev, formData);
}

export async function setRoleAction(prev: UserActionResult | null, formData: FormData): Promise<UserActionResult> {
  return users.setRole(admin, prev, formData);
}

export async function deleteUserAction(prev: UserActionResult | null, formData: FormData): Promise<UserActionResult> {
  return users.deleteUser(admin, prev, formData);
}

/** Personal API tokens (the media API). */
export type TokenActionResult = { ok: boolean; error?: string; token?: string };

export async function createTokenAction(prev: TokenActionResult | null, formData: FormData): Promise<TokenActionResult> {
  if (!(await demoAdmin())) return { ok: false, error: NOT_HERE };
  return users.createToken(admin, prev, formData);
}

export async function revokeTokenAction(prev: TokenActionResult | null, formData: FormData): Promise<TokenActionResult> {
  return users.revokeToken(admin, prev, formData);
}

export async function changeOwnPasswordAction(prev: UserActionResult | null, formData: FormData): Promise<UserActionResult> {
  if (!(await demoAdmin())) return { ok: false, error: NOT_HERE };
  return users.changeOwnPassword(admin, prev, formData);
}
