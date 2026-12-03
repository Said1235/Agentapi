import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND } from "@/lib/brand";
import { buildOpenApi } from "@/lib/server/openapi";
import { serverConfig } from "@/lib/server/env";

const root = fileURLToPath(new URL("..", import.meta.url));
function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    if (["node_modules", ".next"].includes(f)) continue;
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

describe("product name", () => {
  it("is AgentAPI on the main surfaces", () => {
    expect(BRAND.name).toBe("AgentAPI");
    expect((buildOpenApi() as unknown as { info: { title: string } }).info.title).toBe("AgentAPI");
    expect(readFileSync(join(root, "app/layout.tsx"), "utf8")).toContain("BRAND.name");
  });
  it("no visible 'AgentCall' is left in the app, docs, SDK or examples", () => {
    const hits: string[] = [];
    const dirs = ["app", "components", "lib", "sdk", "examples", "../docs", "../deploy"].map((d) => join(root, d));
    for (const f of [...dirs.flatMap((d) => walk(d)), join(root, "../README.md")]) {
      if (!/\.(tsx?|md|mjs|sh|cjs|conf|service)$/.test(f)) continue;
      if (readFileSync(f, "utf8").includes("AgentCall")) hits.push(f.replace(root, ""));
    }
    expect(hits).toEqual([]);
  });
  it("keeps honouring the previous AGENTCALL_* environment names", () => {
    expect(serverConfig({ AGENTCALL_ENABLE_RELAY: "true" }).relayEnabled).toBe(true);
    expect(serverConfig({ AGENTAPI_ENABLE_RELAY: "true" }).relayEnabled).toBe(true);
    expect(serverConfig({ AGENTAPI_CORS_ORIGINS: "https://a.example", AGENTCALL_CORS_ORIGINS: "https://b.example" }).corsOrigins).toEqual(["https://a.example"]);
    const other = "0x" + "a".repeat(40);
    expect(serverConfig({ AGENTCALL_CONTRACT_ADDRESS: other }).contractAddress).toBe(other);
    expect(serverConfig({ NEXT_PUBLIC_AGENTCALL_CONTRACT_ADDRESS: other }).contractAddress).toBe(other);
  });
});

describe("favicon", () => {
  it("has an SVG icon, an Apple icon and a multi-size ICO (Next serves them from app/)", () => {
    for (const f of ["icon.svg", "apple-icon.png", "favicon.ico"]) expect(existsSync(join(root, "app", f)), f).toBe(true);
    const png = readFileSync(join(root, "app/apple-icon.png"));
    expect(Array.from(png.subarray(1, 4))).toEqual([0x50, 0x4e, 0x47]);
    expect(png.readUInt32BE(16)).toBe(180);
    const ico = readFileSync(join(root, "app/favicon.ico"));
    expect([ico.readUInt16LE(0), ico.readUInt16LE(2), ico.readUInt16LE(4)]).toEqual([0, 1, 3]);
    expect(readFileSync(join(root, "app/icon.svg"), "utf8")).toContain("<svg");
  });
});

describe("styles", () => {
  it("base heading styles are in @layer base so Tailwind margin utilities are not overridden", () => {
    const css = readFileSync(join(root, "app/globals.css"), "utf8");
    const layer = /@layer base \{([\s\S]*?)\n\}\n/.exec(css);
    expect(layer).toBeTruthy();
    expect(layer![1]).toContain("h1, h2, h3");
    // No unlayered h1/h2/h3 rule may remain outside the layer.
    expect(css.replace(layer![0], "")).not.toMatch(/(^|\n)h1, h2, h3/);
  });
});
