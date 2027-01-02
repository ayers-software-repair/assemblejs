---
"@asmjs/mcp": patch
---

Refuse an argument a tool does not take. `place_assembly` given `position`, as `plan_page_placement`
is, placed the assembly at the end of the page and answered that all was well. It also refuses two
positions at once, where it followed one of them.
