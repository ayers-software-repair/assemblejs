---
"@asmjs/build": patch
---

Build every file a stylesheet names. A file whose name has a quote or a bracket, such as
`cat (1).png`, and one named in a string of `image-set()` were passed over, and the built
stylesheet pointed at nothing. A url that encodes a space as `%20` was refused as a missing file.
