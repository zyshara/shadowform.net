import express from "express";
import { rateLimit } from "#lib/rateLimit.js";
import { nonce, digest, origin } from "./discord.js";

const cookie = { httpOnly: true, sameSite: "lax", path: "/" };
const attempt = "sf_pilot_attempt", session = "sf_pilot_session";
const minute = 60000;
function read(req, key) {
  const prefix = key + "=";
  const value = req.get("cookie")?.split(/;\s*/).find(s => s.startsWith(prefix))?.slice(prefix.length);
  return digest(value || "");
}

// Single-process loopback development only. The server forgets sessions on restart.
export function createPilot({ provider, accounts, now = Date.now }) {
  const app = express();
  const attempts = new Map(), sessions = new Map();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.set({
      "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
      "X-Content-Type-Options": "nosniff",
    });
    if (req.get("host") !== new URL(origin).host) return res.sendStatus(404);
    if (req.method === "POST" && req.get("origin") !== origin) return res.sendStatus(403);
    for (const store of [attempts, sessions]) {
      for (const [key, entry] of store) if (entry.until <= now()) store.delete(key);
    }
    next();
  });
  app.post("/api/account/login/discord", rateLimit({ windowMs: minute, max: 10 }), (req, res) => {
    if (!provider) return res.sendStatus(503);
    if (sessions.has(read(req, session))) return res.sendStatus(409);
    attempts.delete(read(req, attempt));
    const browser = nonce(), state = nonce(), verifier = nonce();
    attempts.set(digest(browser), { state, verifier, until: now() + 10 * minute });
    res.cookie(attempt, browser, { ...cookie, maxAge: 10 * minute });
    res.redirect(303, provider.authorize(state, verifier));
  });
  app.get("/api/account/callback/discord", async (req, res) => {
    const key = read(req, attempt);
    const pending = attempts.get(key);
    if (!pending || pending.state !== req.query.state) return res.sendStatus(400);
    attempts.delete(key);
    res.clearCookie(attempt, cookie);
    if (req.query.error) return res.redirect(303, "/?cancelled");
    if (typeof req.query.code !== "string" || !req.query.code) return res.sendStatus(400);
    const subject = await provider.exchange(req.query.code, pending.verifier);
    const account = await accounts("discord", subject);
    if (!account) return res.sendStatus(403);
    sessions.delete(read(req, session));
    const token = nonce(), maxAge = 8 * 60 * minute;
    sessions.set(digest(token), { actor: account.id, until: now() + maxAge });
    res.cookie(session, token, { ...cookie, maxAge });
    res.redirect(303, "/");
  });
  app.post("/api/account/logout", (req, res) => {
    sessions.delete(read(req, session));
    attempts.delete(read(req, attempt));
    res.clearCookie(attempt, cookie).clearCookie(session, cookie).redirect(303, "/");
  });
  app.get(["/", "/api/account/me"], async (req, res) => {
    const key = read(req, session);
    const active = sessions.get(key);
    const account = active && await accounts("current", active.actor);
    if (active && !account) {
      sessions.delete(key);
      res.clearCookie(session, cookie);
    }
    if (req.path !== "/") return account ? res.json(account) : res.sendStatus(401);
    const heading = account ? "Discord connected" : "Sign in to Shadowform";
    const message = account ? (account.plannerOwner ? "Planner owner" : "Your account is ready.")
      : !provider ? "Add your Discord client ID and secret to the local .env file and restart."
      : "cancelled" in req.query ? "Sign-in cancelled. You can try again."
      : "Only your Discord identity is requested.";
    res.type("html").send(`<!doctype html><html lang="en"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1"><title>Shadowform · Accounts</title>
      <style>body{margin:0;display:grid;place-items:center;min-height:100svh;background:radial-gradient(ellipse at top,#251937,#0d0a11 70%);color:#f6efff;font:16px/1.5 system-ui}
      main{width:min(86%,410px);text-align:center}small{color:#dbbd8a;letter-spacing:.18em}
      h1{font:normal 34px Georgia;margin:18px 0}p{color:#c1b5ce}button{background:#493169;color:white;border:1px solid #9676bf;padding:14px 22px;border-radius:8px;font:inherit;cursor:pointer}
      button:hover{background:#604286}button:disabled{opacity:.5;cursor:default}</style>
      <main><small>✦ SHADOWFORM · LOCAL</small><h1>${heading}</h1><p>${message}</p>
      <form method="post" action="/api/account/${account ? "logout" : "login/discord"}">
      <button ${provider || account ? "" : "disabled"}>${account ? "Sign out" : "Continue with Discord"}</button></form></main></html>`);
  });
  app.use((_error, _req, res, _next) => res.status(502).send("Sign-in unavailable. Return to the start page and try again."));
  return app;
}
