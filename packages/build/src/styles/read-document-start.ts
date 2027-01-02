// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0
import selectorParser from "postcss-selector-parser";

// What names the whole document, or the shadow host, where an author wrote it; in an assembly's
// sheet the nearest thing to either is the assembly's own envelope.
const DOCUMENT_TAGS = new Set(["html", "body"]);

/**
 * Rewrites a selector that starts at the document or the shadow host so it starts at the
 * envelope, and answers whether it did, so the caller does not scope it a second time.
 */
export function readDocumentStart(
  selector: selectorParser.Selector,
  envelope: () => selectorParser.Tag | selectorParser.Pseudo,
): boolean {
  const nodes = selector.nodes;
  const first = nodes[0];
  if (first === undefined) return false;
  const end = (from: number): number => {
    const at = nodes.findIndex((node, index) => index >= from && node.type === "combinator");
    return at === -1 ? nodes.length : at;
  };
  const lower = first.value?.toLowerCase() ?? "";
  if (first.type === "pseudo" && lower === ":host") {
    const replacement = envelope();
    replacement.spaces.before = first.spaces.before;
    const inner = first.nodes[0]?.nodes.map((node) => node.clone()) ?? [];
    first.replaceWith(replacement);
    let after: selectorParser.Node = replacement;
    for (const node of inner) {
      selector.insertAfter(after, node);
      after = node;
    }
    return true;
  }
  const documentNode =
    (first.type === "tag" && DOCUMENT_TAGS.has(lower)) ||
    (first.type === "pseudo" && lower === ":root" && first.nodes.length === 0);
  if (!documentNode) return false;
  const compound = end(0);
  // `html body` is the document as much as `html` is.
  const combinator = nodes[compound];
  const next = nodes[compound + 1];
  const kind = combinator?.type === "combinator" ? combinator.value.trim() : undefined;
  if (
    lower !== "body" &&
    (kind === "" || kind === ">") &&
    next?.type === "tag" &&
    next.value.toLowerCase() === "body" &&
    end(compound + 1) === compound + 2
  ) {
    next.remove();
    combinator?.remove();
  }
  if (compound === 1) {
    const replacement = envelope();
    replacement.spaces.before = first.spaces.before;
    first.replaceWith(replacement);
    return true;
  }
  const last = nodes[compound - 1];
  if (last === undefined) return false;
  const tag = envelope();
  selector.insertAfter(last, tag);
  selector.insertAfter(last, selectorParser.combinator({ value: " " }));
  return true;
}
