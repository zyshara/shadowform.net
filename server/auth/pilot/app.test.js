// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { request } from "node:http";
import { listen } from "../../test/http.js";
import { battleNetProvider } from "./battlenet.js";
import { resolveStart, deadlineMinutes } from "./raid-time.js";
import { createPilot } from "./app.js";
import { parseKden, fetchForeverGuild } from "./kden.js";
import { discordProvider, digest, origin } from "./discord.js";

let server, accounts, exchange, clock, call;
const account = { id: "test-account", plannerOwner: false, providers: ["battlenet"] };
let profile;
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
  profile = vi.fn(() => Response.json({ wow_accounts: [
    { characters: [{ name: "Test", surname: "<Example>", level: 60 }] },
    { characters: [{ name: "Second", level: 60 }, { name: "Lower", level: 9 }, { name: "Higher", level: 61 }] },
  ] }));
  const battlenet = battleNetProvider("client", "secret", async (url, options) => {
    if (url.startsWith("https://us.api.blizzard.com/")) return profile(url, options);
    if (url === "https://oauth.battle.net/token") {
      expect(options.headers.Authorization).toBe("Basic " + Buffer.from("client:secret").toString("base64"));
      expect(options.body.get("redirect_uri")).toBe(origin + "/api/account/callback/battlenet");
      return Response.json({ access_token: "battle-token", token_type: "bearer" });
    }
    expect(url).toBe("https://oauth.battle.net/userinfo");
    expect(options.headers.Authorization).toBe("Bearer battle-token");
    return Response.json({ sub: "456" });
  });
  server = await listen(createPilot({ lookupGuest: async name => ({id:'456',name}), provider, battlenet, accounts, now: () => clock }));
  call = (path, cookie = "", headers = {}, form) => new Promise((resolve, reject) => {
    const method = form || /^\/api\/account\/(login|logout|link|characters)\b/.test(path) ? "POST" : "GET";
    const req = request({
      hostname: "127.0.0.1", port: server.address().port, method, path,
      headers: { host: new URL(origin).host, origin, cookie, ...headers },
    }, res => {
      let body = "";
      res.on("data", data => { body += data; });
      res.on("end", () => resolve({
        status: res.statusCode, body, url: res.headers.location, csp: res.headers["content-security-policy"],
        referrerPolicy: res.headers["referrer-policy"],
        cookie: res.headers["set-cookie"]?.at(-1).split(";")[0],
      }));
    });
    req.on("error", reject);
    req.end(form);
  });
});
afterEach(() => new Promise(resolve => server.close(resolve)));

