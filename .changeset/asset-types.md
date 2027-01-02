---
"@asmjs/core": patch
---

Serve a `.jpeg`, `.ttf` or `.otf` file, and one whose ending is in capitals such as `LOGO.SVG`, under
its own type. Each was served as unknown data, under which a browser does not draw an svg.
