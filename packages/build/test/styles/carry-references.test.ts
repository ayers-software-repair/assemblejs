// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { OutsideRootError, carryReferences, realIo } from "@asmjs/build";
import { linkedProject } from "../fixtures/linked-project.js";

describe("carrying the files a stylesheet names into the build", () => {
  it("copies each one, named by its content, and points the sheet at where it is served", () => {
    const root = mkdtempSync(join(tmpdir(), "carry-"));
    writeFileSync(join(root, "bg.png"), "pixels");
    const css = carryReferences(
      ".a { background: url(./bg.png) no-repeat } .b { mask: url('bg.png#m') } .c { background: url(/x.png) }",
      join(root, "cart.css"),
      root,
      root,
      realIo,
    );
    const served =
      /\/_assemblejs\/assets\/styles\/files\/(bg-[0-9a-f]{8}\.png)/.exec(css)?.[1] ?? "";
    expect(readFileSync(join(root, "dist", "client", "styles", "files", served), "utf8")).toBe(
      "pixels",
    );
    expect(css).toContain(`url(/_assemblejs/assets/styles/files/${served}) no-repeat`);
    expect(css).toContain(`url('/_assemblejs/assets/styles/files/${served}#m')`);
    expect(css).toContain("url(/x.png)");
  });

  it("refuses a file outside the assembly's directory, however the url reaches it", () => {
    const root = mkdtempSync(join(tmpdir(), "carry-"));
    const directory = join(root, "cart");
    mkdirSync(directory);
    writeFileSync(join(root, "secret.txt"), "secret");
    symlinkSync(join(root, "secret.txt"), join(directory, "linked.txt"));
    for (const reference of [
      "../secret.txt",
      "linked.txt",
      "/etc/passwd".replace("/", "../".repeat(30)),
    ]) {
      expect(() =>
        carryReferences(
          `.a { background: url(${reference}) }`,
          join(directory, "cart.css"),
          directory,
          root,
          realIo,
        ),
      ).toThrow(/outside/);
    }
  });

  it("rewrites what names a file alone, leaving the same text elsewhere in the value", () => {
    const root = mkdtempSync(join(tmpdir(), "carry-"));
    writeFileSync(join(root, "a.png"), "pixels");
    const css = carryReferences(
      '.a::after { content: "a.png" url(a.png) } .b { background: image-set("a.png" 1x) }',
      join(root, "cart.css"),
      root,
      root,
      realIo,
    );
    expect(css).toMatch(
      /content: "a\.png" url\(\/_assemblejs\/assets\/styles\/files\/a-[0-9a-f]{8}\.png\)/,
    );
    // image-set() names a file in a string as it does in a url().
    expect(css).toMatch(
      /image-set\("\/_assemblejs\/assets\/styles\/files\/a-[0-9a-f]{8}\.png" 1x\)/,
    );
  });

  it("finds a file by the name its url encodes, and serves it under a plain one", () => {
    const root = mkdtempSync(join(tmpdir(), "carry-"));
    writeFileSync(join(root, "a cat (1).png"), "pixels");
    for (const written of ["a%20cat%20(1).png", "a cat (1).png"]) {
      const css = carryReferences(
        `.a { background: url("${written}?v=1") }`,
        join(root, "cart.css"),
        root,
        root,
        realIo,
      );
      expect(css, written).toMatch(
        /"\/_assemblejs\/assets\/styles\/files\/a-cat-1--[0-9a-f]{8}\.png\?v=1"/,
      );
    }
  });

  it("refuses, unopened, a named file that is a link out of the project", () => {
    const { root } = linkedProject({}, { "a.png": "outside:note.md" });
    expect(() =>
      carryReferences(".a { background: url(a.png) }", join(root, "cart.css"), root, root, realIo),
    ).toThrow(OutsideRootError);
  });
});
