---
"@asmjs/check": patch
"@asmjs/cli": patch
"@asmjs/create": patch
"@asmjs/mcp": patch
"@asmjs/renderer-react": patch
---

Say that a React view needs `@types/react` and `@types/react-dom` when it is added, on the command
line and through the MCP server, and in the install steps. Without them `npm run typecheck` fails
on the view as it was written, and only `check` said so.
