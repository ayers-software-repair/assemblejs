---
"@asmjs/build": patch
---

Name the framework a project has not installed, for React, Preact, Solid and Lit as for Svelte and
Vue. `add assembly`, `check` and `build` named only the renderer package, so a project under pnpm
that installed it was then told `Could not resolve "react/jsx-runtime"`.
