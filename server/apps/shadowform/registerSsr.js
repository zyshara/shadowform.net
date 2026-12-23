import { fileURLToPath } from "node:url";
import { matchesAppHost } from "#lib/appsConfig.js";
import { registerSsrApp } from "#lib/registerSsrApp.js";
import * as services from "./data.js";

export function registerShadowformSsr(app) {
  // Serve the standalone catalog before React Router's catch-all.
  const catalog = fileURLToPath(new URL("./enchanting/index.html", import.meta.url));
  app.get("/enchanting", (req, res, next) => {
    if (!matchesAppHost("shadowform", req)) return next();
    res.sendFile(catalog);
  });

  registerSsrApp(app, "shadowform", {
    services,
    preserved: true,
  });
}
