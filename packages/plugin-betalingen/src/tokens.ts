import { randomBytes, randomInt } from "node:crypto";

/** A secret of 128 bits, 22 base64url characters: opens an order, or is a ticket. */
export const newToken = (): string => randomBytes(16).toString("base64url");

export const isToken = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{22}$/.test(value);

/** An order number to read out loud: no 0/O, 1/I. */
const LETTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export const newRef = (): string => Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
