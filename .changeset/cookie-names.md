---
"@asmjs/core": patch
---

Send a cookie's name as an api wrote it. A name with a character such as `+` or `:` was percent-encoded
on the way out and not decoded on the way back, so the api could not read its own cookie. A name no
cookie can have is refused.
