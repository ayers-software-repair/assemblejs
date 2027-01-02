---
"@asmjs/core": patch
---

Relay a JSON body that is a string as JSON. A call to another server's api with the body `"kettle"`
arrived there as `kettle`, without its quotes, which that server could not read.
