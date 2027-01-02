// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0
import { rewriteReferences } from "./rewrite-references.js";

/** The path of every file beside the stylesheet that a CSS value names. */
export function styleReferences(value: string): readonly string[] {
  const found: string[] = [];
  rewriteReferences(value, (path) => {
    found.push(path);
    return undefined;
  });
  return found;
}
