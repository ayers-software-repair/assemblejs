// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0
import { isAbsolute, relative, resolve } from "node:path";

// Where a package manager reads the versions a project forces on its dependencies' own.
const FORCED = ["overrides", "resolutions"] as const;

const object = (value: unknown): Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};

/**
 * The package.json a deploy carries, made from the project's own: its name, version and
 * dependencies, the versions it forces on theirs, and nothing a running server does not need.
 * No devDependencies, so an install of the deploy brings no bundler; one script, `start`, which
 * runs what production runs. A local `file:` or `link:` dependency is pointed from where the
 * deploy is written, `out`, rather than from the project.
 */
export function deployPackage(
  project: Readonly<Record<string, unknown>>,
  root: string,
  out: string,
): Record<string, unknown> {
  const declared = object(project["dependencies"]);
  const moved = (specifier: unknown): unknown => {
    if (typeof specifier === "object" && specifier !== null) {
      return Object.fromEntries(
        Object.entries(specifier).map(([name, nested]) => [name, moved(nested)]),
      );
    }
    // `$name` is the version the project lists `name` at, which a deploy lists only when a
    // running server needs it.
    const named = /^\$(.+)$/.exec(String(specifier))?.[1];
    if (named !== undefined && !Object.hasOwn(declared, named)) {
      const built = object(project["devDependencies"])[named];
      return built === undefined ? specifier : moved(built);
    }
    const local = /^(file|link):(.+)$/.exec(String(specifier));
    if (local === null || isAbsolute(local[2] ?? "")) return specifier;
    const from = relative(out, resolve(root, local[2] ?? ""));
    return `${local[1] ?? ""}:${from.split("\\").join("/")}`;
  };
  const engines = project["engines"];
  const pnpm = object(project["pnpm"])["overrides"];
  return {
    name: typeof project["name"] === "string" ? project["name"] : "assemblejs-app",
    version: typeof project["version"] === "string" ? project["version"] : "0.0.0",
    private: true,
    type: "module",
    engines: typeof engines === "object" && engines !== null ? engines : { node: ">=22" },
    scripts: { start: "node dist/server.js" },
    dependencies: moved(declared),
    ...Object.fromEntries(
      FORCED.flatMap((field) =>
        project[field] === undefined ? [] : [[field, moved(object(project[field]))]],
      ),
    ),
    ...(pnpm === undefined ? {} : { pnpm: { overrides: moved(object(pnpm)) } }),
  };
}
