---
"@asmjs/build": patch
---

Keep the styles an assembly writes at `:root`, `html` or `body` when it opts into a shadow root.
They name its envelope in its own stylesheet, and its shadow stylesheet left them to match
nothing. `@scope` keeps its own `:scope` there too.
