// Copyright Ayers Electronics Inc. All rights reserved.
// SPDX-License-Identifier: Apache-2.0
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ResourceListChangedNotificationSchema } from "@modelcontextprotocol/sdk/types.js";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMcpServer, registerAuthoringTools, resolveRoot } from "@asmjs/mcp";

let dir = "";
let client: Client;

const call = async (name: string, args: Record<string, unknown>) => {
  const answer = await client.callTool({ name, arguments: args });
  const [first] = answer.content as Array<{ type: string; text: string }>;
  return JSON.parse(first?.text ?? "{}") as {
    ok: boolean;
    result: Record<string, unknown> | null;
    problems: unknown[];
  };
};

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), "assemblejs-mcp-author-"));
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  client = new Client({ name: "test-agent", version: "1.0.0" });
  await Promise.all([
    createMcpServer(resolveRoot(dir)).connect(serverSide),
    client.connect(clientSide),
  ]);
});
afterEach(async () => {
  await client.close();
  rmSync(dir, { recursive: true, force: true });
});

describe("an agent building a page through the server's own surface", () => {
  // B-09b's proof, which needed these tools: create, add, place, compose and check, never once
  // touching the files directly, and the composed html carries what was added.
  it("creates a project, adds an assembly, places it, sees the page, and finds nothing wrong", async () => {
    expect((await call("create_project", { name: "shop" })).ok).toBe(true);

    const added = await call("add_assembly", { name: "cart", renderer: "html" });
    expect(added.result?.["tag"]).toBe('<assembly name="cart"></assembly>');

    const placed = await call("place_assembly", { page: "home", name: "cart", after: "hello" });
    expect(placed.ok).toBe(true);

    const composed = await call("compose_page", { page: "home" });
    const html = String(composed.result?.["html"]);
    expect(html).toContain('data-name="hello"');
    expect(html).toContain('data-name="cart"');
    expect(html).toContain("<p>cart</p>");

    expect(await call("check", {})).toMatchObject({ ok: true, problems: [] });
  });

  it("refuses with a fix through the protocol, and changes nothing", async () => {
    await call("create_project", { name: "shop" });
    const before = readFileSync(join(dir, "src", "pages", "home", "home.html"), "utf8");
    const answer = await call("place_assembly", { page: "home", name: "nope", at: "end" });
    expect(answer.ok).toBe(false);
    expect(answer.problems[0]).toMatchObject({ rule: "a-placement-names-an-assembly" });
    expect(readFileSync(join(dir, "src", "pages", "home", "home.html"), "utf8")).toBe(before);
  });

  // Each was placed somewhere else than it was asked for, and answered ok.
  it("refuses a position it does not take, and two at once, and places nothing", async () => {
    await call("create_project", { name: "shop" });
    const home = (): string => readFileSync(join(dir, "src", "pages", "home", "home.html"), "utf8");
    const before = home();
    const named = { page: "home", name: "hello" };
    // `position` is how plan_page_placement is given one.
    const misnamed = await client.callTool({
      name: "place_assembly",
      arguments: { ...named, position: { at: "start" } },
    });
    expect(misnamed).toMatchObject({
      isError: true,
      content: [{ text: expect.stringContaining('Unrecognized key: "position"') as string }],
    });
    for (const two of [
      { at: "start", before: "hello" },
      { after: "hello", before: "hello" },
    ]) {
      expect(await call("place_assembly", { ...named, ...two })).toMatchObject({
        ok: false,
        problems: ["name one position: at, after or before, and not two"],
      });
    }
    expect(home()).toBe(before);
  });
});

describe("what an agent can call", () => {
  // An argument a tool drops in silence is one the agent believes was followed.
  it("says of every tool with arguments that it takes no others", async () => {
    const { tools } = await client.listTools();
    const open = tools.filter(
      ({ inputSchema }) =>
        Object.keys(inputSchema.properties ?? {}).length > 0 &&
        inputSchema["additionalProperties"] !== false,
    );
    expect(open.map((tool) => tool.name)).toEqual([]);
  });
});

// Each assembly is a resource of its own, so a client that listed them must hear when a tool
// writes one, and must not be told to list again by a call that wrote nothing.
describe("a client that listed what can be read", () => {
  it("is told to list again when a tool writes an assembly, and not when one refuses", async () => {
    let told = 0;
    client.setNotificationHandler(ResourceListChangedNotificationSchema, () => {
      told += 1;
    });
    const heard = async (): Promise<number> => {
      // A notice is behind the answer it follows on the same transport; one more round settles it.
      await client.listResources();
      return told;
    };

    expect((await call("create_project", { name: "shop" })).ok).toBe(true);
    expect(await heard()).toBe(1);
    expect((await call("add_assembly", { name: "cart", renderer: "html" })).ok).toBe(true);
    expect(await heard()).toBe(2);
    expect((await client.listResources()).resources.map((resource) => resource.uri)).toContain(
      "assemblejs://assembly/cart",
    );

    expect((await call("add_assembly", { name: "Cart", renderer: "html" })).ok).toBe(false);
    expect((await call("place_assembly", { page: "home", name: "cart" })).ok).toBe(true);
    expect((await call("check", {})).ok).toBe(true);
    expect(await heard()).toBe(2);
  });
});

describe("registering the authoring tools", () => {
  it("adds the four tools to a server", async () => {
    const server = new McpServer({ name: "probe", version: "1.0.0" });
    registerAuthoringTools(server, resolveRoot(dir));
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    const probe = new Client({ name: "probe", version: "1.0.0" });
    await Promise.all([server.connect(serverSide), probe.connect(clientSide)]);
    const { tools } = await probe.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      "add_assembly",
      "check",
      "create_project",
      "place_assembly",
    ]);
    await probe.close();
  });
});