const login = "/api/account/login/discord";
it("renders Horizon errors for pages without leaking exceptions or decorating API responses", async () => {
  const missing=await call("/missing-page");
  expect(missing.status).toBe(404);
  expect(missing.body).toContain('<h1>Page not found</h1>');
  expect((await call("/api/missing")).body).not.toContain("<html");
  const start=await begin();
  const session=(await call(start.path,start.cookie)).cookie;
  const denied=await call("/raids/new",session);
  expect(denied.status).toBe(403);
  expect(denied.body).toContain('<h1>Permission denied</h1>');
  accounts.mockRejectedValueOnce(Error("private detail"));
  const failed=await call("/dashboard",session);
  expect(failed.status).toBe(500);
  expect(failed.body).toContain("<h1>Something went wrong</h1>");
  expect(failed.body).not.toContain("private detail");
});
it("renders the guild pages and submits raid signups with the session actor", async () => {
  const route = "/raids/signup";
  const headers = { "content-type": "application/x-www-form-urlencoded" };
  const body = "id=123&role=Tank&actor=forged";
  expect((await call(route, "", headers, body)).status).toBe(401);
  const start = await begin();
  const session = (await call(start.path, start.cookie)).cookie;
  accounts.mockImplementation(async action => action === "kden" ? {
    available: true, canManage: true, syncedAt: new Date().toISOString(),
    members: [{ id: "123", name: "Test", characterClass: "Mage", raidRole: "Unassigned", rank: 4 }],
  } : account);
  accounts.mockResolvedValueOnce({ saved: true, key: "test" });
  expect((await call(route, session, headers, body)).url).toBe("/raids/test?saved");
  expect(accounts).toHaveBeenLastCalledWith("raidAction", expect.objectContaining({ actor: account.id, action: "signup" }));
  accounts.mockResolvedValueOnce({ saved: true, key: "test" });
  await call("/raids/create", session, headers, "start=2099-01-01T19%3A00&title=Test&days=1&minutes=45&zone=Pacific%2FHonolulu");
  expect(accounts.mock.calls.at(-1)[1].input.startsAt).toBe("2099-01-02T01:00:00.000Z");
  expect(accounts.mock.calls.at(-1)[1].input.deadline).toBe("1485");
  accounts.mockResolvedValueOnce({ ...account, events:[{past:true, title:"Old raid",signups:[]}], guilds: [
    { name: "KDEN", kden: true, characterIds: ["123"] }, { name: "Second guild", characterIds: [] },
  ], characters: [{ blizzardId: "123", firstName: "Test", level: 60, race: "Human", characterClass: "Mage", faction: "Alliance", ruleset: "PvP" }] });
  const dashboard = (await call("/dashboard", session)).body;
  expect(dashboard).toContain("My Upcoming Raids");
  expect(dashboard).toContain("<h2>My Characters</h2>");
  expect(dashboard).not.toMatch(/Schedule a raid|level 60s/);
  expect(dashboard).not.toContain("Roster →");
  accounts.mockResolvedValueOnce({ ...account, guilds: [{name:"KDEN",kden:true},{name:"Alpha",key:"alpha"}] });
  const directory = (await call("/guilds", session)).body;
  expect(directory).toContain('href="/guilds/alpha"');
  expect(directory).not.toMatch(/Class composition|<h2>Raids/);
  expect(directory).toContain("No open signups right now");
  const offer={key:"join",guildKey:"other",guildName:"Other Guild",title:"Open night",visibility:"PUG-friendly",startsAt:"2027-07-05T05:00:00Z",open:true,choices:[{id:"1"}],signups:[]};
  accounts.mockResolvedValueOnce({...account,guilds:[{key:"k",kden:true,name:"KDEN",canManage:true}],events:[
    offer,{...offer,key:"mine",guildKey:"k",guildName:"KDEN"},
    {...offer,key:"closed",open:false},{...offer,key:"ineligible",choices:[]},
    {...offer,key:"already",signups:[{mine:true}]},{...offer,key:"cancelled",cancelled:true},
  ]}).mockResolvedValueOnce({available:true,banner:true,icon:true,members:[{}]});
  const listings=(await call("/guilds",session)).body;
  expect(listings).toContain('/guilds/kden/images/banner');
  expect(listings).toContain('/guilds/kden/admin');
  expect(listings).not.toContain("Guild Registry");
  const others=listings.split("Guilds with Open Raid Signups").at(-1);
  expect(others).toContain('/guilds?open=other');
  expect(others).toContain('1 raid open for signup');
  expect(others).not.toContain('Open night');
  accounts.mockResolvedValueOnce({...account,guilds:[],events:[offer,{...offer,key:"closed",open:false}]}).mockResolvedValueOnce({});
  const guestPage=(await call("/guilds?open=other",session)).body;
  expect(guestPage).toContain('/raids/join#signup');
  expect(guestPage).not.toContain('/raids/closed');
  expect(others).not.toMatch(/KDEN|\/raids\/(mine|closed|ineligible|already|cancelled)/);
  expect(guestPage.match(/>Sign Up</g)).toHaveLength(1);
  const schedule = (await call("/raids/new",session)).body;
  expect(schedule).toContain("Raid start (Server time)");
  const grouped = "start=2099-01-01T19%3A00&title=Test&icon=🌺&runDays=0&runHours=3&runMinutes=15&confirmDays=1&confirmHours=1&confirmMinutes=10&closeDays=0&closeHours=2&closeMinutes=5";
  accounts.mockResolvedValueOnce({saved:true,key:"test"});
  await call("/raids/edit",session,headers,grouped);
  expect(accounts.mock.calls.at(-1)[1].input).toMatchObject({duration:"195",confirmMinutes:"1510",deadline:"125"});
  expect((await call("/raids/create",session,headers,grouped.replace("runHours=3","runHours=24"))).status).toBe(400);
  expect(schedule).toContain('id="raidTitle"');
  expect(schedule.indexOf('id="raidTitle"')).toBeLessThan(schedule.indexOf('class="emojiPicker"'));
  expect(schedule.indexOf('class="emojiPicker"')).toBeLessThan(schedule.indexOf('name="template"'));
  expect(schedule).toMatch(/name="confirmDays"[^>]*value="1"/);
  expect(schedule).toContain("planner editors and admins");
  expect(schedule.match(/class="interval"/g)).toHaveLength(3);
  expect(schedule).not.toMatch(/Attendance tracking|Enter start in|Custom title|name="confirmation"/);
  expect((await call("/raids/new",session)).body).toContain('id="schedule"');
  expect((await call("/raids/hidden",session)).status).toBe(404);
  expect((await call("/raid-time.js")).status).toBe(200);
  expect(dashboard).toContain("<h1>My Dashboard</h1>");
  const nav = dashboard.split("<nav>")[1].split("</nav>")[0];
  expect(nav).toContain(">Guilds</a>");
  expect(nav).toContain(">Characters</a>");
  expect(nav).not.toContain("Roster");
  expect((await call("/characters")).url).toBe("/");
  accounts.mockResolvedValueOnce({...account, guilds:[{name:"KDEN",characterIds:["123"]}], characters:[{blizzardId:"123",firstName:"Test",characterClass:"Mage",mainSpec:"Fire",offSpec:"Frost",lastSyncedAt:new Date()}]});
  const characters = (await call("/characters", session)).body;
  expect(characters).toContain('href="/characters?character=123"');
  expect(characters).toMatch(/Main Spec.*Fire.*Off Spec.*Frost/);
  accounts.mockResolvedValueOnce({...account,plannerOwner:true,characters:[]});
  expect((await call("/characters?character=999",session)).status).toBe(404);
  accounts.mockResolvedValueOnce({...account,characters:[{blizzardId:"123",firstName:"Test",characterClass:"Mage",mainSpec:"Fire"}]});
  const single=(await call("/characters",session)).body;
  expect(single).toContain("Main Spec");
  expect(single).not.toContain("<span>Off Spec");
  expect(characters).not.toContain("Last imported");
  expect(characters).toContain('class="landscapeRow"');
  expect(characters).toContain('class="land horizonScene"');
  expect(characters).toContain('&lt;KDEN&gt;');
  expect(characters).toContain('<h1>Characters</h1>');
  expect(characters).toContain('<h2>My Characters</h2>');
  expect(characters).toContain('View Profile');
  expect(characters).toContain("/api/account/characters?from=characters");
  expect(characters).not.toContain("My guilds");
  expect(dashboard).toContain("Second guild");
  expect(dashboard).toContain('class="specCard"');
  expect(dashboard).toContain('/class-icons/mage.jpg');
  expect(dashboard).toContain('&lt;KDEN&gt;');
  expect(dashboard).not.toContain('/api/account/characters');
  expect(dashboard).not.toContain("Recent attendance");
  expect(dashboard).not.toContain("60 · Human · Mage");
  expect(dashboard).toMatch(/class="charBio">.*&lt;KDEN&gt;<\/a><\/div>\s*<a class="charName"/);
  expect(dashboard).not.toMatch(/Class composition|Characters saved|<small>Level 60/);
  expect((await call("/guilds/kden", session)).body).toContain('aria-label="Class breakdown"');
  expect((await call("/settings", session)).body).toContain("Sign out");
  expect((await call("/guilds/kden", session)).body).toContain("Raids");
  const page = await call("/guilds/kden/roster", session);
  expect(page.referrerPolicy).toBe("same-origin");
  expect(page.body).toContain('<th scope="col">Rank</th>');
  expect(page.body.split("</style>")[1]).not.toMatch(/Raid role|Save role/i);
  expect((await call("/guilds/kden/role", session, headers, body)).status).toBe(404);
});
it("checks the requested guild and preserves authoritative ranks", async () => {
  const guild = {id:812,name:"Second Guild",faction:{type:"ALLIANCE"},ruleset:{id:1},member_count:2};
  const members = [0,1].map(rank=>({rank,character:{id:rank+1,name:"Player",level:60}}));
  const request = async url => Response.json(url.includes("oauth") ? {access_token:"test"} :
    url.includes("/roster?") ? {guild,members} : guild);
  const data = await fetchForeverGuild("Second Guild","id","secret",request);
  expect(data.key).toBe("forever:us:812");
  expect(data.roster[0].guildMaster).toBe(true);
  expect(data.roster[1].officer).toBe(true);
  await expect(fetchForeverGuild("Different","id","secret",request)).rejects.toThrow();
  await expect(fetchForeverGuild("../bad","id","secret",request)).rejects.toThrow();
});
it("filters KDEN by level and rejects partial or wrong-guild responses", () => {
  const guild = { id: 35728, name: "KDEN", faction: { type: "ALLIANCE" }, ruleset: { id: 1 }, member_count: 2 };
  const members = [60, 59].map(level => ({ rank: 4, character: { id: level, level, name: "Example", playable_class: { id: 5 } } }));
  expect(parseKden(guild, { guild, members })).toEqual([{ name: "Example", characterClass: "Priest", id: "60" }]);
  expect(() => parseKden(guild, { guild, members: members.slice(1) })).toThrow();
  expect(() => parseKden(guild, { guild: { id: 1 }, members })).toThrow();
});
it("gates the roster behind login and membership and searches by class", async () => {
  const path = "/guilds/kden/roster";
  expect((await call(path)).url).toBe("/");
  const start = await begin();
  const session = (await call(start.path, start.cookie)).cookie;
  expect((await call(path, session)).url).toBe("/");
  accounts.mockImplementation(async action => action === "kden" ? {
    available: true, syncedAt: new Date().toISOString(), members: [
      { name: "First Hero", characterClass: "Priest", mine: true, inferred: "Officer", raidLeader:true },
      { name: "Other", characterClass: "Mage", rank: 3 },
    ],
  } : account);
  const page = await call(path + "?q=priest", session);
  expect(page.body).not.toMatch(/✦ You|name="sort"/);
  expect(page.body).toContain("/class-icons/priest.jpg");
  expect(page.body).toContain("Officer");
  expect(page.body).toContain("Raid Leader");
  expect(page.body).toContain("Main Spec");
  expect(page.body).toContain("Off Spec");
  expect(page.body).toContain(path+"?character=First%20Hero");
  const profile=await call(path+"?character=First%20Hero",session);
  expect(profile.status).toBe(200);
  expect(profile.body).toContain('class="memberProfile"');
  expect(profile.body).not.toContain("Other");
  expect((await call(path+"?character=Unknown",session)).status).toBe(404);
  expect((await call(path+"?character=First%20Hero")).url).toBe("/");
  expect(page.body).not.toContain("Other");
});
it.each([true, false])("checks Battle.net ownership before importing (matching = %s)", async matching => {
  const route = "/api/account/characters";
  expect((await call(route)).status).toBe(401);
  const start = await begin();
  const session = (await call(start.path, start.cookie)).cookie;
  const redirect = await call(route, session);
  const params = new URL(redirect.url).searchParams;
  expect(params.get("scope")).toBe("openid wow.profile");
  if (!matching) accounts.mockResolvedValueOnce(null);
  const callback = "/api/account/callback/battlenet?code=test&state=" + params.get("state");
  expect((await call(callback, redirect.cookie + "; " + session)).url).toBe("/");
  expect(accounts).toHaveBeenCalledWith("verifyBattleNet", { actor: account.id, subject: "456" });
  if (matching) {
    const [action, payload] = accounts.mock.calls.at(-1);
    expect(action).toBe("syncForever");
    expect(payload.characters.map(c => c.firstName)).toEqual(["Test", "Second"]);
    accounts.mockResolvedValueOnce({ ...account, characters: payload.characters });
  } else expect(accounts).not.toHaveBeenCalledWith("syncForever", expect.anything());
  const page = (await call("/", session)).body;
  if (matching) {
    expect(profile.mock.calls[0][0]).toContain("/profile/user/wow?namespace=profile-forever-us");
    expect(page).toContain("Test &lt;Example&gt;");
    expect(page).toContain("Second");
    expect(page).not.toContain("Characters saved");
    expect((await call("/")).body).not.toContain("Second");
  } else {
    expect(profile).not.toHaveBeenCalled();
    expect(page).toContain("Choose the Battle.net account");
  }
});
it("preserves the browser form origin and rejects opaque origins", async () => {
  expect((await call("/")).referrerPolicy).toBe("same-origin");
  expect((await call(login, "", { origin: "null" })).status).toBe(403);
  expect((await call(login)).referrerPolicy).toBe("no-referrer");
});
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

