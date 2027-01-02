// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0
import postcss from "postcss";
import type { AtRule, Container, Document, Rule } from "postcss";
import selectorParser from "postcss-selector-parser";
import { readDocumentStart } from "./read-document-start.js";

/**
 * One assembly's stylesheet for its own shadow root, where the shadow boundary already does
 * the scoping: selectors are left as written, except that what names the envelope in the scoped
 * sheet names it here too, as the shadow root sees it, `:host`: a `:scope`, and a selector that
 * starts at the document (`:root`, `html`, `body`), which is outside the root and would match
 * nothing. Inside `@scope`, `:scope` keeps the meaning `@scope` gives it.
 */
export function shadowCss(css: string, from: string): string {
  const host = () => selectorParser.pseudo({ value: ":host" });
  const transform = (inScope: boolean, nested: boolean) =>
    selectorParser((selectors) => {
      selectors.each((selector) => {
        const first = selector.first as selectorParser.Node | undefined;
        if (!nested && first?.value?.toLowerCase() !== ":host") readDocumentStart(selector, host);
      });
      if (inScope) return;
      selectors.walkPseudos((pseudo) => {
        if (pseudo.value === ":scope") pseudo.value = ":host";
      });
    });
  const root = postcss.parse(css, { from });
  root.walkRules((rule: Rule) => {
    let inScope = false;
    let nested = false;
    for (
      let parent: Container | Document | undefined = rule.parent;
      parent !== undefined;
      parent = parent.parent
    ) {
      if (parent.type === "rule") nested = true;
      if (parent.type === "atrule" && (parent as AtRule).name.toLowerCase() === "scope") {
        inScope = true;
      }
    }
    rule.selector = transform(inScope, nested).processSync(rule.selector);
  });
  return root.toString();
}
