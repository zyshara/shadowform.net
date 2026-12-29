import { guildSlug } from "./kden.js";
import { classes } from "./forever-specs.js";

// Exact public profiles only. Never send credentials, account tags or private identity data to the browser.
export function guestLookup(id, secret, request = fetch) {
  const cache = new Map();
  let token,
    expires = 0;
  return async (name) => {
    const slug = guildSlug(name);
    if (!slug || !id || !secret) return null;
    const hit = cache.get(slug);
    if (hit?.until > Date.now()) return hit.value;
    const options = () => ({ signal: AbortSignal.timeout(5000), redirect: "error" });
    if (!token || Date.now() >= expires) {
      const auth = await request("https://oauth.battle.net/token", {
        ...options(),
        method: "POST",
        headers: { Authorization: "Basic " + Buffer.from(id + ":" + secret).toString("base64") },
        body: new URLSearchParams({ grant_type: "client_credentials" }),
      });
      if (!auth.ok) throw Error("Battle.net unavailable");
      const data = await auth.json();
      token = data.access_token;
      expires = Date.now() + (data.expires_in - 60) * 1000;
    }
    const res = await request(
      "https://us.api.blizzard.com/profile/wow/character/" +
        encodeURIComponent(slug) +
        "?namespace=profile-forever-us&locale=en_US",
      { ...options(), headers: { Authorization: "Bearer " + token } },
    );
    if (res.status === 404) return null;
    if (res.status === 401) token = null;
    if (!res.ok) throw Error("Battle.net unavailable");
    const c = await res.json(),
      full = [c.name, c.surname].filter(Boolean).join(" ");
    if (
      guildSlug(full) !== slug ||
      !Number.isSafeInteger(c.id) ||
      c.id < 1 ||
      !classes.includes(c.character_class?.name)
    )
      return null;
    if (c.ruleset?.id !== 1 || c.faction?.type !== "ALLIANCE" || c.level !== 60) return { ineligible: true };
    const value = {
      id: String(c.id),
      name: full,
      characterClass: c.character_class.name,
      level: 60,
      guild: c.guild?.name || "",
    };
    if (cache.size >= 300) cache.delete(cache.keys().next().value);
    cache.set(slug, { value, until: Date.now() + 300000 });
    return value;
  };
}