it.each([
  ["guilds",false],["characters",false],["dashboard",false],
  ["characters",true],["dashboard",true],
])("starts the correct Battle.net flow from %s and returns there (linked = %s)",async (from,linked)=>{
  const start=await begin();
  const session=(await call(start.path,start.cookie)).cookie;
  accounts.mockResolvedValueOnce({...account,providers:linked?["battlenet"]:["discord"],characters:[]});
  const page=await call("/"+from,session);
  const action="/api/account/"+(linked?"characters":"link/battlenet")+"?from="+from;
  expect(page.body).toContain('method="post" action="'+action+'"');
  expect(page.body).toContain(linked?"Refresh Characters":"Connect Battle.net");
  if(from==="guilds")expect(page.body).not.toContain("Guilds with Open Raid Signups");
  const redirect=await call(action,session);
  const url=new URL(redirect.url);
  expect(url.origin).toBe("https://oauth.battle.net");
  expect(url.searchParams.get("scope")).toBe(linked?"openid wow.profile":"openid");
  const callback="/api/account/callback/battlenet?code=test&state="+url.searchParams.get("state");
  expect((await call(callback,redirect.cookie+"; "+session)).url).toBe("/"+from);
});

async function battle(session = "") {
  const start = await call("/api/account/" + (session ? "link" : "login") + "/battlenet", session);
  const url = new URL(start.url);
  expect(url.origin).toBe("https://oauth.battle.net");
  expect(url.searchParams.get("scope")).toBe("openid");
  return {
    path: "/api/account/callback/battlenet?code=test&state=" + url.searchParams.get("state"),
    cookie: start.cookie + (session ? "; " + session : ""),
  };
}
it("signs in via Battle.net and rejects provider mixups", async () => {
  const { path, cookie } = await battle();
  expect((await call(path.replace("battlenet", "discord"), cookie)).status).toBe(400);
  expect((await call(path, cookie)).url).toBe("/");
  expect(accounts).toHaveBeenCalledWith("battlenet", "456");
});
it("links only to the original recent Discord session", async () => {
  const link = "/api/account/link/battlenet";
  expect((await call(link)).status).toBe(401);
  const start = await begin();
  const session = (await call(start.path, start.cookie)).cookie;
  const stolen = await battle(session);
  expect((await call(stolen.path, stolen.cookie.split(";")[0])).status).toBe(403);
  const { path, cookie } = await battle(session);
  const result = await call(path, cookie);
  expect(result.url).toBe("/");
  expect(accounts).toHaveBeenLastCalledWith("link", { actor: account.id, provider: "battlenet", subject: "456" });
  expect((await call("/api/account/me", session)).status).toBe(401);
  clock += 601000;
  expect((await call(link, result.cookie)).url).toBe("/?reauth");
});
it("preserves the current account on a conflicting link", async () => {
  const start = await begin();
  const session = (await call(start.path, start.cookie)).cookie;
  const { path, cookie } = await battle(session);
  accounts.mockResolvedValueOnce({ conflict: true });
  expect((await call(path, cookie)).url).toBe("/?conflict");
  expect((await call("/api/account/me", session)).status).toBe(200);
});

