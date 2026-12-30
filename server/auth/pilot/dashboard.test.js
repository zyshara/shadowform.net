// @vitest-environment node
import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dashboardSpec, summaries } from "./calendar.js";
import { renderPlanner } from "./planner.js";
import { specLandscape } from "./character-art.js";
import { ticketCountdown } from "./raid-time.js";

const raid = {
  key:"sample", guildKey:"g1", guildName:"Example", title:"Night run", icon:"🌙",
  startsAt:"2032-01-04T06:00:00Z", duration:75, choices:[1], open:true, signups:[]
};
const render = (events,path="/dashboard") => renderPlanner({
  account:{providers:[],events,guilds:[{name:"Example",key:"g1",characterIds:[1]}]},
  providers:new Map(),labels:new Map(),path,query:{}
});

it.each(["/","/dashboard"])("uses the dashboard masthead and agenda at %s",path=>{
  const html=render([raid],path);
  expect(html).toContain('class="mastPreview"');
  expect(html).toContain('class="event agendaTicket" data-duration="75"');
  expect(html).toContain('href="/raids/sample#signup"');
  expect(html).toContain('class="raidAction button" data-tip="Choose your character and spec for this raid."');
  expect(html).toContain("🌙 Night run");
});
it("keeps other players' raids out of My Upcoming Raids and lists mine only once",()=>{
  const mine={...raid,key:"mine",signups:[{mine:true,name:"Me",status:"Available"}]};
  const html=render([mine,{...raid,signups:[{mine:false,name:"Someone else"}]},{...mine,key:"old",past:true}]);
  const [upcoming,guild]=html.split('<section class="guildSection">');
  expect(upcoming).toContain('href="/raids/mine"');
  expect(upcoming).not.toMatch(/href="\/raids\/(sample|old)/);
  expect(guild).toContain('href="/raids/sample#signup"');
  expect(guild).not.toContain('href="/raids/mine');
});
it.each(["Guild-only","PUG-friendly","Public","Invite-only"])("shows visibility on guild openings and omits redundant Guild-only on personal tickets (%s)",visibility=>{
  const event={...raid,visibility};
  const html=render([event,{...event,key:"mine",signups:[{mine:true,name:"Me",status:"Available"}]}]);
  expect(html.split(visibility).length-1).toBe(visibility==="Guild-only"?1:2);
  expect(summaries([event],"",{showCounts:false})).toContain(visibility);
});
it("shares the masthead with Characters without adding dashboard raids",()=>{
  const page=render([raid],"/characters");
  expect(page).toContain('class="mastPreview"');
  expect(page).not.toContain("My Upcoming Raids");
  expect(page).not.toContain("Night run");
  expect(render([],"/settings")).not.toContain('class="mastPreview"');
  expect(summaries([raid],"",{showCounts:false})).not.toContain("agendaTicket");
});

it("uses one proportional landscape and preserves ordered tints and class defaults",()=>{
  const pair=specLandscape("Priest","Shadow Magic","Holy");
  expect(pair).toContain("chapel.webp");
  expect(pair).toContain("center/cover");
  expect(pair).not.toEqual(specLandscape("Priest","Holy","Shadow Magic"));
  expect(specLandscape("Mage","Fire")).toBe("");
  expect(specLandscape("Priest",null,"Holy")).toContain("#ffffff");
  expect(specLandscape("Priest","Holy","Balance")).toEqual(specLandscape("Priest","Holy"));
  expect(specLandscape("Druid")).toContain("#ff7d0a");
  expect(specLandscape("Druid",null,"Feral Combat (Bear)")).not.toContain("bear.webp");
  expect(specLandscape("Druid","Feral Combat")).not.toContain("<img");
  for(const form of ["Bear","Cat"]){
    const main="Feral Combat ("+form+")";
    const other=form==="Bear"?"Cat":"Bear";
    const art=specLandscape("Druid",main,"Feral Combat ("+other+")");
    expect(art).toContain("world-tree.webp");
    expect(art.indexOf(form.toLowerCase()+".webp")).toBeGreaterThan(0);
    expect(art.indexOf(other.toLowerCase()+".webp")).toBeGreaterThan(art.indexOf(form.toLowerCase()+".webp"));
    expect(specLandscape("Druid",main,main).match(/<img/g)).toHaveLength(1);
  }
});

it("renders only owned rows and separates Feral role tooltips from short spec names",()=>{
  const characters=[
    {blizzardId:"1",firstName:"Sprout",characterClass:"Druid",mainSpec:"Feral Combat",mainRole:"Tank",offSpec:"Restoration"},
    {blizzardId:"2",firstName:"Snow",characterClass:"Mage"}
  ];
  const html=renderPlanner({path:"/characters",query:{},providers:new Map(),labels:new Map(),
    account:{characters,providers:["battlenet"],guilds:[{key:"k",name:"Friends",characterIds:["1"],members:[{name:"Someone Else"}]}]}});
  expect(html.match(/class="landscapeRow"/g)).toHaveLength(2);
  expect(html).not.toContain("Someone Else");
  expect(html).toContain("/landscapes/bear.webp");
  expect(html).toContain('data-tip="Feral Combat (Bear) · Tank"');
  expect(html).toContain("Feral</span>");
  expect(html).toContain("/characters?character=2#set-spec");
  expect(html).toContain("Unguilded");
});
it("keeps closed dashboard tickets viewable without a signup prompt or closure label",()=>{
  const html=render([{...raid,open:false,signups:[{mine:true,name:"Example",status:"Available"}]}]);
  expect(html).toContain('href="/raids/sample"');
  expect(html).toContain("Signed Up");
  expect(html).toContain('data-tip="Waiting for roster placement."');
  expect(html).not.toMatch(/signups closed|sample#signup/i);
});
it("keeps cancellations visible without countdown or signup",()=>{
  const html=render([{...raid,signups:[{mine:true,name:"Me"}],cancelled:true,cancelReason:"<weather>"}]);
  expect(html).toContain("&lt;weather&gt;");
  expect(html).not.toContain('class="ticketRelative"');
  expect(html).not.toContain('href="/raids/sample#signup"');
});
it("shows assigned duty and spec, preserving the signup choice when unplaced",()=>{
  const first={mine:true,id:1,name:"First",characterClass:"Druid",spec:"Feral Combat",role:"DPS"};
  const second={...first,id:2,name:"Second",assigned:{role:"Tank",spec:"Feral Combat"},duty:"Off Tank",assignment:"flex",ticket:"test"};
  const html=render([{...raid,signups:[first,second]}]);
  expect(html).toContain("Off Tank");
  expect(html).toContain("/role-icons/Tank.svg");
  expect(html).not.toContain("/role-icons/Melee.svg");
  expect(html.match(/class="playing"/g)).toHaveLength(1);
  expect(html).toContain('href="/raids/sample#confirm-spot"');
  expect(html.match(/class="event agendaTicket"/g)).toHaveLength(1);
});
it("escapes unknown specializations and avoids constructing icon URLs from them",()=>{
  expect(dashboardSpec("Mage","<unexpected>","DPS")).toContain("&lt;unexpected&gt;");
  expect(dashboardSpec("Mage","<unexpected>","DPS")).not.toContain("<unexpected>");
});
it.each([[1,1,"Starts tomorrow"],[1,0,"Starts in 1 minute"],[0.5,0,"Starts in under a minute"],
 [120,0,"Starts in 2 hours"],[0,0,"In progress"],[-74,-1,"In progress"],[-75,-1,"Ended"]])(
 "calculates a ticket at %s minutes, day offset %s",(minutes,diff,label)=>{
   const now=new Date(raid.startsAt);
   expect(ticketCountdown(new Date(+now+minutes*60000),now,diff,raid.duration)).toBe(label);
 });

it("uses only personal characters and resolves both Feral variants on dashboard cards",()=>{
  const html=renderPlanner({path:"/dashboard",query:{},labels:new Map(),providers:new Map(),
    guild:{members:[{name:"Guild Stranger"}]},account:{providers:[],guilds:[],characters:[
      {firstName:"Bear",characterClass:"Druid",blizzardId:"11",mainSpec:"Feral Combat",mainRole:"Tank",offSpec:"Feral Combat",offRole:"DPS"},
      {firstName:"Unknown",characterClass:"Druid",blizzardId:"12",mainSpec:"Feral Combat"},
      {firstName:"New",characterClass:"Mage",blizzardId:"13"}
    ]}});
  expect(html.match(/class="specCard"/g)).toHaveLength(3);
  expect(html).toContain("Feral Combat (Bear) · Tank");
  expect(html).toContain("Feral Combat (Cat) · Melee DPS");
  const panel=html.split('<section class="myChars" data-skin="framed">')[1].split("</section>")[0];
  expect(panel).toContain('/role-icons/Bear.jpg');
  expect(panel).toContain('/role-icons/Tank.svg">Tank<');
  expect(panel).toContain('/role-icons/Melee.svg">DPS<');
  expect(html).toContain("Role needed");
  expect(html).toContain('/characters?character=13#set-spec');
  expect(html).not.toMatch(/Guild Stranger|Refresh characters|data-tip="Main Spec"/);
});

it("limits dashboard skin overrides to paint tokens so spacing stays in the base layout",()=>{
  const css=readFileSync(new URL("./dashboard.css",import.meta.url),"utf8");
  const rules=[...css.matchAll(/[^{}]*\[data-skin[^{}]*\{([^{}]*)\}/g)];
  expect(rules.length).toBeGreaterThan(0);
  for(const [,body] of rules){
    for(const declaration of body.split(";").map(s=>s.trim()).filter(Boolean))
      expect(declaration).toMatch(/^--card-(fill|edge|divider)\s*:/);
  }
});

it.each([true,false])("shows only the placed alt when confirmed=%s, independent of signup order",confirmed=>{
  const alt={mine:true,name:"Chosen",assignment:"primary",ticket:"t",confirmed};
  const other={mine:true,name:"Alternative",status:"Available"};
  for(const signups of [[alt,other],[other,alt]]){
    const html=render([{...raid,signups}]);
    expect(html).toContain("Chosen");
    expect(html).not.toContain("Alternative");
    expect(html).toContain(confirmed?"✓ Confirmed":"Confirm Spot");
    expect(signups).toHaveLength(2);
  }
  const pending=render([{...raid,signups:[other,{...alt,confirmed:false,assignment:null}]}]);
  expect(pending.match(/class="playing"/g)).toHaveLength(2);
});
it("groups eligible raids by membership and keeps external runs separate",()=>{
  const outside={...raid,guildKey:"other",guildName:"Elsewhere",visibility:"PUG-friendly"};
  const events=[{...raid,visibility:"Guild-only",template:{name:"Onyxia",size:40}},
    {...outside,key:"public"},...[{open:false},{choices:[]},{past:true},{cancelled:true}].map((v,i)=>({...outside,...v,key:"blocked"+i}))];
  const html=renderPlanner({path:"/dashboard",query:{},providers:new Map(),labels:new Map(),
    account:{events,providers:[],guilds:[{key:"g1",name:"Alpha",banner:true,icon:true},{key:"g2",name:"Beta"}]}});
  expect(html.match(/class="guildHostLink"/g)).toHaveLength(2);
  expect(html.match(/class="headerArt"/g)).toHaveLength(1);
  expect(html).toContain('/guilds/g1/images/banner');
  expect(html).toContain('<small>Guild-only</small><span>Onyxia 40m</span>');
  expect(html).not.toContain('/raids/blocked');
  const outsideList=html.split('<h2>Other Raids Available</h2>')[1];
  expect(outsideList).toContain('/raids/public#signup');
  expect(outsideList).not.toContain('/raids/sample');
});
