import {guestLookup} from "../../auth/pilot/guest-lookup.js";
import {characterMedia} from "../../auth/pilot/character-media.js";
import { createPilot } from "../../auth/pilot/app.js";
import { discordProvider, digest } from "../../auth/pilot/discord.js";
import { battleNetProvider } from "../../auth/pilot/battlenet.js";
import { fetchForeverGuild } from "../../auth/pilot/kden.js";
import { matchesAppHost, getApp } from "#lib/appsConfig.js";

export function client(env, request = fetch) {
  const endpoint = new URL(env.SF_PLANNER_CMS_URL);
  const token = env.SF_PLANNER_SERVICE_TOKEN;
  if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password ||
      endpoint.pathname !== "/" || endpoint.search || endpoint.hash || !token || token.length < 43)
    throw Error("Invalid planner service configuration");
  return async (action,value) => {
    const body = JSON.stringify({action,value});
    // Large base64 artwork exceeds Strapi's shared JSON parser limit.
    const type = Buffer.byteLength(body)>900000 ? "application/octet-stream" : "application/json";
    const response = await request(endpoint.origin+"/api/internal/planner",{
      method:"POST",headers:{"Content-Type":type,Authorization:"Bearer "+token},
      body,redirect:"error",signal:AbortSignal.timeout(8000)
    });
    if (!response.ok) throw Error("Planner service unavailable");
    return (await response.json()).result;
  };
}

export function persistence(accounts) {
  function store(kind) {
    const call = (op,key,data) => accounts("state",{kind,op,key,data});
    return {
      get:key=>key===digest("") ? undefined : call("get",key),
      take:key=>call("take",key),
      delete:key=>key===digest("") ? undefined : call("delete",key),
      async set(key,data) {
        if (!await call("set",key,data)) throw Error("Could not persist planner state");
      }
    };
  }
  return {sessions:store("session"),attempts:store("attempt")};
}

function setup(env) {
  const origin = "https://"+getApp("raid").canonicalHost;
  const accounts = client(env);
  const provider = discordProvider(env.DISCORD_CLIENT_ID,env.DISCORD_CLIENT_SECRET,fetch,origin);
  const battlenet = battleNetProvider(env.BATTLENET_CLIENT_ID,env.BATTLENET_CLIENT_SECRET,fetch,origin);
  const lookupGuild = name=>fetchForeverGuild(name,env.BATTLENET_CLIENT_ID,env.BATTLENET_CLIENT_SECRET);
  return {lookupGuest:guestLookup(env.BATTLENET_CLIENT_ID,env.BATTLENET_CLIENT_SECRET),getMedia:characterMedia(env.BATTLENET_CLIENT_ID,env.BATTLENET_CLIENT_SECRET),guildBeta:env.SF_PLANNER_MODE==="guild",accounts,provider,battlenet,origin,lookupGuild,storage:persistence(accounts)};
}

export function registerPlanner(app, env = process.env) {
  let planner;
  const enabled = ["owner","guild"].includes(env.SF_PLANNER_MODE);
  if (enabled) {
    try { planner = createPilot(setup(env)); }
    catch { console.error("Planner disabled due to incomplete configuration"); }
  }
  app.use((req,res,next)=>{
    if (!matchesAppHost("raid",req)) return next();
    res.set({"X-Robots-Tag":"noindex, nofollow","Cache-Control":"no-store"});
    if (!planner || !req.secure) return res.sendStatus(enabled ? 503 : 404);
    return planner(req,res,()=>res.sendStatus(404));
  });
}

export async function refreshRosters({accounts,lookupGuild}) {
  const list = await accounts("guildList");
  for (const item of list) {
    try {
      const lease = {kind:"lease",op:"set",key:digest("sync:"+item.key),data:{until:Date.now()+600000}};
      if (!await accounts("state",lease)) continue;
      const guild = await lookupGuild(item.name);
      if (guild.key!==item.key || !(await accounts("refreshGuild",{guild})).saved) throw Error();
    } catch { console.warn("Planner roster refresh failed for",item.key); }
  }
}

export function startPlannerSync(env = process.env) {
  if (!["owner","guild"].includes(env.SF_PLANNER_MODE)) return;
  async function run() {
    try { await refreshRosters(setup(env)); }
    catch { console.warn("Planner synchronization unavailable"); }
    finally { setTimeout(run,30*60*1000).unref(); }
  }
  void run();
}