it("resolves Central wall times and rejects Central DST gaps and folds", () => {
  expect(deadlineMinutes("0","0")).toBe(0);
  expect(deadlineMinutes("7","1")).toBeNull();
  expect(deadlineMinutes("-1","30")).toBeNull();
  expect(resolveStart("2027-07-04T19:00").toISOString()).toBe("2027-07-05T00:00:00.000Z");
  expect(resolveStart("2027-03-14T02:30")).toBeNull();
  expect(resolveStart("2027-11-07T01:30")).toBeNull();
});
it("shows open signups with the right guild and keeps private raid details gated", async () => {
  const start = await begin();
  const session = (await call(start.path,start.cookie)).cookie;
  const event = { key: "example", title: "Sample fight", guildName: "Alpha", guildKey: "a",
    visibility: "Guild-only", startsAt: "2027-07-05T05:00:00Z", deadline: "2027-07-05T04:00:00Z",
    open: true, choices: [{id:"123",name:"Test Priest",specs:["Discipline","Holy","Shadow Magic"]}], signups: [] };
  const viewer = { ...account, events:[event], guilds:[{key:"a",name:"Alpha",icon:true},{key:"b",name:"Beta"}] };
  accounts.mockImplementation(async action => action === "kden" ? {available:false} : viewer);
  const page = (await call("/dashboard",session)).body;
  expect(page).toContain("No upcoming raids");
  expect(page).toContain('&lt;Alpha&gt;</a> Signups Available');
  expect(page).not.toContain("&lt;Alpha&gt; · Guild-only");
  expect(page.match(/Sample fight/g)).toHaveLength(1);
  expect(page.split("&lt;Beta&gt;</a> Signups Available")[1]).not.toContain("Sample fight");
  expect((await call("/raids/new",session)).status).toBe(403);
  event.template = { name: "Barrow Deeps", size: 10, tanks: 2, healers: 2 };
  const signupPanel = (await call("/dashboard",session)).body;
  expect(signupPanel).not.toMatch(/Open for signup|0\/10 placed|0\/2 tanks/);
  expect(signupPanel).toContain('href="/raids/example#signup"><span>Sign Up</span><svg');
  expect(signupPanel).toContain("Barrow Deeps 10m");
  const detail = (await call("/raids/example",session)).body;
  expect(detail).toContain("WoW Forever · &lt;Alpha&gt;");
  expect(detail).toContain("<h2>Raid Details</h2>");
  expect(detail).toContain("<strong>Raid start</strong>");
  expect(detail).toContain("<strong>Signup deadline</strong>");
  expect(detail).toContain("<h2>Your Signup</h2>");
  expect(detail).toContain("<h2>Roster &amp; Attendance</h2>");
  expect(detail).not.toContain("<small>Your Spot</small>");
  expect(detail).not.toContain("Edit Raid");
  expect((await call("/raids/example?edit",session)).status).toBe(403);
  event.manager = true;
  expect((await call("/dashboard",session)).body).not.toContain("Edit Raid");
  const managedRaid = (await call("/raids/example",session)).body;
  expect(managedRaid).toMatch(/<h1>🌺 Sample fight<\/h1>\s*<div class="guildActions raidActions"><a [^>]*href="\/raids\/example\?edit"><svg.*?<\/svg>Edit Raid<\/a>/);
  const editor = (await call("/raids/example?edit",session)).body;
  expect(editor).toContain('action="/raids/edit"');
  expect(editor).toMatch(/class="raidHost">.*?images\/icon".*?<b>&lt;Alpha&gt;<\/b>/);
  expect(editor).toContain('value="Sample fight"');
  expect(editor).toContain('value="2027-07-05T00:00"');
  event.manager = false;
  expect(detail).toContain("Please sign up for every Barrow Deeps time slot you can attend this week.");
  expect(detail).toContain("Your local time");
  expect(detail).toContain("Server time");
  expect(detail.match(/>DPS<\/option>/g)).toHaveLength(2);
  expect(detail).not.toMatch(/Melee DPS|Ranged DPS/);
  expect(detail.match(/>Shadow Magic<\/option>/g)).toHaveLength(2);
  expect(detail).toContain('select name="flexSpec"');
  expect(detail).toContain("Tentative");
  expect(detail).toContain("Off Spec");
  expect(detail).not.toContain("<option >Bench");
  event.signups = [{ mine:true, name:"Test Priest", status:"Available", assigned:{role:"Healer",spec:"Holy"},
    assignment:"primary", ticket:"sample", placement:"Awaiting confirmation" }];
  const signed = (await call("/dashboard",session)).body;
  expect(signed.split('class="guildSection"')[0]).toContain('src="/guilds/a/images/icon">&lt;Alpha&gt;');
  expect(signed).not.toContain("0/2 tanks");
  expect(signed.split("<h2>Alpha</h2>")[0]).toContain("Sample fight");
  expect(signed).toContain('class="dateTab"');
  expect(signed).toContain('href="/raids/example#confirm-spot">🌺 Sample fight');
  expect(signed.split('class="banner"').at(-1).match(/Sample fight/g)).toHaveLength(1);
  expect(signed).toContain('href="/raids/example#confirm-spot"><span>Confirm Spot</span><svg');
  for (const [override,label] of [[{confirmed:true},"✓ Confirmed"],[{assignment:"bench"},"Benched"],[{assignment:null},"Signed Up"],[{assignment:null,status:"Tentative"},"Tentative"]]) {
    const previous=event.signups;
    event.signups=[{...previous[0],...override}];
    expect((await call("/dashboard",session)).body).toContain(">"+label+"</span>");
    event.signups=previous;
  }
  for (const override of [{confirmed:true},{mine:false},{assignment:"bench"}]) {
    const original = event.signups;
    event.signups = [{...original[0],...override}];
    expect((await call("/dashboard",session)).body).not.toContain('class="reminders"');
    event.signups = original;
  }
  const pending = (await call("/raids/example",session)).body;
  expect(pending.indexOf("<small>Your Spot</small>")).toBeLessThan(pending.indexOf("<h2>Raid Details"));
  expect(pending).toContain("Confirm my spot");
  const savedSignup=event.signups;
  for(const [assignment,copy] of [[null,"Waiting for placement"],["bench","Benched"]]){
    event.signups=[{mine:true,name:"Test Priest",status:"Available",assignment}];
    const waiting=(await call("/raids/example",session)).body;
    expect(waiting).toContain(copy);
    expect(waiting).not.toContain("Confirm my spot");
    expect(waiting).not.toContain("<h2>Audit Log</h2>");
  }
  event.signups=savedSignup;
  expect(pending).toContain('id="confirm-spot"');
  expect(pending).not.toContain("/raids/place");
  event.past=true;
  Object.assign(event.signups[0],{group:1,slot:1,msRole:"Off Tank",spec:"Off-tank",attended:"Present"});
  const archive=(await call("/raids/example",session)).body;
  expect(archive).toContain("<h2>Roster &amp; Attendance</h2>");
  expect(archive).toContain("Group 1");
  expect(archive).toContain("Off Tank");
  expect(archive).not.toContain("Off-tank");
  expect((await call("/raids/example?attendance=edit",session)).status).toBe(403);
  event.manager=true;
  const read=(await call("/raids/example",session)).body;
  expect(read).toContain('?plan">Edit Roster');
  const history=(await call("/raids/example?plan",session)).body;
  expect(history).toContain('src="/history.js"');
  expect(history).not.toContain('src="/composition.js"');
  expect(read).not.toContain('action="/raids/roster"');
  const editBoard=(await call("/raids/example?attendance=edit",session)).body;
  expect(editBoard).toContain('action="/raids/roster"');
  expect(editBoard).toContain("Save changes");
  event.manager=false;
  expect(archive).toContain("Test Priest");
  expect(archive).not.toMatch(/Your Signup|Edit Raid|action="\/raids\//);
  expect((await call("/raids/example?edit",session)).status).toBe(403);
  event.past=false;
  event.manager = true;
  expect((await call("/raids/example",session)).body).toContain("/raids/place");
  event.revision = "test";
  event.officerNotes = "Private assignment";
  const board = (await call("/raids/example",session)).body;
  expect(board).toContain('href="?plan"');
  expect(board).not.toContain('Run management');
  expect(board).toContain('action="/raids/cancel"');
  expect(board).toContain('name="reason" required');
  expect(board).not.toContain('action="/raids/delete"');
  expect(board).toContain("<h2>Audit Log</h2>");
  event.signups=[{...savedSignup[0],mine:false,id:"123"}];
  expect((await call("/raids/example",session)).body).toContain('action="/raids/confirm-player"');
  event.signups=savedSignup;
  event.pool="2026-12-22";
  const plan=await call("/raids/example?plan",session);
  const lookup = () => call("/raids/lookup-player", session, {"content-type":"application/x-www-form-urlencoded"}, "key=example&name=Guest");
  expect(JSON.parse((await lookup()).body)).toEqual({character:{id:"456",name:"Guest"}});
  event.manager=false;
  expect((await lookup()).status).toBe(403);
  event.manager=true;
  expect(plan.body).toContain("/composition.js");
  expect(plan.body).toContain('href="/composition.css"');
  expect(plan.csp).toMatch(/style-src [^;]*'self'/);
  expect((await call("/composition.css")).body).toContain("#grid");
  expect(plan.body).not.toContain("Private assignment");
  event.manager=false;
  expect((await call("/raids/example?plan",session)).status).toBe(403);
  event.manager=true;
  expect(board).toContain("Private assignment");
  expect(board).toContain('class="guildActions raidActions"');
  const copy = (await call("/raids/example?duplicate",session)).body;
  expect(copy).toContain('action="/raids/create"');
  expect(copy).not.toContain("Private assignment");
  expect(copy).toContain('name="start" value=""');
});

it("gates the planner picker and groups only this guild’s upcoming raids by instance and week",async()=>{
  const start=await begin();
  const session=(await call(start.path,start.cookie)).cookie;
  const path="/guilds/kden/planner";
  const guild={key:"forever:us:35728",name:"KDEN",members:[{id:"101",name:"Example",characterClass:"Priest",specs:["Holy"]}],available:true};
  const template={name:"Barrow Deeps",size:10,tanks:2,healers:2};
  const raid={key:"one",manager:true,guildKey:guild.key,templateKey:"barrow",template,pool:"2027-01-05",title:"Saturday",signups:[]};
  const events=[raid,{...raid,key:"two",title:"Sunday"},{...raid,key:"next",pool:"2027-01-12",title:"Next week"},
    {...raid,key:"outside",guildKey:"another",title:"Wrong guild"},{...raid,key:"old",past:true,title:"History only"}];
  accounts.mockImplementation(async action=>action==="current"?{...account,events,templates:{barrow:template}}:guild);
  expect((await call(path,session)).status).toBe(403);
  guild.canManage=true;
  const page=await call(path,session);
  expect(page.body).toContain("Plan 2 runs");
  expect(page.body).toContain("/raids/next?plan");
  expect(page.body).not.toMatch(/Wrong guild|History only/);
  const plan=await call("/raids/one?plan",session);
  expect(plan.body).toContain('"members":[{"id":"101"');
  expect(plan.body).not.toMatch(/Next week|Wrong guild|History only/);
});
it("requires guild branding access for the editor and each upload", async () => {
  const path = "/guilds/kden/admin", url = "/guilds/kden/images/icon";
  const headers = { "content-type": "image/png" };
  expect((await call(url,"",headers,"data")).status).toBe(401);
  const start = await begin();
  const session = (await call(start.path,start.cookie)).cookie;
  const guild = { available: true, members: [], name: "KDEN", canBrand: false };
  accounts.mockImplementation(async action => action === "current" ? account :
    action === "guildImage" ? { status:204 } : guild);
  expect((await call(path,session)).status).toBe(403);
  expect((await call(url,session,headers,"data")).status).toBe(403);
  guild.canBrand = true;
  Object.assign(guild,{canManage:true,key:"forever:us:35728",syncedAt:new Date().toISOString(),members:[
    {name:"Example",characterClass:"Priest",siteAdmin:true,id:"1"},
    {name:"Leader",characterClass:"Mage",inferred:"Officer",raidLeader:true,id:"2"},
  ]});
  const overview = (await call("/guilds/kden",session)).body;
  expect(overview).toContain("2 Raiders · Synced");
  expect(overview).toContain('href="/guilds/kden/planner"');
  expect(overview.match(/Schedule a Raid →/g)).toHaveLength(1);
  expect(overview).toContain('href="/guilds/kden/roster?character=Leader">Leader</a>');
  expect(overview).toContain("Officer · Raid Leader");
  expect(overview).not.toContain("Site Admin");
  expect((await call("/guilds/kden/roster",session)).body).not.toContain("Site Admin");
  const page = await call(path,session);
  expect(page.body).toContain("Site Admin");
  expect(page.body).toContain("Save banner");
  expect(page.body).toContain("Save icon");
  expect((await call(url,session,{"content-type":"image/svg+xml"},"data")).status).toBe(415);
  expect((await call(url,session,headers,"data")).status).toBe(204);
  expect(accounts).toHaveBeenLastCalledWith("guildImage",expect.objectContaining({
    actor:account.id, key:"forever:us:35728", kind:"icon", operation:"save",
  }));
});

it.each(["Member","Raid Leader","Planner Editor","Officer","Guild Master"])("keeps View As unavailable to a non-owner %s",async rank=>{
  const start=await begin();
  const session=(await call(start.path,start.cookie)).cookie;
  const canManage=["Planner Editor","Officer","Guild Master"].includes(rank);
  const guild={key:"forever:us:35728",name:"KDEN",available:true,canManage,canBrand:canManage,members:[
    {id:"101",name:"Example",mine:true,inferred:rank,editor:rank==="Planner Editor",raidLeader:rank==="Raid Leader"}
  ]};
  accounts.mockImplementation(async action=>action==="current"?{...account,plannerOwner:false,guilds:[guild]}:guild);
  for(const path of ["/dashboard","/guilds","/characters"]){
    const page=await call(path,session);
    expect(page.status).toBe(200);
    expect(page.body).not.toContain('action="/view-as"');
  }
  for(const role of ["member","master","unlinked"]){
    const result=await call("/view-as",session,{"content-type":"application/x-www-form-urlencoded"},"guild=forever%3Aus%3A35728&id=101&role="+role);
    expect(result.status).toBe(403);
  }
  expect(accounts).not.toHaveBeenCalledWith("preview",expect.anything());
});

it("restricts View As to the owner, keeps it read-only across pages and restores the owner",async()=>{
  const start=await begin();
  const session=(await call(start.path,start.cookie)).cookie;
  const headers={"content-type":"application/x-www-form-urlencoded"};
  const input="id=101&guild=forever%3Aus%3A35728&role=member&path=%2Fdashboard";
  expect((await call("/view-as",session,headers,input)).status).toBe(403);
  const guild={key:"forever:us:35728",available:true,name:"KDEN",members:[{id:"101",name:"Example",characterClass:"Priest"}]};
  const owner={...account,plannerOwner:true};
  const sample={guild,selected:"member",account:{...account,providers:[],characters:[],guilds:[],events:[]}};
  accounts.mockImplementation(async action=>action==="current"?owner:action==="preview"?sample:guild);
  expect((await call("/dashboard",session)).body).toContain("View As");
  const registry=(await call("/guilds",session)).body;
  expect(registry).toContain('data-fold="registry"');
  expect(registry).toContain('aria-label="About Guild Registry"');
  expect(registry).toContain('action="/guilds/register"');
  const ownerPage=(await call("/dashboard",session)).body;
  expect(ownerPage.indexOf('/owner/accounts')).toBeGreaterThan(0);
  expect(ownerPage).toContain('/owner/style-guide');
  expect(ownerPage).toContain('/owner/components');
  expect(ownerPage.indexOf('/owner/accounts')).toBeLessThan(ownerPage.indexOf('>View As<'));
  expect(ownerPage).toContain('value="unlinked"');
  const unlinked=await call("/view-as",session,headers,"role=unlinked&path=/guilds/kden");
  expect(unlinked.url).toBe("/dashboard");
  const preview=session+"; "+unlinked.cookie;
  const empty=await call("/dashboard",preview);
  expect(empty.body).toContain("No Battle.net account linked");
  expect(empty.body).toContain("Connect Battle.net");
  expect(empty.body).toContain('action="/preview-blocked" inert');
  const previewGuilds=await call("/guilds",preview);
  expect(previewGuilds.body).toContain("Link your Battle.net account");
  expect(previewGuilds.body).not.toContain("Guilds with Open Raid Signups");
  expect(empty.body).not.toContain("/owner/accounts");
  expect((await call("/settings",preview)).body).toContain("Exit preview");
  expect((await call("/owner/accounts",preview)).status).toBe(403);
  expect((await call("/api/account/link/battlenet",preview,headers,"x=1")).status).toBe(403);
  expect((await call("/view-as",preview,headers,"role=exit")).url).toBe("/dashboard");
  const enter=await call("/view-as",session,headers,input);
  expect(enter.url).toBe("/dashboard");
  const cookie=session+"; "+enter.cookie;
  const page=await call("/characters",cookie);
  expect(page.body).toContain("Read-only preview");
  expect(page.body).not.toContain('/owner/accounts');
  expect((await call('/owner/accounts',cookie)).status).toBe(403);
  for(const url of ['/owner/style-guide','/owner/components','/owner/components.js'])expect((await call(url,cookie)).status).toBe(403);
  expect(page.body).toContain("Example · Guild member");
  expect(page.body).toContain("Exit preview");
  expect((await call("/raids/signup",cookie,headers,"id=101")).status).toBe(403);
  expect((await call("/guilds/kden/admin",cookie)).url).toBe("/dashboard");
  expect((await call("/view-as",cookie,headers,"role=exit&path=//invalid")).url).toBe("/dashboard");
  expect((await call("/dashboard",session)).body).not.toContain("Read-only preview");
});

it("moves a published run from the dashboard into attendance without exposing its draft or losing off specs",async()=>{
  const start=await begin(), session=(await call(start.path,start.cookie)).cookie;
  const event={key:"roll",title:"Weekly run",guildName:"Alpha",guildKey:"a",visibility:"Guild-only",
    template:{name:"Barrow Deeps",size:10,tanks:2,healers:2},startsAt:"2027-07-05T05:00:00Z",duration:180,
    deadline:"2027-07-05T04:00:00Z",choices:[],signups:[
      {name:"Flex Player",mine:true,characterClass:"Priest",role:"Healer",spec:"Holy",assigned:{role:"DPS",spec:"Shadow Magic"},assignment:"flex",group:2,slot:7,confirmed:true},
      {name:"Guest Tank",guest:true,manual:true,characterClass:"Warrior",role:"Tank",spec:"Unspecified",assigned:{role:"Tank",spec:"Unspecified"},group:1,slot:1},
      {name:"Reserve",assignment:"bench",slot:0,characterClass:"Mage",spec:"Frost",role:"DPS"}]};
  accounts.mockImplementation(async action=>action==="kden"?{available:false}:{...account,events:[event],guilds:[]});
  const render=async path=>(await call(path,session)).body;
  expect(await render("/dashboard")).toContain("Weekly run");
  const live=await render("/raids/roll");
  expect(live).toContain("Confirmed");
  expect(live).toContain("Benched");
  event.past=true;
  expect(await render("/dashboard")).not.toContain("Weekly run");
  const past=await render("/raids/roll");
  for(const page of [live,past]){
    expect(page).toContain("Shadow Magic");
    expect(page).toContain("Group 2");
    expect(page).toContain("Guest Tank");
    expect(page).toContain("Unknown spec");
    expect(page).toContain(" · Guest");
  }
  expect(past).toContain("0 / 2 attended");
  expect(past).toContain("Unmarked");
  expect(past).toContain("Raid end");
  expect(past).not.toMatch(/Confirm my spot|Your Signup|Edit Roster|Run management|Signup deadline/);
  expect((await call("/raids/roll?plan",session)).status).toBe(403);
  event.manager=true;
  event.revision="r1";
  event.draft=[{name:"Unpublished invite",slot:3}];
  event.signups[0].attended="Present";
  expect(await render("/raids/roll")).toContain("1 / 2 attended");
  const plan=await render("/raids/roll?plan");
  expect(plan).toContain("/history.js");
  expect(plan).not.toContain("Unpublished invite");
});

it.each(["", "Unspecified","Forgotten <tree>"])("renders a manual historical PUG safely with spec %j",async spec=>{
  const start=await begin(),session=(await call(start.path,start.cookie)).cookie;
  const event={key:"pug",title:"Guest run",guildName:"Alpha",guildKey:"a",past:true,choices:[],
    startsAt:"2027-01-03T00:00:00Z",template:{name:"Barrow Deeps",size:10,tanks:2,healers:2},
    signups:[{name:"Guest",guest:true,characterClass:"Mage",role:"DPS",spec,slot:1,group:1,attended:"Late"}]};
  accounts.mockImplementation(async action=>action==="kden"?{available:false}:{...account,events:[event],guilds:[]});
  const page=(await call("/raids/pug",session)).body;
  expect(page).toContain("1 / 1 attended");
  expect(page).toContain(spec.startsWith("Forgotten")?"Forgotten &lt;tree&gt;":"Unknown spec");
  expect(page).not.toMatch(/<tree>|Unspecified.jpg|undefined.jpg/);
});

it("saves a clock mode only for the authenticated account and labels single-clock pages",async()=>{
  const start=await begin(),session=(await call(start.path,start.cookie)).cookie;
  const headers={"content-type":"application/x-www-form-urlencoded"};
  const send=(cookie,form)=>call("/settings/time",cookie,headers,form);
  expect((await send("","mode=local")).status).toBe(401);
  expect((await send(session,"mode=unknown")).status).toBe(400);
  accounts.mockResolvedValueOnce({saved:true});
  expect((await send(session,"actor=other&mode=server")).url).toBe("/settings?saved");
  expect(accounts).toHaveBeenLastCalledWith("setTimeDisplay",{actor:account.id,mode:"server"});
  accounts.mockImplementation(async action=>action==="current"?{...account,timeDisplay:"server"}:{available:false});
  expect((await call("/settings",session)).body).toContain('value="server" checked');
  expect((await call("/dashboard",session)).body).toContain('data-clock="server"');
  accounts.mockImplementation(async action=>action==="current"?account:{available:false});
  expect((await call("/guilds",session)).body).toContain('data-clock="local"');
});
it("places one clock above both signed characters and links the correct profiles",async()=>{
  const start=await begin(),session=(await call(start.path,start.cookie)).cookie;
  const signups=["One","Two"].map(name=>({id:name,name,mine:true,characterClass:"Mage",role:"DPS",spec:"Frost"}));
  const event={key:"multi",guildName:"Example",title:"Example raid",startsAt:"2027-01-03T06:30:00Z",open:true,choices:[],signups};
  accounts.mockImplementation(async action=>action==="current"?{...account,events:[event],guilds:[{key:"alpha",name:"Alpha",characterIds:["One","Two"]}]}:{available:false});
  const page=(await call("/dashboard",session)).body;
  expect(page.match(/class="clocks"/g)).toHaveLength(1);
  expect(page.match(/class="playing"/g)).toHaveLength(2);
  expect(page.indexOf('class="clocks"')).toBeLessThan(page.indexOf('class="playing"'));
  for(const s of signups)expect(page).toContain('/guilds/alpha/roster?character='+s.name);
});

it("passes optional profile roles with the signed-in actor and supports older clients",async()=>{
  const start=await begin(),session=(await call(start.path,start.cookie)).cookie;
  const send=fields=>call("/characters/specs",session,{"content-type":"application/x-www-form-urlencoded"},
    "actor=other&id=123&key=&mainSpec=Feral+Combat&offSpec="+fields);
  expect((await send("&mainRole=Main+Tank")).status).toBe(400);
  accounts.mockResolvedValueOnce({saved:true});
  expect((await send("Feral+Combat&mainRole=Tank&offRole=DPS")).status).toBe(200);
  expect(accounts).toHaveBeenLastCalledWith("setCharacterSpecs",{actor:account.id,id:"123",key:"",
    mainSpec:"Feral Combat",mainRole:"Tank",offSpec:"Feral Combat",offRole:"DPS"});
  accounts.mockResolvedValueOnce({saved:true});
  expect((await send("")).status).toBe(200);
});

it("keeps Feral profile roles separate from historical assignments and unresolved imports",async()=>{
  const start=await begin(),session=(await call(start.path,start.cookie)).cookie;
  const druid={blizzardId:"42",firstName:"Example",characterClass:"Druid",mainSpec:"Feral Combat",mainRole:"Tank",
    offSpec:"Feral Combat",offRole:"DPS",history:[{key:"past",startsAt:"2026-12-20T10:00:00Z",guildName:"Host",
      attended:"Present",spec:"Feral Combat",role:"DPS"}]};
  const get=async(c,path)=>{
    accounts.mockResolvedValueOnce({...account,characters:[c]});
    return (await call(path,session)).body;
  };
  const list=await get(druid,"/characters");
  expect(list).toContain("Bear.jpg");
  expect(list).toContain("Feral.jpg");
  expect(list).toMatch(/Feral Combat \(Bear\).*Feral Combat \(Cat\)/);
  const data=JSON.parse((await get(druid,"/characters?character=42")).split('id="character-data">')[1].split('</script>')[0]);
  expect(data.current).toEqual(["Feral Combat (Bear)","Feral Combat (Cat)"]);
  expect(data.raids[0].spec).toBe("Feral Combat (Cat)");
  const old=await get({...druid,mainRole:null,offSpec:"",offRole:null},"/characters");
  expect(old).toContain("Feral Combat · Role needed");
  expect(old).not.toContain("Feral.jpg");
});

it("keeps cancellations visible without exposing placement actions or private data",async()=>{
  const start=await begin(),session=(await call(start.path,start.cookie)).cookie;
  const event={key:"closed",guildName:"Test",guildKey:"k",title:"Cancelled run",cancelled:true,
    cancelReason:"Weather <alert>",startsAt:"2027-01-03T10:00:00Z",signups:[{mine:true}],choices:[],
    template:{name:"Hyjal Summit",size:20},visibility:"Guild-only"};
  accounts.mockImplementation(async action=>action==="current"?{...account,events:[event]}:{available:false});
  for(const path of ["/dashboard","/raids/closed"]){
    const page=(await call(path,session)).body;
    expect(page).toContain("Weather &lt;alert&gt;");
    expect(page).not.toMatch(/action="\/raids\/(signup|confirm|delete|restore)"|Confirm by/);
  }
  Object.assign(event,{manager:true,canDelete:true,revision:"rev"});
  const menu=(await call("/raids/closed?edit",session)).body;
  expect(menu).toContain('action="/raids/delete"');
  expect(menu).toContain('action="/raids/restore"');
  expect(menu).not.toContain('action="/raids/edit"');
  accounts.mockImplementation(async action=>action==="current"?{...account,events:[]}:{available:false});
  expect((await call("/raids/closed",session)).status).toBe(404);
});

it("keeps the directory owner-only and personal cards scoped to the active user",async()=>{
  const start=await begin(),session=(await call(start.path,start.cookie)).cookie;
  const user={...account,plannerOwner:false,tags:{battlenet:"MyTag#0001"}};
  accounts.mockImplementation(async action=>action==="current"?user:action==="accountDirectory"
    ? [{tags:{discord:"@other<unsafe>"},characters:[{name:"Example",guild:"KDEN",guildIconKey:"forever:us:35728"}]},{tags:{},characters:[]}]:{available:true,canManage:true,members:[]});
  expect((await call("/owner/accounts",session)).status).toBe(403);
  for(const url of ['/owner/style-guide','/owner/components','/owner/components.js'])expect((await call(url,session)).status).toBe(403);
  expect(accounts.mock.calls.some(([action])=>action==="accountDirectory")).toBe(false);
  const cards=(await call("/settings",session)).body;
  expect(cards).toContain("MyTag#0001");
  expect(cards).toContain("/api/account/refresh/battlenet");
  expect(cards).toContain("/api/account/link/discord");
  expect(cards).not.toContain("@other");
  user.plannerOwner=true;
  for(const url of ["/owner/style-guide","/owner/components"])expect((await call(url,session)).status).toBe(200);
  const explorer=await call("/owner/components",session);
  expect(explorer.body).toContain('src="/owner/components.js"');
  expect(explorer.body).toContain('sandbox="allow-same-origin"');
  expect(explorer.csp).toContain("frame-src 'self'");
  expect((await call("/owner/components.js",session)).body).toContain("In Review");
  const directory=await call("/owner/accounts",session);
  expect(directory.status).toBe(200);
  expect(directory.body).toContain("@other&lt;unsafe&gt;");
  expect(directory.body).toContain('src="/guilds/kden/images/icon"');
  expect(directory.body).toContain("No imported characters");
  expect(accounts).toHaveBeenCalledWith("accountDirectory",{actor:user.id});
});
it("refreshes only a verified provider identity without linking a new one",async()=>{
  const login=await begin(),session=(await call(login.path,login.cookie)).cookie;
  const start=await call("/api/account/refresh/discord",session,{"content-type":"application/x-www-form-urlencoded"},"x=1");
  const state=new URL(start.url).searchParams.get("state");
  exchange.mockResolvedValueOnce(Response.json({access_token:"temporary",token_type:"bearer",scope:"identify"}))
    .mockResolvedValueOnce(Response.json({id:"55",username:"example",discriminator:"0"}));
  accounts.mockResolvedValueOnce({saved:false});
  const result=await call("/api/account/callback/discord?code=test&state="+state,session+"; "+start.cookie);
  expect(result.url).toBe("/settings?refreshFailed");
  expect(accounts).toHaveBeenLastCalledWith("saveProviderTag",{actor:account.id,provider:"discord",subject:"55",tag:"@example"});
});
it("extracts the BattleTag from verified userinfo without storing the token",async()=>{
  const request=vi.fn().mockResolvedValueOnce(Response.json({access_token:"temp",token_type:"Bearer"}))
    .mockResolvedValueOnce(Response.json({sub:"456",battletag:"Foobar#1234"}));
  expect(await battleNetProvider("id","secret",request).exchange("code")).toEqual({subject:"456",tag:"Foobar#1234"});
});

it.each([false,true])("links only accessible roster profiles and formats raid titles once (manager %s)",async manager=>{
  const start=await begin(),session=(await call(start.path,start.cookie)).cookie;
  const event={key:"example",title:"🌙 Group 1",icon:"🌙",guildName:"Alpha",guildKey:"a",manager,visibility:"Guild-only",
    template:{name:"Barrow Deeps",size:10,tanks:2,healers:2},startsAt:"2027-07-05T05:00:00Z",duration:180,
    deadline:"2027-07-05T04:00:00Z",choices:[],signups:[
      {name:"First Hero",characterClass:"Druid",role:"Tank",spec:"Feral Combat",assignment:"primary",assigned:{role:"Tank",spec:"Feral Combat"},group:1,slot:1,...(manager?{id:"22"}:{})},
      {name:"Visiting Guest",characterClass:"Mage",manual:true,guest:true,assigned:{role:"DPS",spec:"Frost"},group:1,slot:2}]};
  const guild={key:"a",available:true,members:[{name:"First Hero",characterClass:"Druid",id:"22"}]};
  accounts.mockImplementation(async action=>action==="current"?{...account,events:[event],guilds:[]}:guild);
  for(const past of [true,false]){
    event.past=past;
    const page=(await call("/raids/example",session)).body;
    expect(page).toContain('<h1>🌙 Group 1</h1>');
    expect(page).not.toContain('🌙 🌙');
    expect(page).toContain('href="/guilds/a/roster?character=First%20Hero">First Hero</a>');
    expect(page).not.toContain("character=Visiting");
    expect((await call("/guilds/a/roster?character=First%20Hero",session)).status).toBe(200);
  }
  guild.available=false;
  event.title="Group 1";
  const page=(await call("/raids/example",session)).body;
  expect(page).toContain('<h1>🌙 Group 1</h1>');
  expect(page).not.toContain("character=First");
});
