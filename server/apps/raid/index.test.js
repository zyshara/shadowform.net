// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import express from "express";
import { request } from "node:http";
import { listen, get } from "../../test/http.js";
import { registerPlanner, client, refreshRosters } from "./index.js";

const host="raid.shadowform.net", origin="https://"+host;
const config={SF_PLANNER_MODE:"owner",SF_PLANNER_CMS_URL:"https://cms.invalid",
  SF_PLANNER_SERVICE_TOKEN:"t".repeat(60),DISCORD_CLIENT_ID:"123",DISCORD_CLIENT_SECRET:"test",
  BATTLENET_CLIENT_ID:"test",BATTLENET_CLIENT_SECRET:"test"};
const servers=[];
async function web(settings=config) {
  const app=express();
  app.set("trust proxy","loopback");
  registerPlanner(app,settings);
  app.use((_req,res)=>res.sendStatus(418));
  const server=await listen(app);
  servers.push(server);
  return server;
}
afterEach(async()=>{
  vi.unstubAllGlobals();
  await Promise.all(servers.splice(0).map(s=>new Promise(resolve=>s.close(resolve))));
});
const tls={"x-forwarded-proto":"https"};
function post(server,path,cookie=""){
  return new Promise((resolve,reject)=>{
    const req=request({hostname:"127.0.0.1",port:server.address().port,path,method:"POST",
      headers:{host,origin,cookie,...tls}},res=>{res.resume();resolve(res)});
    req.on("error",reject);
    req.end();
  });
}
it("isolates the planner by hostname, HTTPS and explicit owner flag", async()=>{
  const off=await web({});
  expect((await get(off,"/",host,tls)).status).toBe(404);
  const server=await web();
  expect((await get(server,"/",host)).status).toBe(503);
  expect((await get(server,"/dashboard","shadowform.net",tls)).status).toBe(418);
  expect((await get(server,"/api/account/me","redspear.shadowform.net",tls)).status).toBe(418);
  expect((await get(server,"/api/probe",host,tls)).status).toBe(404);
  const home=await get(server,"/",host,tls);
  expect(await home.text()).toContain("Private beta");
  vi.stubGlobal("fetch",async()=>Response.json({},{status:503}));
  const unavailable=await web();
  const login=await post(unavailable,"/api/account/login/battlenet");
  expect(login.statusCode).toBe(502);
});
it("supports a callback and session across separate web processes, blocks replay and signs out",async()=>{
  const saved=new Map();
  const owner={id:"owner",plannerOwner:true,providers:["discord"],characters:[],guilds:[]};
  vi.stubGlobal("fetch",async(url,options)=>{
    if (url.includes("discord.com")) return Response.json(url.endsWith("/token") ?
      {access_token:"example",token_type:"Bearer",scope:"identify"} : {id:"12345"});
    expect(url).toBe("https://cms.invalid/api/internal/planner");
    expect(options.redirect).toBe("error");
    expect(options.headers.Authorization).toBe("Bearer "+config.SF_PLANNER_SERVICE_TOKEN);
    const {action,value}=JSON.parse(options.body);
    let result;
    if(action==="state"){
      const key=value.kind+value.key;
      result=saved.get(key) || null;
      if(value.op==="set"){saved.set(key,value.data);result=true}
      if(["take","delete"].includes(value.op))saved.delete(key);
    }else if(action==="current"||action==="discord")result=owner;
    else result={available:false};
    return Response.json({result});
  });
  const a=await web(), b=await web();
  const begin=await post(a,"/api/account/login/discord");
  const authorize=new URL(begin.headers.location);
  expect(authorize.searchParams.get("redirect_uri")).toBe(origin+"/api/account/callback/discord");
  const cookie=begin.headers["set-cookie"][0].split(";")[0];
  const path="/api/account/callback/discord?state="+authorize.searchParams.get("state")+"&code=test";
  const done=await get(b,path,host,{...tls,cookie});
  expect(done.status).toBe(303);
  const issued=done.headers.get("set-cookie").at(-1);
  expect(issued).toMatch(/^__Host-zzrp_session=.*HttpOnly.*Secure.*SameSite=Lax/);
  expect((await get(a,path,host,{...tls,cookie})).status).toBe(400);
  const headers={...tls,cookie:issued.split(";")[0]};
  expect((await get(a,"/dashboard",host,headers)).status).toBe(200);
  await post(b,"/api/account/logout",headers.cookie);
  expect((await get(a,"/dashboard",host,headers)).status).toBe(303);
});
it("uses an exclusive roster lease and rejects plaintext service URLs",async()=>{
  expect(()=>client({...config,SF_PLANNER_CMS_URL:"http://cms.invalid"})).toThrow();
  const lookupGuild=vi.fn(async()=>({key:"k"}));
  let claimed=false;
  const accounts=async action=>{
    if(action==="guildList")return [{key:"k",name:"Example"}];
    if(action==="state"){if(claimed)return false;claimed=true;return true}
    return {saved:true};
  };
  await Promise.all([1,2].map(()=>refreshRosters({accounts,lookupGuild})));
  expect(lookupGuild).toHaveBeenCalledTimes(1);
});

it("requires a Battle.net roster check for new Discord users before issuing a guild session",async()=>{
  const state=new Map();
  let eligible=false;
  vi.stubGlobal("fetch",async(url,options)=>{
    if(url.endsWith("/token")) return Response.json({access_token:"test",token_type:"Bearer",scope:"identify"});
    if(url.includes("discord.com")) return Response.json({id:"1723"});
    if(url.endsWith("/userinfo")) return Response.json({sub:"2345"});
    if(url.includes("blizzard.com")) return Response.json({wow_accounts:[{characters:[
      {id:33,name:"Example",level:60},{id:44,name:"Low",level:12}
    ]}]});
    const {action,value}=JSON.parse(options.body);
    if(action==="state"){
      const key=value.kind+value.key;
      let result=state.get(key)||null;
      if(value.op==="set"){state.set(key,value.data);result=true}
      if(["take","delete"].includes(value.op))state.delete(key);
      return Response.json({result});
    }
    expect(action).toBe("betaLogin");
    if(value.provider==="discord")return Response.json({result:{verify:true}});
    expect(value.discord).toBe("1723");
    expect(value.characters.map(c=>c.blizzardId)).toEqual(["33"]);
    return Response.json({result:eligible?{id:"member",plannerOwner:false}:null});
  });
  const server=await web({...config,SF_PLANNER_MODE:"guild"});
  const callback=(name,url,cookie)=>get(server,"/api/account/callback/"+name+"?code=test&state="+new URL(url).searchParams.get("state"),host,{...tls,cookie});
  for(eligible of [false,true]){
    const start=await post(server,"/api/account/login/discord");
    expect(start.statusCode).toBe(303);
    const next=await callback("discord",start.headers.location,start.headers["set-cookie"][0].split(";")[0]);
    expect(next.status).toBe(303);
    const target=next.headers.get("location");
    expect(new URL(target).searchParams.get("scope")).toContain("wow.profile");
    const cookie=next.headers.get("set-cookie").at(-1).split(";")[0];
    const done=await callback("battlenet",target,cookie);
    expect(done.status).toBe(eligible?303:403);
    if(!eligible)expect(await done.text()).toContain("KDEN or CUZZOS");
    expect([...state.keys()].some(k=>k.startsWith("session"))).toBe(eligible);
  }
});
