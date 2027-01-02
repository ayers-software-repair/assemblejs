// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { shadowCss } from "@asmjs/build";

describe("an assembly's stylesheet for its own shadow root", () => {
  it("leaves selectors as written, because the shadow boundary is the scope", () => {
    expect(shadowCss(".title, p > a { color: red }", "x.css")).toBe(".title, p > a { color: red }");
  });

  it("names the envelope as the shadow root sees it", () => {
    expect(shadowCss(":scope { display: block } :scope .a { margin: 0 }", "x.css")).toBe(
      ":host { display: block } :host .a { margin: 0 }",
    );
  });

  // The scoped sheet read these as the envelope and this one left them, where the document is
  // outside the root: an assembly lost those styles the day it opted into a shadow root.
  it("reads a selector that starts at the document as the envelope, as the scoped sheet does", () => {
    for (const start of [":root", "html", "body", "BODY", "html body", ":host"]) {
      expect(shadowCss(`${start} { margin: 0 }`, "x.css"), start).toBe(":host { margin: 0 }");
    }
    expect(shadowCss("body > .a, .b { margin: 0 }", "x.css")).toBe(":host > .a, .b { margin: 0 }");
    expect(shadowCss("@media print { html { margin: 0 } }", "x.css")).toBe(
      "@media print { :host { margin: 0 } }",
    );
    expect(shadowCss(":host(.on) .a { margin: 0 }", "x.css")).toBe(":host(.on) .a { margin: 0 }");
  });

  it("leaves @scope's own :scope to @scope, as the scoped sheet does", () => {
    const css = "@scope (.card) { :scope { color: red } }";
    expect(shadowCss(css, "x.css")).toBe(css);
  });
});
