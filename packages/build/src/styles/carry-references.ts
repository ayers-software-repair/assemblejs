// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { ASSET_ROUTE_PREFIX } from "@asmjs/core";
import postcss from "postcss";
import type { Io } from "../io/io.js";
import { insideRoot } from "../root/inside-root.js";
import { insideDirectory } from "./inside-directory.js";
import { rewriteReferences } from "./rewrite-references.js";

/**
 * A stylesheet with every file it names beside it copied into the build and named by the url it
 * is served from, its content's hash in its name. Only a file inside `directory`, the
 * assembly's own, is copied; the build reports any other first, and this refuses it regardless.
 */
export function carryReferences(
  css: string,
  file: string,
  directory: string,
  root: string,
  io: Io,
): string {
  const parsed = postcss.parse(css, { from: file });
  parsed.walkDecls((declaration) => {
    declaration.value = rewriteReferences(declaration.value, (path, after) => {
      // Inside the project first, as every read is, then inside the assembly's own directory,
      // and opened only where it really leads.
      const source = insideRoot(root, resolve(dirname(file), path));
      if (!insideDirectory(directory, source)) {
        throw new Error(`${file} names ${path}, which is outside ${directory}`);
      }
      const bytes = readFileSync(source);
      const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 8);
      // A name that needs no quoting or encoding.
      const stem = basename(source, extname(source)).replace(/[^\p{L}\p{N}._-]+/gu, "-");
      const name = `${stem}-${hash}${extname(source)}`;
      io.write(join(root, "dist", "client", "styles", "files", name), bytes);
      const rest = after.replace(/[ "'()\\]/g, (one) => `%${one.charCodeAt(0).toString(16)}`);
      return `${ASSET_ROUTE_PREFIX}/styles/files/${name}${rest}`;
    });
  });
  return parsed.toString();
}
