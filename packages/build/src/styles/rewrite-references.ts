// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

const STRING = String.raw`"[^"\\]*(?:\\[^][^"\\]*)*"|'[^'\\]*(?:\\[^][^'\\]*)*'`;
// A comment, a url(), a string, a function or its end.
const TOKEN = new RegExp(
  String.raw`/\*[^]*?\*/|url\(\s*(${STRING}|[^\s"'()\\]*(?:\\[^][^\s"'()\\]*)*)\s*\)|(${STRING})|([-\w]*)\(|\)`,
  "gi",
);

/**
 * A CSS value with each file it names beside the stylesheet, in a `url()` or a string of
 * `image-set()`, named as `answer` says, if it does. `answer` is given the decoded path, then
 * the query and fragment.
 */
export function rewriteReferences(
  value: string,
  answer: (path: string, after: string) => string | undefined,
): string {
  const inside: string[] = [];
  return value.replace(TOKEN, (whole, url?: string, string?: string, name?: string) => {
    if (name !== undefined) inside.push(name);
    else if (whole === ")") inside.pop();
    const set = /^(-webkit-)?image-set$/i.test(inside.at(-1) ?? "");
    const written = url ?? (set ? string : "") ?? "";
    const quote = /^["']/.exec(written)?.[0] ?? "";
    const reference = written
      .slice(quote.length, -quote.length || undefined)
      .replace(/\\(?:([0-9a-f]{1,6})\s?|([^]))/gi, (_, hex?: string, character = "") =>
        hex === undefined ? character : String.fromCodePoint(parseInt(hex, 16) % 0x110000),
      )
      .trim();
    if (reference === "" || /^([a-z][a-z0-9+.-]*:|\/|#)/i.test(reference)) return whole;
    const [path = "", after = ""] = /^([^?#]*)([^]*)$/.exec(reference)?.slice(1) ?? [];
    const file = answer(decoded(path), after);
    if (file === undefined) return whole;
    return url === undefined ? quote + file + quote : `url(${quote}${file}${quote})`;
  });
}

// A path that does not percent-decode is as written.
function decoded(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}
