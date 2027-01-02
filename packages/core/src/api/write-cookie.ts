// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0
import type { CookieOptions } from "./cookie-options.js";

const SAME_SITE = { strict: "Strict", lax: "Lax", none: "None" } as const;

// What a name may be (RFC 6265 section 4.1.1), read as browsers do: printable, and nothing that
// ends it or the cookie.
const NAME = /^[!-:<>-~]+$/;

const attribute = (name: string, text: string): string => {
  if (/[;\r\n]/.test(text)) throw new Error(`A cookie's ${name} may not hold ";" or a line break`);
  return `${name}=${text}`;
};

/**
 * One `Set-Cookie` header value (RFC 6265 section 4.1.1): `name=value`, then the attributes
 * given, in that section's order and `SameSite` last. The value is percent-encoded, which
 * `readCookies` undoes; the name is sent as written, and one no cookie can have is refused.
 */
export function writeCookie(name: string, cookie: CookieOptions): string {
  if (!NAME.test(name)) throw new Error(`A cookie may not be named "${name}"`);
  const parts = [`${name}=${encodeURIComponent(cookie.value)}`];
  if (cookie.path !== undefined) parts.push(attribute("Path", cookie.path));
  if (cookie.domain !== undefined) parts.push(attribute("Domain", cookie.domain));
  if (cookie.maxAge !== undefined) parts.push(`Max-Age=${Math.trunc(cookie.maxAge)}`);
  if (cookie.expires !== undefined) parts.push(`Expires=${cookie.expires.toUTCString()}`);
  if (cookie.secure === true) parts.push("Secure");
  if (cookie.httpOnly === true) parts.push("HttpOnly");
  if (cookie.sameSite !== undefined) parts.push(`SameSite=${SAME_SITE[cookie.sameSite]}`);
  return parts.join("; ");
}
