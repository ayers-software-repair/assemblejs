// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0

// How many words each command takes after its own name.
const WORDS: ReadonlyMap<string, number> = new Map([
  ["new", 1],
  ["add assembly", 1],
  ["add agents", 0],
  ["dev", 0],
  ["build", 0],
  ["check", 0],
  ["perf", 0],
  ["deploy", 0],
]);

/**
 * What a command was given and does not use, said as a problem, or undefined when it uses all of
 * it. Kept in silence, it leaves the command doing something other than what was written:
 * `build ../shop` builds the directory it runs in, and `new my shop` writes `my`. A command
 * nobody knows is not judged here; `run` says that itself.
 */
export function unusedArgument(
  positional: readonly string[],
  flags: ReadonlyMap<string, string>,
): string | undefined {
  const own = positional[0] === "add" ? 2 : 1;
  const command = positional.slice(0, own).join(" ");
  const most = WORDS.get(command);
  if (most === undefined) return undefined;
  const extra = positional[own + most];
  if (extra !== undefined) {
    return most === 0
      ? `${command} does not use "${extra}": to work in another directory, use --cwd`
      : `${command} takes one ${command === "new" ? "directory" : "name"} and does not use "${extra}"`;
  }
  if (flags.has("renderer") && command !== "add assembly") {
    return `${command} does not use --renderer: it goes with assemblejs add assembly <name>`;
  }
  return undefined;
}
