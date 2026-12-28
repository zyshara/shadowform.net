const classes = new Map([[1,"Warrior"],[2,"Paladin"],[3,"Hunter"],[4,"Rogue"],[5,"Priest"],
  [7,"Shaman"],[8,"Mage"],[9,"Warlock"],[11,"Druid"]]);

export function parseKden(info, roster) {
  if (info.id !== 35728 || info.name !== "KDEN") throw new Error("Unexpected guild");
  return parseForeverGuild(info,roster);
}

export function guildSlug(name) {
  if (typeof name !== "string" || name.length > 80) return "";
  const slug = name.trim().toLowerCase().replace(/['’]/g,"").replace(/\s+/g,"-");
  return /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug) ? slug : "";
}

export function parseForeverGuild(info, roster) {
  if (!Number.isSafeInteger(info.id) || info.id <= 0 || !guildSlug(info.name) || info.ruleset?.id !== 1 ||
      info.faction?.type !== "ALLIANCE" || roster.guild?.id !== info.id ||
      !Array.isArray(roster.members) || !roster.members.length ||
      info.member_count !== roster.members.length) throw new Error("Unexpected guild or partial roster");
  const seen = new Set();
  const members = [];
  for (const { character: c, rank } of roster.members) {
    if (!Number.isSafeInteger(c.id) || c.id <= 0 || seen.has(c.id) || !Number.isInteger(c.level) ||
        typeof c.name !== "string") throw new Error("Invalid roster entry");
    seen.add(c.id);
    if (c.level === 60) members.push({
      ...(rank === 0 ? { guildMaster: true } : {}),
      ...(rank === 1 ? { officer: true } : {}),
      id: String(c.id), name: [c.name, c.surname].filter(Boolean).join(" "),
      characterClass: classes.get(c.playable_class?.id) || "Unknown",
    });
  }
  return members.sort((a,b) => a.name.localeCompare(b.name));
}

export async function fetchForeverGuild(name, id, secret, request = fetch) {
  const slug = guildSlug(name);
  if (!slug) throw new Error("Invalid guild name");
  async function get(url, options) {
    const response = await request(url, { ...options, signal: AbortSignal.timeout(12000), redirect: "error" });
    if (!response.ok) throw new Error("Blizzard request failed");
    return response.json();
  }
  const token = await get("https://oauth.battle.net/token", {
    method: "POST", headers: { Authorization: "Basic " + Buffer.from(id + ":" + secret).toString("base64") },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
  });
  if (!token.access_token) throw new Error("Missing Blizzard token");
  const data = await Promise.all(["", "/roster"].map(path => get(
    "https://us.api.blizzard.com/data/wow/guild/" + encodeURIComponent(slug) + path + "?namespace=profile-forever-us&locale=en_US",
    { headers: { Authorization: "Bearer " + token.access_token } })));
  const [info,roster] = data;
  if (guildSlug(info.name) !== slug) throw new Error("Unexpected guild");
  return {key:"forever:us:"+info.id,name:info.name,roster:parseForeverGuild(info,roster)};
}
