// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { RENDERER_PACKAGES, TEMPLATE_RENDERERS } from "@asmjs/build";

describe("the renderers a build can wire", () => {
  it("names each by the renderer a view declares, and plain html needs none", () => {
    for (const [name, known] of Object.entries(RENDERER_PACKAGES)) {
      expect(known.name).toBe(name);
      expect(known.package).toBe(
        TEMPLATE_RENDERERS.includes(name) ? "@asmjs/renderer-templates" : `@asmjs/renderer-${name}`,
      );
      expect(known.template === true).toBe(TEMPLATE_RENDERERS.includes(name));
    }
    expect(Object.hasOwn(RENDERER_PACKAGES, "html")).toBe(false);
  });

  // Every framework view imports its framework, so the project must have it.
  it("names the framework's own package for each framework, and none for a template", () => {
    expect(
      Object.values(RENDERER_PACKAGES).flatMap(({ name, framework }) =>
        framework === undefined ? [] : [[name, framework]],
      ),
    ).toEqual([
      ["lit", "lit"],
      ["preact", "preact"],
      ["react", "react"],
      ["solid", "solid-js"],
      ["svelte", "svelte"],
      ["vue", "vue"],
    ]);
  });

  it("renders every template language through the one templates package", () => {
    for (const name of ["ejs", "handlebars", "markdown", "nunjucks", "pug"]) {
      expect(RENDERER_PACKAGES[name]).toEqual({
        name,
        package: "@asmjs/renderer-templates",
        template: true,
      });
    }
  });
});
