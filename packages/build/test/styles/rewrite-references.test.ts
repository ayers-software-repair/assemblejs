// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { rewriteReferences } from "@asmjs/build";

const named = (value: string): string => rewriteReferences(value, (reference) => `<${reference}>`);

describe("the files a CSS value names, answered anew", () => {
  it("is each url(), by the name a browser reads, in the quotes it was written in", () => {
    expect(named("url(a.png), url( \"b.png\" ), URL('c.png')")).toBe(
      "url(<a.png>), url(\"<b.png>\"), url('<c.png>')",
    );
    expect(named("url(my\\\\ bg.png)".replaceAll("\\\\", "\\"))).toBe("url(<my bg.png>)");
    expect(named('url("\\61 .png")')).toBe('url("<a.png>")');
  });

  // Each was passed over in silence, and the built sheet named a file that was not there.
  it("is one whose name holds a quote or a bracket, and a string of image-set()", () => {
    expect(named('url("it\'s.png")')).toBe('url("<it\'s.png>")');
    expect(named('url("cat (1).png")')).toBe('url("<cat (1).png>")');
    expect(named('image-set("a.png" type("image/png") 1x, url(b.png) 2x)')).toBe(
      'image-set("<a.png>" type("image/png") 1x, url(<b.png>) 2x)',
    );
  });

  it("is by a percent-decoded path, apart from the query and the fragment after it", () => {
    const given: string[] = [];
    rewriteReferences("url(my%20bg.png?v=1#x) url(c%23d.png) url(50%.png)", (...reference) => {
      given.push(reference.join(" | "));
      return undefined;
    });
    expect(given).toEqual(["my bg.png | ?v=1#x", "c#d.png | ", "50%.png | "]);
  });

  it("is nothing else the value says", () => {
    for (const value of [
      '"a.png"',
      "/* url(a.png) */ red",
      'attr(x, "a.png")',
      "url(data:image/png;base64,AAAA)",
      "url(/a.png) url(https://x.example/a.png) url(#a)",
      `url(data:image/svg+xml;utf8,<svg xmlns='x'></svg>)`,
    ]) {
      expect(named(value), value).toBe(value);
    }
    const long = `url(data:image/png;base64,${"A".repeat(4_000_000)})`;
    expect(named(long) === long).toBe(true);
  });

  it("leaves one it is given nothing for as written", () => {
    expect(rewriteReferences("url( a.png )", () => undefined)).toBe("url( a.png )");
  });
});
