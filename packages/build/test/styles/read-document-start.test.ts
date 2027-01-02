// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0
import selectorParser from "postcss-selector-parser";
import { describe, expect, it } from "vitest";
import { readDocumentStart } from "@asmjs/build";

const read = (selector: string): readonly [boolean, string] => {
  let found = false;
  const written = selectorParser((selectors) => {
    found = readDocumentStart(selectors.first, () => selectorParser.tag({ value: "envelope" }));
  }).processSync(selector);
  return [found, written];
};

describe("a selector that starts at the document", () => {
  it("starts at the envelope instead, whichever name the envelope goes by", () => {
    expect(read("html body > .a")).toEqual([true, "envelope > .a"]);
    expect(read(":root")).toEqual([true, "envelope"]);
  });

  it("holds the envelope inside a condition on the document", () => {
    expect(read("html.dark .a")).toEqual([true, "html.dark envelope .a"]);
  });

  it("is told from one that starts anywhere else, which is left as written", () => {
    expect(read(".a :root")).toEqual([false, ".a :root"]);
  });
});
