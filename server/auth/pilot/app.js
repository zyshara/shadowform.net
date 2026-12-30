import { pageRequest, sendError } from "./errors.js";
import { resolveStart, deadlineMinutes, intervalMinutes } from "./raid-time.js";
import { fileURLToPath } from "node:url";
import { renderPlanner, componentExplorer } from "./planner.js";
import express from "express";
import { rateLimit } from "#lib/rateLimit.js";
import { nonce, digest, origin as localOrigin } from "./discord.js";

const minute = 60000;
function read(req, key) {
  const prefix = key + "=";
  const value = req.get("cookie")?.split(/;\s*/).find(s => s.startsWith(prefix))?.slice(prefix.length);
  return digest(value || "");
}

// Local development keeps Maps. The hosted planner requires an external state store.
export function createPilot({ provider, battlenet, accounts, lookupGuild, lookupGuest, getMedia, now = Date.now, origin = localOrigin, guildBeta = false, storage }) {
  const hosted = origin !== localOrigin;
  if (hosted && (!storage || origin !== "https://raid.shadowform.net")) throw Error("Invalid hosted planner");
  const cookie = { httpOnly:true, sameSite:"lax", path:"/", secure:hosted };
  const attempt = hosted ? "__Host-zzrp_attempt" : "sf_pilot_attempt";
  const session = hosted ? "__Host-zzrp_session" : "sf_pilot_session";
  const viewCookie = hosted ? "__Host-zzrp_view" : "sf_pilot_view";
  const app = express();
  const attempts = storage?.attempts || new Map(), sessions = storage?.sessions || new Map();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.set({
      // Keep the form POST's Origin intact while withholding referrers from Discord.
      "Cache-Control": "no-store", "Referrer-Policy": req.method === "GET" && !req.path.startsWith("/api/") ? "same-origin" : "no-referrer",
      "Content-Security-Policy": "default-src 'none'; script-src 'self'; img-src 'self' blob: data: https://render.worldofwarcraft.com; connect-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
      "X-Content-Type-Options": "nosniff",
    });
    if (req.get("host") !== new URL(origin).host) return res.sendStatus(404);
    if (req.method === "POST" && req.get("origin") !== origin) return res.sendStatus(403);
    if (!hosted) for (const store of [attempts, sessions]) {
      for (const [key, entry] of store) if (entry.until <= now()) store.delete(key);
    }
    next();
  });
  // A session-bound display preference, never an identity or permission grant.
  function viewing(req) {
    const raw=req.get("cookie")?.split(/;\s*/).find(c=>c.startsWith(viewCookie+"="));
    if (!raw) return null;
    const [binding,num,id,role]=raw.slice(viewCookie.length+1).split(".");
    if (binding!==digest("view:"+read(req,session)) || !/^\d+$/.test(num) || !/^\d+$/.test(id)) return null;
    return {key:"forever:us:"+num,id,role};
  }
  app.post("/view-as",express.urlencoded({extended:false,limit:"1kb"}),async(req,res)=>{
    const key=read(req,session), active=await sessions.get(key);
    if (!active || !(await accounts("current",active.actor))?.plannerOwner) return sendError(req,res,403);
    const {path,id,role,guild}=req.body || {};
    const back=typeof path==="string" && /^\/(?:dashboard|characters|settings|guilds(?:\/[a-zA-Z0-9:%-]+(?:\/(?:admin|roster))?)?|raids\/[a-zA-Z0-9-]+)?$/.test(path) ? path : "/dashboard";
    if (role==="exit") return res.clearCookie(viewCookie,cookie).redirect(303,back);
    if (role==="unlinked") {
      res.cookie(viewCookie,[digest("view:"+key),0,0,role].join("."),cookie);
      return res.redirect(303,["/characters","/settings"].includes(back)?back:"/dashboard");
    }
    if (!/^forever:us:\d+$/.test(guild) || typeof id!=="string" || !/^\d+$/.test(id) ||
        !["auto","member","leader","editor","officer","master"].includes(role)) return res.sendStatus(400);
    const page=await accounts("guildPage",{actor:active.actor,key:guild});
    if (!page?.members?.some(c=>c.id===id)) return res.sendStatus(400);
    res.cookie(viewCookie,[digest("view:"+key),guild.split(":")[2],id,role].join("."),cookie);
    return res.redirect(303,back);
  });
  app.use((req,res,next)=>{
    if(viewing(req) && req.path!=="/api/account/logout" &&
      (req.method!=="GET" || req.path.toLowerCase().startsWith("/api/account/callback/"))) {
      return res.status(403).send("Read-only preview. Exit View As to make changes.");
    }
    next();
  });
  const providers = new Map([["discord", provider], ["battlenet", battlenet]]);
  const labels = new Map([["discord", "Discord"], ["battlenet", "Battle.net"]]);
  async function saveTag(actor,provider,profile){
    if(!profile?.tag)return false;
    try{
      const result=await accounts("saveProviderTag",{actor,provider,subject:profile.subject,tag:profile.tag});
      return !!result?.saved;
    }catch{return false}
  }
  app.post(["/api/account/refresh/:name","/api/account/login/:name", "/api/account/link/:name", "/api/account/characters"], rateLimit({ windowMs: minute, max: 10 }), async (req, res) => {
    const refreshing=req.path.startsWith("/api/account/refresh/");
    const importing = req.path === "/api/account/characters";
    const name = importing ? "battlenet" : req.params.name;
    const selected = providers.get(name);
    if (!selected) return res.sendStatus(503);
    const linking = req.path.startsWith("/api/account/link/");
    const sessionKey = read(req, session);
    const active = await sessions.get(sessionKey);
    if ((linking || importing || refreshing) && !active) return res.sendStatus(401);
    if (linking && active.freshUntil <= now()) return res.redirect(303, "/?reauth");
    if (!linking && !importing && !refreshing && active) return res.sendStatus(409);
    await attempts.delete(read(req, attempt));
    const browser = nonce(), state = nonce(), verifier = nonce();
    const from=req.query.from;
    const returnPath = refreshing ? "/settings" :
      (importing || (linking && name==="battlenet")) && ["dashboard","characters","guilds"].includes(from) ? "/"+from : "/";
    await attempts.set(digest(browser), { state, verifier, name, sessionKey, active, importing, refreshing, returnPath, until: now() + 10 * minute });
    res.cookie(attempt, browser, { ...cookie, maxAge: 10 * minute });
    res.redirect(303, selected.authorize(state, verifier, importing || (guildBeta && !active && name==="battlenet")));
  });
  app.get("/api/account/callback/:name", async (req, res) => {
    const key = read(req, attempt);
    const pending = hosted ? await attempts.take(key) : attempts.get(key);
    if (!pending || pending.name !== req.params.name || pending.state !== req.query.state) return res.sendStatus(400);
    if (!hosted) await attempts.delete(key);
    res.clearCookie(attempt, cookie);
    const { sessionKey, active, name } = pending;
    const valid = async () => {
      const current = await sessions.get(sessionKey);
      return read(req, session) === sessionKey && current?.actor === active?.actor &&
        current?.until === active?.until && (!active || (pending.importing || pending.refreshing ? active.until : active.freshUntil) > now());
    };
    if (!await valid()) return res.sendStatus(403);
    if (req.query.error) return res.redirect(303, pending.returnPath + "?cancelled");
    if (typeof req.query.code !== "string" || !req.query.code) return res.sendStatus(400);
    if(pending.refreshing){
      const info=await providers.get(name).exchange(req.query.code,pending.verifier);
      if(!active || !await valid())return res.sendStatus(403);
      const ok=await saveTag(active.actor,name,info);
      return res.redirect(303,"/settings?"+(ok?"refreshed":"refreshFailed"));
    }
    if (pending.importing) {
      const result = await battlenet.exchange(req.query.code, pending.verifier, async subject => {
        const owner = await accounts("verifyBattleNet", { actor: active.actor, subject });
        return await valid() && owner?.id === active.actor;
      });
      if (!await valid()) return res.sendStatus(403);
      if (result.characters) {
        const synced = await accounts("syncForever", {
          actor: active.actor, subject: result.subject, characters: result.characters,
        });
        if (!await valid() || synced?.id !== active.actor) return res.sendStatus(403);
        await saveTag(active.actor,name,result);
        active.sync = result.characters.length ? undefined : { empty: true };
      } else active.sync = result;
      if (hosted && active.sync) return res.redirect(303, pending.returnPath + "?sync=" +
        (active.sync.empty ? "empty" : active.sync.mismatch ? "mismatch" : "error"));
      return res.redirect(303, pending.returnPath);
    }
    const deny = reason => res.status(403).type("html").send(renderPlanner({
      path:"/", query:{[reason]:""}, providers, labels, hosted, guildBeta,
    }));
    let account,identity;
    if (guildBeta && !active) {
      const profile = name==="battlenet"
        ? await battlenet.exchange(req.query.code,pending.verifier,valid)
        : await provider.exchange(req.query.code,pending.verifier);
      identity=profile;
      if (!await valid() || !profile.subject) return deny("profileUnavailable");
      account = await accounts("betaLogin",{provider:name,subject:profile.subject,characters:profile.characters,discord:pending.discord});
      if (account?.verify && name==="discord") {
        // Carry the verified subject only in a fresh single-use server-side attempt.
        const browser=nonce(), state=nonce(), verifier=nonce();
        await attempts.set(digest(browser),{sessionKey,state,verifier,name:"battlenet",
          discord:profile.subject,discordTag:profile.tag,returnPath:"/",until:now()+10*minute});
        res.cookie(attempt,browser,{...cookie,maxAge:10*minute});
        return res.redirect(303,battlenet.authorize(state,verifier,true));
      }
      if (!account) return deny("guildRequired");
    } else {
      identity=await providers.get(name).exchange(req.query.code, pending.verifier);
      const subject=identity.subject;
      if (!await valid()) return res.sendStatus(403);
      account = active
        ? await accounts("link", { actor: active.actor, provider: name, subject })
        : await accounts(name, subject);
    }
    if (hosted && !guildBeta && !account?.plannerOwner && !account?.conflict) return deny("privateBeta");
    if (account?.conflict) return res.redirect(303, "/?conflict");
    if (!account || !await valid() || (active && account.id !== active.actor)) return res.sendStatus(403);
    await saveTag(account.id,name,identity);
    if(pending.discord)await saveTag(account.id,"discord",{subject:pending.discord,tag:pending.discordTag});
    if(!await valid())return res.sendStatus(403);
    await sessions.delete(sessionKey);
    const token = nonce(), maxAge = 8 * 60 * minute;
    await sessions.set(digest(token), { actor: account.id, freshUntil: now() + 10 * minute, until: now() + maxAge });
    res.cookie(session, token, { ...cookie, maxAge });
    res.redirect(303, pending.returnPath);
  });
  app.post("/characters/specs",express.urlencoded({extended:false,limit:"1kb"}),async(req,res)=>{
    const active=await sessions.get(read(req,session));
    if(!active)return res.sendStatus(401);
    const {id,key,mainSpec,offSpec,mainRole,offRole}=req.body || {};
    if(![mainRole,offRole].every(r=>r===undefined || ["","DPS","Healer","Tank"].includes(r)))return res.sendStatus(400);
    if(![id,key,mainSpec,offSpec].every(v=>typeof v==="string"))return res.sendStatus(400);
    const result=await accounts("setCharacterSpecs",{actor:active.actor,id,key,mainSpec,offSpec,mainRole,offRole});
    return res.sendStatus(result?.saved?200:403);
  });
  app.post("/settings/time",express.urlencoded({extended:false,limit:"1kb"}),async(req,res)=>{
    const active=await sessions.get(read(req,session));
    if(!active)return res.sendStatus(401);
    const mode=req.body?.mode;
    if(!["auto","local","server"].includes(mode))return res.sendStatus(400);
    const result=await accounts("setTimeDisplay",{actor:active.actor,mode});
    return res.redirect(303,result?.saved?"/settings?saved":"/settings?failed");
  });
  app.post("/api/account/logout", async (req, res) => {
    await sessions.delete(read(req, session));
    await attempts.delete(read(req, attempt));
    res.clearCookie(attempt, cookie).clearCookie(session, cookie).redirect(303, "/");
  });
  app.get("/raid-time.js", (_req,res) => res.sendFile(fileURLToPath(new URL("./raid-time.js", import.meta.url))));
  app.get("/raid-board.js", (_req,res) => res.sendFile(fileURLToPath(new URL("./raid-board.js", import.meta.url))));
  app.use("/landscapes",express.static(fileURLToPath(new URL("./landscapes/",import.meta.url)),{index:false}));
  app.use("/role-icons",express.static(fileURLToPath(new URL("./role-icons/",import.meta.url)),{index:false}));
  for(const file of ["tooltip.js","guild-ui.js","roster-editor.js","spec-icon.js","raid-title.js","player-form.js","spec-picker.js","forever-specs.js","composition.js","history.js","composition.css","profile.css","profile.js","character-art.js","horizon.svg"]){
    app.get("/"+file,(_req,res)=>res.sendFile(fileURLToPath(new URL("./"+file,import.meta.url))));
  }
  const guestLimits=new Map();
  app.post(["/raids/lookup-player","/raids/history","/raids/backfill","/raids/draft","/raids/decline","/raids/compose","/raids/manual","/raids/remove","/raids/delete","/raids/restore","/raids/cancel","/raids/roster", "/raids/edit", "/raids/create", "/raids/signup", "/raids/withdraw", "/raids/place", "/raids/confirm-player","/raids/confirm", "/raids/attendance"],
    express.urlencoded({ extended: false, limit: "96kb" }), async (req, res) => {
      const active = await sessions.get(read(req, session));
      if (!active) return res.sendStatus(401);
      const action = req.path.split("/").at(-1);
      const input = req.body || {};
      if (Object.values(input).some(v => typeof v !== "string")) return res.sendStatus(400);
      delete input.verifiedGuest;
      delete input.verifiedHistory;
      delete input.verifiedAdditions;
      let additions=[];
      if(["compose","draft"].includes(action)&&input.additions){
        try{additions=JSON.parse(input.additions)}catch{return res.sendStatus(400)}
        if(!Array.isArray(additions)||additions.length>100)return res.sendStatus(400);
      }
      const pending=additions.filter(a=>a?.manual&&a.lookup);
      let archive;
      if(action==="history"){
        try{archive=JSON.parse(input.rows)}catch{return res.sendStatus(400)}
        if(!Array.isArray(archive))return res.sendStatus(400);
      }
      const guests=archive?.filter(r=>r?.source==="manual"&&r.lookup)||[];
      if(action==="lookup-player"||action==="manual"&&input.lookup==="1"||guests.length||pending.length){
        const account=await accounts("current",active.actor);
        const raid=account?.events?.find(e=>e.key===input.key);
        if(!raid?.manager||raid.cancelled)return res.sendStatus(403);
        const lookup=async name=>{
          let quota=guestLimits.get(active.actor);
          if(!quota||quota.until<=Date.now()){
            if(guestLimits.size>500)guestLimits.delete(guestLimits.keys().next().value);
            guestLimits.set(active.actor,quota={remaining:60,until:Date.now()+60000});
          }
          if(--quota.remaining<0)throw Error("Too many lookups");
          return lookupGuest?.(name);
        };
        try{
          if(action==="lookup-player")return res.json({character:await lookup(input.name)||null});
          if(action==="manual"){
            const c=await lookup(input.name);
            if(!c?.id||input.lookupId!==c.id)return res.status(409).json({saved:false,reason:"lookup"});
            Object.assign(input,{name:c.name,characterClass:c.characterClass,verifiedGuest:c.id,guest:"on"});
          }else{
            const verified=[];
            for(const r of pending){
              const c=await lookup(r.name);
              if(!c?.id||c.id!==r.lookup||c.characterClass!==r.characterClass)return res.status(409).json({saved:false,reason:"lookup"});
              verified.push(c);
            }
            input.verifiedAdditions=JSON.stringify(verified);
            for(const r of guests){
              const c=await lookup(r.name);
              if(!c?.id||c.id!==r.lookup||c.characterClass!==r.characterClass)return res.status(409).json({saved:false,reason:"lookup"});
              verified.push(c);
            }
            input.verifiedHistory=JSON.stringify(verified);
          }
        }catch{return res.status(503).json({saved:false,reason:"lookup"})}
      }
      if (action==="backfill"){
        const start=resolveStart(input.start), duration=intervalMinutes(input,"run");
        if(!start || +start>=Date.now() || duration===null || !input.icon)return res.redirect(303,"/raids/new?backfill&invalidTime&guild="+encodeURIComponent(input.guildKey||""));
        input.startsAt=start.toISOString();
        input.duration=String(duration);
      }
      if (action === "create" || action === "edit") {
        const start = resolveStart(input.start);
        const grouped = "runDays" in input;
        const offset = grouped ? intervalMinutes(input,"close") : deadlineMinutes(input.days, input.minutes);
        if(grouped){
          const duration=intervalMinutes(input,"run"),confirm=intervalMinutes(input,"confirm");
          if(duration===null || confirm===null || !input.icon || offset===null) return res.sendStatus(400);
          input.duration=String(duration);
          input.confirmMinutes=String(confirm);
          delete input.hours;
        }
        if (action === "edit" && (!start || offset === null)) return res.redirect(303, "/raids/" + encodeURIComponent(input.key || "") + "?edit&invalidTime");
        if (offset === null) return res.redirect(303, "/raids/new?deadline");
        input.deadline = String(offset);
        if (!start || (action === "create" && +start <= Date.now())) return res.redirect(303, "/raids/new?invalidTime");
        input.startsAt = start.toISOString();
      }
      const result = await accounts("raidAction", { actor: active.actor, action, input });
      if(action==="history"||(["manual","remove"].includes(action)&&input.planner==="1"))return res.status(result?.saved?200:409).json({saved:!!result?.saved,reason:result?.reason});
      if(action==="backfill")return res.redirect(303,result?.saved?"/raids/"+result.key+"?plan":"/raids/new?backfill&failed");
      if(action==="draft" || (action==="compose" && input.planner==="1"))return res.status(result?.saved?200:409).json(result || {saved:false});
      if (!result?.saved) {
        const target = action === "create" ? "/raids/new" : "/raids/" + encodeURIComponent(input.key || "");
        const reason = ["overlap","expired","deadline","capacity","assigned","stale","alreadySigned","duty"].includes(result?.reason) ? result.reason : "failed";
        return res.redirect(303, target + (action === "edit" ? "?edit&" : "?") + reason);
      }
      if(action==="delete")return res.redirect(303,"/dashboard");
      res.redirect(303, "/raids/" + result.key + (["manual","remove"].includes(action)?"?plan":"?saved"));
    });
  app.use("/class-icons", express.static(fileURLToPath(new URL("./class-icons/", import.meta.url)), { index: false }));
  app.get("/guild-images.js", (_req,res) => res.sendFile(fileURLToPath(new URL("./guild-images.js", import.meta.url))));
  const imagePath = "/guilds/:slug/images/:kind";
  app.post("/guilds/register",rateLimit({windowMs:minute,max:10}),express.urlencoded({extended:false,limit:"1kb"}),async(req,res)=>{
    const active = await sessions.get(read(req,session));
    if (!active) return res.sendStatus(401);
    if (!(await accounts("current",active.actor))?.plannerOwner) return res.sendStatus(403);
    try {
      const guild = await lookupGuild(req.body?.name);
      const result = await accounts("registerGuild",{actor:active.actor,guild});
      if (result?.saved) return res.redirect(303,"/guilds/"+(guild.key==="forever:us:35728"?"kden":encodeURIComponent(guild.key))+"?registered");
    } catch {
      // Keep upstream errors and OAuth details private.
    }
    return res.redirect(303,"/guilds?registrationFailed");
  });
  app.post("/guilds/:slug/leadership", express.urlencoded({ extended:false, limit:"2kb" }), async (req,res) => {
    const active = await sessions.get(read(req, session));
    if (!active) return res.sendStatus(401);
    const { slug } = req.params;
    const key = slug === "kden" ? "forever:us:35728" : slug;
    const { id, field, enabled } = req.body || {};
    if (!["true","false"].includes(enabled)) return res.sendStatus(400);
    const result = await accounts("setLeadership", { actor:active.actor, key, id, field, enabled:enabled === "true" });
    if (!result?.saved) return res.sendStatus(403);
    if (req.get("accept") === "application/json") return res.sendStatus(204);
    res.redirect(303, "/guilds/" + encodeURIComponent(slug) + "/admin?updated=leadership#leadership");
  });
  app.all(imagePath, async (req, res, next) => {
    const active = await sessions.get(read(req, session));
    if (!active) return res.sendStatus(401);
    const { slug, kind } = req.params;
    if (!["icon","banner"].includes(kind)) return res.sendStatus(404);
    const key = slug === "kden" ? "forever:us:35728" : slug;
    const info = { actor: active.actor, key, kind };
    if (req.method === "GET") {
      const image = await accounts("guildImage", { ...info, operation:"read" });
      if (!image?.data) return res.sendStatus(image?.status || 403);
      return res.type("image/webp").send(Buffer.from(image.data, "base64"));
    }
    if (req.method !== "POST") return res.sendStatus(405);
    const rights = await accounts("guildPage", { actor: active.actor, key });
    if (!rights?.canBrand) return res.sendStatus(403);
    res.locals.info = info;
    next();
  });
  app.post(imagePath, rateLimit({windowMs: minute, max: 15}),
    express.raw({ type: ["image/jpeg","image/png","image/webp"], limit:"5mb", inflate:false }),
    async (req,res) => {
      const remove = req.query.remove === "1";
      if (!remove && !Buffer.isBuffer(req.body)) return res.sendStatus(415);
      const image = await accounts("guildImage", { ...res.locals.info, operation: remove ? "remove" : "save",
        data: remove ? undefined : req.body.toString("base64") });
      res.sendStatus(image?.status || 403);
    });
  app.use(imagePath, (err,_req,res,_next) => res.sendStatus(err.status === 413 ? 413 : 400));
  app.get(["/owner/components.js","/owner/style-guide","/owner/components","/owner/accounts", "/", "/dashboard", "/characters", "/settings", "/raids/new", "/raids/:key", "/guilds", "/guilds/:slug", "/guilds/:slug/roster", "/guilds/:slug/planner", "/guilds/:slug/admin", "/api/account/me"], async (req, res) => {
    const key = read(req, session);
    const active = await sessions.get(key);
    let account = active && await accounts("current", active.actor);
    if (active && !account) {
      await sessions.delete(key);
      res.clearCookie(session, cookie);
    }
    const owner=account?.plannerOwner;
    const view=owner && viewing(req);
    const unlinked = view?.role === "unlinked";
    const sample = unlinked
      ? {account:{providers:["discord"],characters:[],guilds:[],events:[]},guild:{available:false,members:[]}}
      : view && await accounts("preview",{actor:active.actor,...view});
    if (view && !sample) return res.clearCookie(viewCookie,cookie).redirect(303,"/dashboard");
    if (sample) account=sample.account;
    if (req.path === "/api/account/me") return account ? res.json(account) : res.sendStatus(401);
    if (req.path !== "/" && !account) return res.redirect(303, "/");
    if(req.path.startsWith("/owner/") && (!owner || sample || !active))return sendError(req,res,403);
    if(req.path==="/owner/components.js")return res.sendFile(fileURLToPath(new URL("./explorer.js",import.meta.url)));
    if(req.path==="/owner/components"){
      res.set("Content-Security-Policy",res.get("Content-Security-Policy")+"; frame-src 'self'");
      return res.type("html").send(componentExplorer());
    }
    let directoryRows;
    if(req.path==="/owner/accounts"){
      if(!owner || sample || !active)return sendError(req,res,403);
      directoryRows=await accounts("accountDirectory",{actor:active.actor});
      if(!Array.isArray(directoryRows))return sendError(req,res,403);
    }
    const target=req.params.slug==="kden" ? "forever:us:35728" : req.params.slug;
    const raid=req.params.key && account?.events?.find(e=>e.key===req.params.key);
    const focus=target || raid?.guildKey;
    if (sample && ((target && target!==view.key) || (req.params.key && !raid) ||
        (!sample.guild.canManage && (req.path.endsWith("/admin") || req.path==="/raids/new" || "edit" in req.query || "duplicate" in req.query)))) {
      return res.redirect(303,"/dashboard");
    }
    const guild=sample?.guild || (account && (focus && focus!=="forever:us:35728"
      ? await accounts("guildPage",{actor:account.id,key:focus})
      : await accounts("kden",account.id)));
    if (["/guilds","/","/dashboard"].includes(req.path) && account?.guilds) {
      const cards=await Promise.all(account.guilds.map(async member=>{
        const page=member.kden || member.key===guild?.key ? guild :
          await accounts("guildPage",{actor:account.id,key:member.key}).catch(()=>null);
        if (!page?.available) return member;
        if(req.path!=="/guilds")return {...member,banner:page.banner,icon:page.icon??member.icon};
        const mine=page.members.filter(c=>c.mine || member.characterIds?.includes(c.id));
        const rank=["Guild Master","Officer"].find(r=>mine.some(c=>c.inferred===r)) || "Member";
        return {...member,rank,raidLeader:mine.some(c=>c.raidLeader),editor:mine.some(c=>c.editor),banner:page.banner,icon:page.icon,raiders:page.members.length};
      }));
      account={...account,guilds:cards};
    }
    const picker=owner && (unlinked || guild?.available) ? {view,selected:sample?.selected} : null;
    if (req.path.startsWith("/guilds/") && !guild?.available) return res.redirect(303, "/");
    if (req.path.endsWith("/roster") && "character" in req.query &&
        !guild.members.some(c=>c.name === req.query.character)) return sendError(req,res,404);
    if (req.path.endsWith("/planner") && (!guild?.canManage || sample)) return sendError(req,res,403);
    if (req.path.endsWith("/admin") && !guild?.canBrand) return sendError(req,res,403);
    if (req.path === "/raids/new" && !guild?.canManage && !account.guilds?.some(g => g.canManage)) return sendError(req,res,403);
    if (req.params.key && !account.events?.some(e => e.key === req.params.key)) return sendError(req,res,404);
    if (req.params.key && ("edit" in req.query || "duplicate" in req.query || req.query.attendance==="edit") && !account.events.find(e => e.key === req.params.key)?.manager) return sendError(req,res,403);
    if(raid && "plan" in req.query){
      if (!raid.manager || sample || raid.cancelled || !raid.template || (!raid.past && !raid.pool)) return sendError(req,res,403);
      const runs=(raid.past?[raid]:account.events.filter(e=>e.manager && !e.cancelled && !e.past && e.guildKey===raid.guildKey &&
        e.pool===raid.pool && e.templateKey===raid.templateKey)).map(e=>({
          key:e.key,title:e.title,icon:e.icon,revision:e.revision,startsAt:e.startsAt,confirmBy:e.confirmBy,
          duration:e.duration,draft:raid.past?undefined:e.draft,published:e.published,template:e.template,
          rows:e.signups.map(({id,name,characterClass,status,role,spec,flexRole,flexSpec,assignment,slot,duty,confirmed,manual,verifiedProfile,override,link,msRole,historySpec,attended,group,guest})=>
            ({id,name,characterClass,status,role,spec,flexRole,flexSpec,assignment,slot,duty,confirmed,manual,verifiedProfile,override,link,msRole,historySpec,attended,group,guest}))
        }));
      const members=guild?.canManage && guild.key===raid.guildKey
        ? guild.members.map(({id,name,characterClass,specs,mainSpec,mainRole,offSpec,offRole})=>({id,name,characterClass,specs,mainSpec,mainRole,offSpec,offRole})) : [];
      const guildSlug=raid.guildKey==="forever:us:35728"?"kden":encodeURIComponent(raid.guildKey);
      const data=JSON.stringify({runs,key:raid.key,members,historical:!!raid.past,guildName:raid.guildName,guildSlug,timeDisplay:account.timeDisplay}).replaceAll("<","\\u003c");
      return res.type("html").send('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Raid Planner · Shadowform</title><link rel="stylesheet" href="/composition.css"><body><main class="wrap" id="planner"></main><dialog id="modal"></dialog><script type="application/json" id="data">'+data+'</script><script type="module" src="/'+(raid.past?"history":"composition")+'.js"></script></body></html>');
    }
    let profile;
    if ("character" in req.query && (req.path==="/characters" || req.path.endsWith("/roster"))) {
      const personal=req.path==="/characters";
      const member=personal?null:guild.members.find(c=>c.name===req.query.character);
      const own=account.characters?.find(c=>c.blizzardId && c.blizzardId===(personal?req.query.character:member?.id));
      if(!own && !member)return sendError(req,res,404);
      const name=member?.name || [own.firstName,own.lastName].filter(Boolean).join(" ");
      const id=own?.blizzardId || member?.id;
      const home=personal?account.guilds?.find(g=>g.characterIds?.includes(id)):guild;
      profile={...member,...own,name,id,home,personal,editable:!!(!sample && id && (own || guild?.canManage)),
        mine:!!own,media:await getMedia?.(name,id) || {}};
    }
    const html=renderPlanner({profile,directoryRows, panelScope:active && !view ? digest("dashboard:"+active.actor) : "",
      path: req.path, query: req.query, account, guild, picker, sync: sample ? null : active?.sync || (hosted && ["empty","error","mismatch"].includes(req.query.sync) ? {[req.query.sync]:true} : null), providers, labels, hosted, guildBeta,
    });
    // A preview left open in another tab must not post after exiting.
    res.type("html").send(sample ? html.replace(/(<form\b[^>]*?action=")\/(?!view-as"|api\/account\/logout")[^"]*"/gi, '$1/preview-blocked" inert') : html);
    if (active && ["/", "/dashboard", "/characters"].includes(req.path)) delete active.sync;
  });
  app.use((req,res) => sendError(req,res,404));
  app.use((error,req,res,next) => {
    if (res.headersSent) return next(error);
    if (!pageRequest(req)) return res.status(502).send("Sign-in unavailable. Return to the start page and try again.");
    if (error.status >= 400 && error.status < 500) return res.sendStatus(error.status);
    return sendError(req,res,500);
  });
  return app;
}
