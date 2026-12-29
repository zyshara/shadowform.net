import { createHash, randomBytes } from "node:crypto";

export const origin = "http://127.0.0.1:3100";

export const nonce = () => randomBytes(32).toString("base64url");
export const digest = value => createHash("sha256").update(value).digest("base64url");

export function discordProvider(clientId, secret, request = fetch, baseOrigin = origin) {
  const callback = baseOrigin + "/api/account/callback/discord";
  if (!/^\d{1,32}$/.test(clientId) || !secret) throw new Error("Missing Discord configuration");
  return {
    authorize(state, verifier) {
      const query = new URLSearchParams({
        client_id: clientId, response_type: "code", redirect_uri: callback, scope: "identify",
        state, code_challenge: digest(verifier), code_challenge_method: "S256",
      });
      return "https://discord.com/oauth2/authorize?" + query;
    },
    async exchange(code, verifier) {
      const response = await request("https://discord.com/api/oauth2/token", {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(10000),
        body: new URLSearchParams({
          client_id: clientId, client_secret: secret, grant_type: "authorization_code",
          code, code_verifier: verifier, redirect_uri: callback,
        }),
      });
      if (!response.ok) throw new Error("Discord rejected the code");
      const token = await response.json();
      if (!token.access_token || token.token_type?.toLowerCase() !== "bearer" ||
          !token.scope?.split(" ").includes("identify")) throw new Error("Invalid token response");
      const profile = await request("https://discord.com/api/v10/users/@me", {
        headers: { Authorization: "Bearer " + token.access_token },
        redirect: "error", signal: AbortSignal.timeout(10000),
      });
      if (!profile.ok) throw new Error("Discord profile unavailable");
      const { id, username, discriminator } = await profile.json();
      if (typeof id !== "string" || !/^\d{1,32}$/.test(id)) throw new Error("Invalid Discord ID");
      const tag=typeof username==="string" && username
        ? (/^\d{4}$/.test(discriminator) && discriminator!=="0000" ? username+"#"+discriminator : "@"+username) : undefined;
      return {subject:id,tag};
    },
  };
}
