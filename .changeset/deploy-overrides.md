---
"@asmjs/cli": patch
---

Keep a project's `overrides` and `resolutions` in the package.json `deploy` writes. They were
dropped, so a nested package pinned to a repaired version was installed at whatever version the
package above it asks for.
