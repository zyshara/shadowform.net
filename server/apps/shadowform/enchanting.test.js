// @vitest-environment node
import express from "express";
import { expect, it, vi } from "vitest";
import { listen, get } from "../../test/http.js";
import { registerShadowformSsr } from "./registerSsr.js";

vi.mock("./data.js", () => ({}));
vi.mock("#lib/registerSsrApp.js", () => ({
  registerSsrApp(app) {
    app.use((_req, res) => res.status(404).end());
  },
}));

it("serves the standalone catalog only on Shadowform before the SSR fallback", async () => {
  const app = express();
  registerShadowformSsr(app);
  const server = await listen(app);
  try {
    const page = await get(server, "/enchanting", "shadowform.net");
    expect(page.status).toBe(200);
    expect(page.headers.get("content-type")).toContain("text/html");
    expect(await page.text()).toContain("Zyshara's Enchanting Emporium");
    expect((await get(server, "/enchanting")).status).toBe(200);
    expect((await get(server, "/enchanting", "redspear.shadowform.net")).status).toBe(404);
    expect((await get(server, "/enchanting/other")).status).toBe(404);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
