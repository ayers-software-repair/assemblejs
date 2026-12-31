---
"@asmjs/cli": patch
---

Refuse a word or a `--renderer` that a command does not use. `assemblejs build ../shop` built the
directory it ran in, and `assemblejs new my shop` wrote `my`; each now says what is not used and
exits with code 2, before anything is written.
