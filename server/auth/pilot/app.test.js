// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { request } from "node:http";
import { listen } from "../../test/http.js";
import { createPilot } from "./app.js";
import { discordProvider, digest, origin } from "./discord.js";

let server, accounts, exchange, clock, call;
const account = { id: "test-account", plannerOwner: false };
beforeEach(async () => {
  clock = 0;
  accounts = vi.fn(async () => account);
  exchange = vi.fn(async (url, options) => {
    if (url.endsWith("/token")) {
      expect(options.body.get("redirect_uri")).toBe(origin + "/api/account/callback/discord");
      return Response.json({ access_token: "test-token", token_type: "Bearer", scope: "identify" });
    }
    expect(options.headers.Authorization).toBe("Bearer test-token");
    return Response.json({ id: "123456789012345678" });
  });
  const provider = discordProvider("123", "test-secret", exchange);
  server = await listen(createPilot({ provider, accounts, now: () => clock }));
  call = (path, cookie = "", headers = {}) => new Promise((resolve, reject) => {
    const method = /login|logout/.test(path) ? "POST" : "GET";
    const req = request({
      hostname: "127.0.0.1", port: server.address().port, method, path,
      headers: { host: new URL(origin).host, origin, cookie, ...headers },
    }, res => {
      let body = "";
      res.on("data", data => { body += data; });
      res.on("end", () => resolve({
        status: res.statusCode, body, url: res.headers.location,
        cookie: res.headers["set-cookie"]?.at(-1).split(";")[0],
      }));
    });
    req.on("error", reject);
    req.end();
  });
});
afterEach(() => new Promise(resolve => server.close(resolve)));

const login = "/api/account/login/discord";
async function begin() {
  const start = await call(login);
  expect(start.status).toBe(303);
  const url = new URL(start.url);
  expect(url.host).toBe("discord.com");
  expect(url.searchParams.get("scope")).toBe("identify");
  expect(start.url).not.toContain("test-secret");
  const state = url.searchParams.get("state");
  return {
    cookie: start.cookie, challenge: url.searchParams.get("code_challenge"),
    path: "/api/account/callback/discord?state=" + state + "&code=test-code",
  };
}
it("binds a one-use callback to the browser and exchanges a matching PKCE verifier", async () => {
  const { path, cookie, challenge } = await begin();
  expect((await call(path)).status).toBe(400);
  expect((await call(path + "x", "sf_pilot_attempt=invalid")).status).toBe(400);
  expect(exchange).not.toHaveBeenCalled();
  const success = await call(path, cookie);
  expect(success.url).toBe("/");
  expect(digest(exchange.mock.calls[0][1].body.get("code_verifier"))).toBe(challenge);
  expect(accounts).toHaveBeenCalledWith("discord", "123456789012345678");
  expect((await call(path, cookie)).status).toBe(400);
  expect(JSON.parse((await call("/api/account/me", success.cookie)).body)).toEqual(account);
  expect((await call("/api/account/logout", success.cookie)).status).toBe(303);
  expect((await call("/api/account/me", success.cookie)).status).toBe(401);
});
it("rejects wrong host, cross-origin requests and forged states", async () => {
  expect((await call(login, "", { host: "shadowform.net" })).status).toBe(404);
  expect((await call(login, "", { origin: "https://example.invalid" })).status).toBe(403);
  const { path, cookie } = await begin();
  expect((await call(path.replace("state=", "state=wrong"), cookie)).status).toBe(400);
  expect(exchange).not.toHaveBeenCalled();
});
it("handles cancellation and expired attempts without exchanging a code", async () => {
  const first = await begin();
  expect((await call(first.path.replace("code=test-code", "error=access_denied"), first.cookie)).url).toBe("/?cancelled");
  expect((await call(first.path, first.cookie)).status).toBe(400);
  const second = await begin();
  clock += 600001;
  expect((await call(second.path, second.cookie)).status).toBe(400);
  expect(exchange).not.toHaveBeenCalled();
});
it("does not sign in if the provider rejects the code", async () => {
  const start = await begin();
  exchange.mockResolvedValueOnce(new Response(null, { status: 401 }));
  expect((await call(start.path, start.cookie)).status).toBe(502);
  expect(accounts).not.toHaveBeenCalled();
});
it.each(["blocked", "expired"])("revokes a %s session", async reason => {
  const start = await begin();
  const { cookie } = await call(start.path, start.cookie);
  if (reason === "blocked") accounts.mockResolvedValueOnce(null);
  else clock += 8 * 3600000;
  expect((await call("/api/account/me", cookie)).status).toBe(401);
  expect((await call("/api/account/me", cookie)).status).toBe(401);
});
