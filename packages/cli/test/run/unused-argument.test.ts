// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0
import type { Io } from "@asmjs/build";
import { describe, expect, it } from "vitest";
import { readArguments, run, unusedArgument } from "@asmjs/cli";

const unused = (line: string) => {
  const { positional, flags } = readArguments(line.split(" "));
  return unusedArgument(positional, flags);
};

describe("what a command is given and does not use", () => {
  it("is refused before anything is written or built", () => {
    for (const line of ["new my shop", "add assembly cart basket", "add agents cart"]) {
      const written: string[] = [];
      const errors: string[] = [];
      const io: Io = {
        write: (path) => void written.push(path),
        exists: () => false,
        remove: () => undefined,
        log: () => undefined,
        error: (text) => errors.push(text),
      };
      expect(run(line.split(" "), io)).toBe(2);
      expect(written).toEqual([]);
      expect(errors).toEqual([unused(line)]);
    }
  });

  it("is named, with the flag that says where to work for a command that takes no word", () => {
    expect(unused("new my shop")).toBe('new takes one directory and does not use "shop"');
    expect(unused("add assembly cart basket")).toMatch(/one name and does not use "basket"/);
    for (const command of ["dev", "build", "check", "perf", "deploy", "add agents"]) {
      expect(unused(`${command} ../shop`)).toMatch(/does not use "\.\.\/shop": .* use --cwd/);
    }
  });

  it("includes a renderer given to a command that writes no assembly", () => {
    expect(unused("new shop --renderer react")).toMatch(/new does not use --renderer/);
    expect(unused("add assembly cart --renderer react")).toBeUndefined();
  });

  it("is nothing on a command written right, and on one that run refuses by itself", () => {
    for (const line of ["new shop", "build --cwd shop", "add agents", "add page x", "nonsense x"]) {
      expect(unused(line)).toBeUndefined();
    }
  });
});
