import { origin } from "./discord.js";

const base = "https://oauth.battle.net";


export function battleNetProvider(clientId, secret, request = fetch, baseOrigin = origin) {
  const callback = baseOrigin + "/api/account/callback/battlenet";
  if (!clientId || !secret) throw new Error("Missing Battle.net configuration");
  const options = () => ({ redirect: "error", signal: AbortSignal.timeout(10000) });
  return {
    authorize(state, _verifier, importing = false) {
      return base + "/authorize?" + new URLSearchParams({
        client_id: clientId, response_type: "code", redirect_uri: callback,
        scope: importing ? "openid wow.profile" : "openid", state,
      });
    },
    async exchange(code, _verifier, verify) {
      const response = await request(base + "/token", {
        ...options(), method: "POST",
        headers: { Authorization: "Basic " + Buffer.from(clientId + ":" + secret).toString("base64") },
        body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: callback }),
      });
      if (!response.ok) throw new Error("Battle.net rejected the code");
      const token = await response.json();
      if (typeof token.access_token !== "string" || !token.access_token ||
          token.token_type?.toLowerCase() !== "bearer") throw new Error("Invalid token response");
      const profile = await request(base + "/userinfo", {
        ...options(), headers: { Authorization: "Bearer " + token.access_token },
      });
      if (!profile.ok) throw new Error("Battle.net profile unavailable");
      const { sub,battletag } = await profile.json();
      const tag=typeof battletag==="string"?battletag:undefined;
      if (typeof sub !== "string" || !/^\d{1,32}$/.test(sub)) throw new Error("Invalid Battle.net subject");
      if (!verify) return {subject:sub,tag};
      if (!await verify(sub)) return { mismatch: true };
      const result = await request("https://us.api.blizzard.com/profile/user/wow?namespace=profile-forever-us&locale=en_US", {
        ...options(), headers: { Authorization: "Bearer " + token.access_token },
      });
      if (!result.ok) return { error: result.status };
      const data = await result.json();
      if (!Array.isArray(data.wow_accounts)) return { error: "format" };
      const characters = [];
      for (const account of data.wow_accounts) {
        if (!Array.isArray(account.characters)) return { error: "format" };
        for (const row of account.characters) {
          if (!Number.isInteger(row?.level)) return { error: "format" };
          if (row.level !== 60) continue;
          const first = row.forename || row.name;
          if (typeof first !== "string" || !first.trim()) return { error: "format" };
          const text = value => typeof value === "string" ? value.trim() : "";
          const id = Number.isSafeInteger(row.id) ? String(row.id) : text(row.id);
          characters.push({
            firstName: first.trim(), lastName: text(row.surname), level: row.level,
            blizzardId: /^[1-9]\d*$/.test(id) ? id : null,
            race: text(row.playable_race?.name), characterClass: text(row.playable_class?.name),
            faction: text(row.faction?.name), ruleset: text(row.ruleset?.name),
          });
        }
      }
      return { characters, subject: sub,tag };
    },
  };
}
