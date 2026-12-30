import {specLandscape} from "./character-art.js";
import { characterPrompt, characterPromptCss } from "./character-prompt.js";
import {raidTitle} from "./raid-title.js";
import { resolveSpec, variantsFor, specLabel } from "./forever-specs.js";
import { specIcon, spots, rosterPanel, auditPanel } from "./raid-roster.js";
import { availableForSignup, dashboardHeader, dashboardEmpty, dashboardSpec, needsConfirmation, dashboard, detail, schedule, summaries, guildTag, times } from "./calendar.js";
import { displayTime, serverZone } from "./raid-time.js";
import { readFileSync } from "node:fs";
const css = readFileSync(new URL("./planner.css", import.meta.url), "utf8");
const dashboardCss = readFileSync(new URL("./dashboard.css",import.meta.url),"utf8");
const rosterCss = readFileSync(new URL("./raid-roster.css",import.meta.url),"utf8");
const art = readFileSync(new URL("./horizon.svg", import.meta.url), "utf8");
const title = "Zyshara's Zealous Raid Planner";
const guildPath = g => "/guilds/" + (g.kden ? "kden" : encodeURIComponent(g.key));
const colors = new Map(Object.entries({ Priest: "#fff", Mage: "#69ccf0", Rogue: "#fff569", Druid: "#ff9d41",
  Warlock: "#b39ddb", Warrior: "#c79c6e", Shaman: "#64aaff", Hunter: "#abd473", Paladin: "#f58cba" }));
const escape = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const color = name => colors.get(name) || "#dbbd8a";
const classIcon = (name, size = 22) => colors.has(name) ? `<img src="/class-icons/${name.toLowerCase()}.jpg" width="${size}" height="${size}" alt="">` : "";
const options = (items, selected) => items.map(item =>
  `<option ${selected === item ? "selected" : ""}>${escape(item)}</option>`).join("");
const text = value => typeof value === "string" ? value.trim().slice(0, 80) : "";
const group = (rows, key) => {
  const counts = new Map();
  for (const row of rows) counts.set(row[key], (counts.get(row[key]) || 0) + 1);
  return [...counts].sort((a,b) => b[1] - a[1]);
};
const cog = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8" stroke-width="3"/><circle cx="12" cy="12" r="10" stroke-width="3" stroke-dasharray="4 3.854"/></svg>`;
const seal = `<svg width="44" height="48" viewBox="0 0 44 48" aria-hidden="true" fill="none" stroke="currentColor">
  <path d="M22 2 40 12 37 33 22 46 7 33 4 12Z M22 6 36 14 33 31 22 41 11 31 8 14Z"/>
  <path fill="currentColor" stroke="none" d="M22 9 25 21 34 23 25 25 22 37 19 25 10 23 19 21Z"/></svg>`;

function rankLabel(c) {
  const rank = c.inferred === "Guild Master" ? '<span class="guildRank master">Guild Master</span>'
    : c.inferred === "Officer" ? '<span class="guildRank officer">Officer</span>' : "Member";
  return rank + (c.raidLeader ? ' · <span class="raidLeaderLabel">Raid Leader</span>' : "");
}

function treeLabel(c,spec,role){
  const variant=resolveSpec(c.characterClass,spec,role);
  if(spec && !variant && variantsFor(c.characterClass).some(v=>v.spec===spec)){
    return `<span class="treeLabel unresolved">${escape(spec)} · Role needed</span>`;
  }
  return spec ? `<span class="treeLabel">${specIcon(c.characterClass,spec,role)}${escape(variant?.label || spec)}</span>` : '<span class="emptySpec" aria-label="Not set">—</span>';
}
function characterProfile(c,account) {
  const events=account.events || [];
  const raids=[];
  function record(e,state,spec,role,link=true){
    raids.push({title:escape(raidTitle(e)),host:escape(e.guildName),when:new Date(e.startsAt).toISOString(),
      instance:e.template?escape(e.template.name+" "+e.template.size+"m"):"",
      path:link?"/raids/"+encodeURIComponent(e.key):"",state:escape(state),spec:escape(resolveSpec(c.characterClass,spec,role)?.label || spec),past:!!e.past});
  }
  for(const e of events){
    if(e.cancelled || (e.past && c.history))continue;
    const row=e.signups.find(s=>s.id && c.id?s.id===c.id:
      s.name===c.name && s.characterClass===c.characterClass && !s.guest && (!c.mine || s.mine));
    if(!row)continue;
    if(e.past && !["Present","Late"].includes(row.attended) &&
      (!(c.mine || e.manager) || !["Absent","Excused"].includes(row.attended)))continue;
    if(!e.past && row.status==="Absent")continue;
    record(e,e.past?row.attended:row.placement || row.status,row.historySpec || row.assigned?.spec || row.spec,
      row.msRole || row.duty || row.assigned?.role || row.role);
  }
  for(const r of c.history || [])record({...r,past:true},r.attended,r.spec,r.role,events.some(e=>e.key===r.key));
  const home=c.home;
  const variants=variantsFor(c.characterClass);
  const selection=(tree,role)=>resolveSpec(c.characterClass,tree,role)?.label ||
    (variants.some(v=>v.spec===tree)?tree:"");
  const data={name:escape(c.name),cls:escape(c.characterClass),color:color(c.characterClass),media:c.media,
    bio:escape(["Level "+(c.level||60),c.race,c.characterClass,c.faction].filter(Boolean).join(" · ")),
    region:escape(c.ruleset || "PvP"),home:escape(home?.name),homeUrl:home?guildPath(home):"",
    guild:home?.icon?guildPath(home)+"/images/icon":"",mode:account.timeDisplay,
    edit:c.editable?{id:c.id,key:c.mine?"":home.key}:null,
    variants,icons:Object.fromEntries(variants.map(v=>[v.label,specIcon(c.characterClass,v.spec,v.role)])),
    current:[selection(c.mainSpec,c.mainRole),selection(c.offSpec,c.offRole)],raids};
  return `<link rel="stylesheet" href="/profile.css"><div class="memberProfile"><div id="sheet">${escape(c.name)}</div></div>
    <dialog id="editor" aria-labelledby="editHeading"></dialog>
    <script type="application/json" id="character-data">${JSON.stringify(data).replaceAll("<","\\u003c")}</script>
    <script type="module" src="/profile.js"></script>`;
}
function roster(guild, query, list) {
  const q = text(query.q);
  const rows = guild.members.filter(c =>
    (c.name + " " + c.characterClass).toLowerCase().includes(q.toLowerCase()))
    .sort((a,b)=>a.name.localeCompare(b.name));

  return `<section class="guildRoster"><div class="line"><h2>Guild roster</h2><span>${rows.length} of ${guild.members.length} characters</span></div>
    <form class="tools"><input type="search" aria-label="Character or class" name="q" placeholder="Search character or class" value="${escape(q)}">
    <button>Search</button><a href="${list}">Reset</a></form>
    ${rows.length ? `<table aria-label="Guild roster"><thead><tr>
      <th scope="col">Character</th><th scope="col">Class</th><th scope="col">Rank</th><th scope="col">Main Spec</th><th scope="col">Off Spec</th>
    </tr></thead><tbody>${rows.map(c => `<tr id="member-${escape(c.id || c.name)}">
      <th scope="row"><a class="classLabel" style="color:${color(c.characterClass)}" href="${list}?character=${encodeURIComponent(c.name)}">
        ${classIcon(c.characterClass,28)}${escape(c.name)}</a></th>
      <td>${escape(c.characterClass)}</td><td>${rankLabel(c)}</td>
      <td data-label="Main Spec">${treeLabel(c,c.mainSpec,c.mainRole)}</td><td data-label="Off Spec">${treeLabel(c,c.offSpec,c.offRole)}</td></tr>`).join("")}
      </tbody></table>` : "<p>No characters match these filters.</p>"}
  </section>`;
}

function scheduleLink(guild, style = "") {
  return guild.canManage ? `<a class="${style}" href="/raids/new?guild=${encodeURIComponent(guild.key)}">Schedule a Raid →</a> <a class="${style}" href="/raids/new?backfill&guild=${encodeURIComponent(guild.key)}">Backfill Raid →</a>` : "";
}

function leadership(guild, home) {
  const roles = ["Guild Master", "Officer", "Raid Leader"];
  const rows = guild.members.filter(c=>!c.siteAdmin).map(c => {
    const title = c.inferred;
    return { c, labels: roles.filter(role => role === title || (role === "Raid Leader" && c.raidLeader)) };
  }).filter(row => row.labels.length).sort((a,b) => roles.indexOf(a.labels[0]) - roles.indexOf(b.labels[0]));
  return `<section class="leaders"><div class="line"><h2>Guild Leadership</h2>
    ${guild.canBrand ? `<a href="${home}/admin#leadership">Edit roles →</a>` : ""}</div>
    <div class="scrollBox" tabindex="0" aria-label="Guild leadership">${rows.map(({c,labels}) => `<div class="leader"><strong><a style="color:${color(c.characterClass)}" href="${home}/roster?character=${encodeURIComponent(c.name)}">${escape(c.name)}</a></strong>
      <span>${labels.join(" · ")}</span></div>`).join("") || "<p>No leaders listed yet.</p>"}</div></section>`;
}

function plannerIndex(guild, account, events) {
  const upcoming=events.filter(e=>e.guildKey===guild.key && e.manager && e.pool && !e.past && !e.cancelled);
  return `<section class="planIndex"><div class="line"><h2>Raid instances</h2>${scheduleLink(guild,"button adminLink")}</div>
    ${Object.entries(account.templates||{}).map(([id,t])=>{
      const weeks=new Map();
      for(const raid of upcoming.filter(e=>e.templateKey===id)){
        if(!weeks.has(raid.pool))weeks.set(raid.pool,[]);
        weeks.get(raid.pool).push(raid);
      }
      return `<article><h3>${escape(t.name)} · ${t.size} players</h3>
        ${[...weeks].map(([date,runs])=>{
          const week=new Date(date+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
          return `<div class="planWeek"><div><small>Week of ${week}</small>
            ${runs.map(r=>`<div>${escape(raidTitle(r))}</div>`).join("")}</div>
            <a class="button adminLink" href="/raids/${encodeURIComponent(runs[0].key)}?plan">Plan ${runs.length===1?"run":runs.length+" runs"} →</a></div>`;
        }).join("")||'<p>No upcoming runs scheduled.</p>'}</article>`;
    }).join("")}
  </section>`;
}

function overview(guild, events, home, players, query) {
  const list = home + "/roster";
  const past = events.filter(e => e.past).reverse();
  const bars = group(guild.members,"characterClass").map(([name,count]) =>
    `<a class="bar" href="${list}?q=${encodeURIComponent(name)}" style="--ink:${color(name)}">
      <span class="classLabel">${classIcon(name)}${escape(name)}</span>
      <span class="track"><b style="width:${count / guild.members.length * 100}%"></b></span>${count}</a>`).join("");
  const future=events.filter(e=>!e.past);
  const days=[7,30,183].includes(+query.days)?+query.days:183;
  const instances=[...new Set(past.map(e=>e.template?.name).filter(Boolean))];
  const instance=instances.includes(query.instance)?query.instance:"";
  const history=past.filter(e=>(!instance||e.template?.name===instance)&&Date.parse(e.startsAt)>=Date.now()-days*86400000);
  const page=Math.min(Math.ceil(history.length/8)||1,Math.max(1,parseInt(query.page,10)||1));
  const from=(page-1)*8;
  const link=n=>'?'+escape(new URLSearchParams({days,instance,page:n}).toString())+'#archive';
  return `<section class="upNext"><h2>Upcoming Raids <span class="tally">${future.length}</span></h2>
  <div class="filters"><button aria-pressed="true" data-show="all">All raids</button><button aria-pressed="false" data-show="mine">My signups</button><button aria-pressed="false" data-show="join">Available to join</button></div>
  <div class="agenda scrollBox" tabindex="0" aria-label="Upcoming raids">${future.map(e=>{
    const mine=e.signups.some(s=>s.mine);
    return '<div data-list="'+(mine?'mine':e.open&&!e.cancelled&&e.choices?.length?'join':'other')+'">'+summaries([e],"",{players,showCounts:false})+'</div>';
  }).join("")}<p id="noRuns" ${future.length?"hidden":""}>No matching upcoming raids.</p></div></section>
  <div class="grid guildStats">${leadership(guild,home)}
  <section><div class="line"><h2>Roster <span class="tally">${guild.members.length} raiders</span></h2><a href="${list}">View roster →</a></div>
  <div class="scrollBox" tabindex="0" aria-label="Class breakdown">${bars||"No level 60 characters."}</div></section></div>
  <section id="archive"><div class="line"><h2>Raid History <span class="tally">${history.length} raid${history.length===1?"":"s"}</span></h2>
  <form action="${home}#archive"><select aria-label="Raid" name="instance"><option value="">All raids</option>${instances.map(t=>`<option ${instance===t?"selected":""}>${escape(t)}</option>`).join("")}</select>
  <select aria-label="Date range" name="days">${[7,30,183].map(n=>`<option value="${n}" ${days===n?"selected":""}>Last ${n===183?"6 months":n+" days"}</option>`).join("")}</select><button>Apply</button></form></div>
  <div class="pastRow pastHead"><small>Title</small><small>Raid</small><small>Start Time</small></div>
  ${history.slice(from,from+8).map(e=>`<a class="pastRow" href="/raids/${encodeURIComponent(e.key)}"><strong>${escape(raidTitle(e))}${e.cancelled?" · Cancelled":""}</strong><span>${e.template?escape(e.template.name)+" "+e.template.size+"m":"—"}</span>${times(e.startsAt)}<b aria-hidden="true">→</b></a>`).join("")||"<p>No raids in this range.</p>"}
  ${history.length>8?`<div class="line pager"><span>${from+1}–${Math.min(from+8,history.length)} of ${history.length}</span>${page>1?`<a href="${link(page-1)}">← Previous</a>`:""}${from+8<history.length?`<a href="${link(page+1)}">Next →</a>`:""}</div>`:""}</section>
  <section><h2>Loot History</h2><p>Feature coming soon!</p></section><script type="module" src="/guild-ui.js"></script>`;
}
const explorer = readFileSync(new URL("./explorer.html",import.meta.url),"utf8");
const roleTiles=Object.fromEntries(['Tank','Healer','Melee','Ranged'].map(k=>{
const svg=readFileSync(new URL('./role-icons/'+k+'.svg',import.meta.url),'utf8').replace(/<\/defs><circle[^>]+><circle[^>]+>/,'</defs><rect width="64" height="64" fill="url(#enamel)"/>');
return [k,'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')];
}));
export function componentExplorer(){
  const variants = [...colors.keys()].flatMap(cls=>variantsFor(cls).map(v=>({
    ...v,cls,img:specIcon(cls,v.spec,v.role)
  })));
  const data = JSON.stringify({palette:Object.fromEntries(colors),css,variants,roleTiles,horizon:art}).replaceAll("<","\\u003c");
  return explorer.replace("__REGISTRY__",()=>data);
}
function library(path){
 if(path==="/owner/style-guide")return `<section><h2>Typography</h2>${["Title","Heading","Subheading","Body","Caption","Label"].map((t,i)=>`<div class="line specimen"><span style="font:var(--text-${t.toLowerCase()}) var(--font-${i<3?"display":"body"});color:var(--${["heading","heading","subheading","body","dim","gold"][i]})">${t}</span><code></code></div>`).join("")}</section>
 <section><h2>Palette</h2><div class="samples">${["heading","subheading","body","dim","gold","line","label"].map(t=>`<span class="swatch" style="border-color:var(--${t})">${t} <code></code></span>`).join("")}</div></section>
 <section><h2>Class, spec and role assets</h2>${[...colors].map(([c,ink])=>`<div class="samples specimen"><strong style="color:${ink}">${classIcon(c)} ${c} · ${ink}</strong>${variantsFor(c).map(v=>`<span>${specIcon(c,v.spec,v.role)} ${escape(v.label)}</span>`).join("")}</div>`).join("")}
 <div class="samples">${["Tank","Healer","Melee","Ranged"].map(g=>`<span><img alt="" src="/role-icons/${g}.svg"> ${g}</span>`).join("")}</div></section>`;
}
const memberSearch = label => `<div class="tools"><input type="search" placeholder="Find a character" aria-label="Find a character in ${label}" data-member-search><span role="status"></span></div>`;

const siteBadge = '<span class="siteBadge">✦ Site Admin</span>';

function accessPanel(guild,home) {
  const help = (label,id) => `<span class="roleHelp">${label}<button type="button" aria-label="About ${label}" aria-describedby="${id}">?</button><span id="${id}" role="tooltip">${label === "Raid Leader"
    ? "Shows this character as a Raid Leader on the guild page. It grants no extra permissions."
    : "Can edit guild settings and manage raids. Guild masters and officers have this access automatically."}</span></span>`;
  function toggle(c,field,label) {
    const automatic = field==="editor" && (c.siteAdmin || ["Officer","Guild Master"].includes(c.inferred));
    const checked = !!c[field];
    const control = automatic ? '<span class="autoRole">Automatic</span>' :
      field==="editor" && !guild.canGrant ? (checked ? "Granted" : "—") :
      `<form method="post" action="${home}/leadership" class="roleToggle">
        <input type="hidden" name="id" value="${escape(c.id)}">
        <input type="hidden" name="field" value="${field}">
        <button name="enabled" value="${!checked}" aria-pressed="${checked}" aria-label="${label} for ${escape(c.name)}"><span aria-hidden="true">✓</span></button>
      </form>`;
    return `<div class="roleCell">${help(label,field+"-"+escape(c.id))}${control}</div>`;
  }
  return `<section id="leadership"><div id="access"><h2>Guild Leadership</h2></div>
    ${memberSearch("guild leadership")}
    <div class="roleStatus" role="status"></div>
    <div class="roleGrid roleHead"><small>Character</small><small>${help("Raid Leader","leader-help")}</small><small>${help("Planner Editor","editor-help")}</small></div>
    <div class="leadershipScroll" tabindex="0" role="region" aria-label="Guild leadership assignments">
    ${guild.members.map(c=>`<div class="roleGrid roleEditor">
      <div class="roleIdentity">${classIcon(c.characterClass,30)}<div><strong style="color:${color(c.characterClass)}">${escape(c.name)}</strong> ${c.siteAdmin ? siteBadge : ""}
        <div>${["Officer","Guild Master"].includes(c.inferred)
          ? `<span class="guildRank ${c.inferred === "Officer" ? "officer" : "master"}"><span aria-hidden="true">✦</span> ${escape(c.inferred)}</span>`
          : "Member"}</div></div></div>
      ${toggle(c,"raidLeader","Raid Leader")}${toggle(c,"editor","Planner Editor")}
    </div>`).join("")}</div></section>`;
}

function guildAdmin(guild, home) {
  return `<section><h2>Guild appearance</h2>
    <p>Choose a still JPG, PNG or WebP up to 5 MB and 25 megapixels. Images are cropped from the center.</p>
    <div class="artGrid">${["banner","icon"].map(kind => {
      const label = kind === "banner" ? "Banner" : "Icon";
      const url = home + "/images/" + kind;
      return `<form method="post" class="guildImage" action="${url}" data-kind="${kind}">
        <label for="file-${kind}">${label}</label>
        <p>${kind === "banner" ? "1600 × 400 · Guild and roster pages" : "256 × 256 · Guild pages and lists"}</p>
        <div class="sample">${kind === "banner" ? art : seal}
          <img ${guild[kind] ? `src="${url}"` : "hidden"} alt="${label} preview"></div>
        <input id="file-${kind}" type="file" name="image" accept="image/jpeg,image/png,image/webp" required>
        <p role="status"></p><button type="submit" disabled>Save ${kind}</button>
        ${guild[kind] ? '<button type="button" class="restore">Restore default</button>' : ""}
      </form>`;
    }).join("")}</div></section><script type="module" src="/guild-images.js"></script>
    ${accessPanel(guild,home)}`;
}

function raidGuildIdentity(e, memberships) {
  const host = memberships.find(g=>g.key === e.guildKey);
  const logo = host?.icon ? `<img width="44" height="44" src="${guildPath(host)}/images/icon" alt="">` : seal;
  const identity = logo + `<span><small>Guild</small><b>${guildTag(e.guildName)}</b></span>`;
  return `<div class="raidHost">${host ? `<a href="${guildPath(host)}">${identity}</a>` : identity}</div>`;
}

function raidDetails(e, memberships) {
  return `<section class="raidDetails">
    <div class="line"><h2>Raid Details</h2><small>${escape(e.visibility)}</small></div>
    <div class="raidFacts">
      ${raidGuildIdentity(e,memberships)}
      <div><small>Raid</small><b>${escape(e.template?.name || raidTitle(e))}${e.template ? " · " + e.template.size + " players" : ""}</b></div>
      ${e.duration ? `<div><small>Duration</small><b>${Math.floor(e.duration/60)}h ${e.duration%60?e.duration%60+"m":""}</b></div>` : ""}
    </div>
    <div class="raidWhen"><strong>Raid start</strong>${times(e.startsAt)}</div>
    ${e.past || e.cancelled ? "" : `<div class="raidWhen"><strong>Signup deadline</strong>${times(e.deadline)}</div>`}
    ${!e.past && e.confirmBy ? `<div class="raidWhen"><strong>Confirm by</strong>${times(e.confirmBy)}</div>` : e.past && e.duration ? `<div class="raidWhen"><strong>Raid end</strong>${times(new Date(Date.parse(e.startsAt)+60000*e.duration).toISOString())}</div>` : ""}
    ${e.description ? `<p class="raidNote">${escape(e.description)}</p>` : ""}
    ${e.manager && e.officerNotes ? `<p class="raidNote"><small>Officer notes</small><br>${escape(e.officerNotes)}</p>` : ""}
  </section>`;
}

function attendanceBoard(e, edit) {
  const slots = Array(e.template.size).fill("");
  const others = [];
  e.signups.forEach((s,i) => {
    const group = s.group || (s.assigned ? 1 : 0);
    const index = s.slot != null ? s.slot-1 : group ? slots.findIndex((v,j) => !v && j >= (group-1)*5) : -1;
    const seated = index >= 0 && index < slots.length && !slots[index];
    const ms = s.msRole ?? s.duty ?? s.role ?? "";
    const normalized=value=>String(value || "").toLowerCase().replace(/[\s-]/g,"");
    const spec=normalized(s.spec)===normalized(ms) ? "" : s.spec;
    const player = !edit ? `<div class="player">
      <div class="pick" style="--class:${color(s.characterClass)}">${classIcon(s.characterClass,32)}
        <span>${escape(s.name)}<em>${[s.characterClass,ms,spec].filter(Boolean).map(escape).join(" · ")}</em></span>
      </div><span class="attendanceMark" data-mark="${escape(s.attended)}">${escape(s.attended || "Unmarked")}</span>
    </div>` : `<div class="player" draggable="true">
      <input type="hidden" name="slot${i}" value="${seated ? index+1 : 0}">
      <button type="button" class="pick" aria-pressed="false" style="--class:${color(s.characterClass)}">
        ${classIcon(s.characterClass,32)}<span>${escape(s.name)}<em>${escape(s.characterClass)}${spec ? `<span data-role="${escape(s.role)}" ${ms === s.role ? "" : "hidden"}> · ${escape(s.spec)}</span>` : ""}</em></span>
      </button>
      <select name="ms${i}" aria-label="Role for ${escape(s.name)}">
        <option value="">Role</option>${options(["DPS","Tank","Main Tank","Off Tank"],ms)}<option value="Healer" ${ms === "Healer" ? "selected" : ""}>Heals</option>
      </select>
      <select name="mark${i}" aria-label="Attendance for ${escape(s.name)}">${options(["Unmarked","Present","Late","Absent","Excused"],s.attended)}</select>
    </div>`;
    if (seated) slots[index] = player;
    else others.push(player);
  });
  const url="/raids/"+escape(e.key);
  const control=e.manager && e.signups.length ? `<a class="button adminLink" href="${url}${edit ? "" : "?attendance=edit"}#board">${edit ? "Cancel" : "Edit"}</a>` : "";
  const present=e.signups.filter(s=>["Present","Late"].includes(s.attended)).length;
  const content=`<div class="rosterHeading"><div class="line"><h2>Roster &amp; Attendance</h2>${control}</div>
    ${edit ? '<p id="hint" role="status">Drag a player or select two slots to swap. Attendance moves with the player.</p>' :
      `<p>${present} attended · ${e.signups.length} on roster</p>`}</div>
    <div class="parties">${Array.from({length:slots.length/5},(_,i) => `<section><div class="line"><h2>Group ${i+1}</h2><small>${slots.slice(i*5,i*5+5).filter(Boolean).length} / 5</small></div>
      ${slots.slice(i*5,i*5+5).map((v,j)=>`<div class="seat" data-slot="${i*5+j+1}">${v || (edit ? "" : '<span class="vacant">Open slot</span>')}</div>`).join("")}</section>`).join("")}</div>
    ${others.length ? `<section><h2>Other signups</h2>${others.map(v=>`<div class="seat" data-slot="0">${v}</div>`).join("")}</section>` : ""}
  `;
  if (!edit) return `<div id="board" class="attendanceView">${content}</div>`;
  return `<form id="board" method="post" action="/raids/roster">
    <input type="hidden" name="key" value="${escape(e.key)}"><input type="hidden" name="revision" value="${escape(e.revision)}">
    ${content}
    <div class="line rosterActions"><strong id="tally" aria-live="polite"></strong>
      <button id="commit" disabled>Save changes</button></div>
    </form><script type="module" src="/raid-board.js"></script>`;
}

function helpTip(id,label,copy) {
  return `<span class="question"><button type="button" aria-expanded="false" aria-label="${label}" aria-describedby="${id}">?</button><span id="${id}" role="tooltip">${copy}</span></span>`;
}
function providerCards(account,labels,providers){
  return `<div class="providerCards">${[...labels].reverse().map(([key,label])=>{
    const linked=account.providers?.includes(key),tag=account.tags?.[key];
    const battle=key==="battlenet",count=account.characters?.length || 0;
    return `<section class="providerCard ${key}"><div class="line"><h2>${label}</h2>
      <small>${linked?"Connected":"Not linked"}</small></div>
      <small>${battle?"BattleTag":"Discord username"}</small>
      <strong>${linked?escape(tag || "Tag pending"):"—"}</strong>
      <p>${!linked?"Link "+label+" to sign in with this account.":!tag?"Refresh to show your verified "+(battle?"BattleTag.":"Discord username."):
        battle?count+" level 60 character"+(count===1?"":"s")+" · WoW Forever US":"Use this Discord account to sign in."}</p>
      <form method="post" action="/api/account/${linked?"refresh":"link"}/${key}">
      <button ${providers.get(key)?"":"disabled"}>${linked?"Refresh":"Link"} ${label}</button></form></section>`;
  }).join("")}</div>`;
}

function directoryGuild(c){
  if(!c?.guild)return "—";
  const icon=c.guildIconKey
    ? `<img src="${guildPath({key:c.guildIconKey,kden:c.guildIconKey==="forever:us:35728"})}/images/icon" alt="" loading="lazy" width="22" height="22">`
    : `<span aria-hidden="true">${escape(c.guild[0])}</span>`;
  return `<span class="directoryGuild">${icon}${guildTag(c.guild)}</span>`;
}
function accountDirectory(rows){
  const tag=(user,key)=>Object.hasOwn(user.tags,key)?escape(user.tags[key] || "Tag pending"):"—";
  const headings=["Character","Guild","Main Spec","Off Spec","BattleTag","Discord","Joined"];
  return `<section class="accountDirectory">
    <div class="line"><label for="accountSearch">Search accounts</label>
    <small id="accountCount" aria-live="polite">${rows.length} accounts · ${rows.reduce((sum,u)=>sum+u.characters.length,0)} characters</small></div>
    <input type="search" id="accountSearch" autocomplete="off" placeholder="Character, guild, spec, BattleTag or Discord">
    <div class="accountTable"><table><thead><tr>${headings.map(h=>`<th scope="col">${h}</th>`).join("")}</tr></thead>
    ${rows.map(user=>{
      const chars=user.characters.length?user.characters:[null];
      const joined=user.joined?new Date(user.joined).toLocaleDateString("en-US",{timeZone:"UTC",month:"short",day:"numeric",year:"numeric"}):"—";
      return `<tbody>${chars.map((c,i)=>`<tr>
        <th scope="row">${c?`<span class="classLabel" style="color:${color(c.characterClass)}">${classIcon(c.characterClass)}${escape(c.name)}</span>`:"No imported characters"}</th>
        <td data-title="Guild">${directoryGuild(c)}</td>
        <td data-title="Main Spec">${c?treeLabel(c,c.mainSpec,c.mainRole):"—"}</td>
        <td data-title="Off Spec">${c?treeLabel(c,c.offSpec,c.offRole):"—"}</td>
        ${i?"":[tag(user,"battlenet"),tag(user,"discord"),joined].map((value,n)=>`<td data-title="${headings[n+4]}" rowspan="${chars.length}">${value}</td>`).join("")}
      </tr>`).join("")}</tbody>`;
    }).join("")}</table></div>
    <p id="noAccounts" ${rows.length?"hidden":""}>No matching accounts.</p>
    <p>Each account groups its level 60 characters. Pending tags appear after a sign-in or refresh. Join dates are in UTC.</p>
    </section>`;
}

function timeSettings(mode) {
  const choices=[
    ["auto","Show local and server time where applicable","Local on My Dashboard and Guilds. Both on guild pages, raid details, planning, scheduling and history."],
    ["local","Show only local time","Use your device’s time for displayed dates and times."],
    ["server","Show only server time","Use the in-game clock for displayed dates and times."]
  ];
  return `<section class="pref"><h2>Time display ${helpTip("timeHelp","About time display","Local time follows your device. Server time uses the US PvP realm clock. Calendar dates follow the displayed timezone. Always enter raid starts in server time.")}</h2>
    <form method="post" action="/settings/time"><fieldset><legend>Choose which times to show</legend>
    ${choices.map(([value,label,hint])=>`<label><input type="radio" name="mode" value="${value}" ${mode===value?"checked":""}><span><b>${label}</b><span>${hint}</span></span></label>`).join("")}
    </fieldset><button>Save preference</button></form></section>`;
}

const rankStyles = {
  Member:["#c1bace","M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a8 5 0 0 1 16 0v2Z"],
  Officer:["#99caff","M4 16 2 6l6 4 4-7 4 7 6-4-2 10ZM5 20h14"],
  "Guild Master":["#e9bd79","M4 16 2 6l6 4 4-7 4 7 6-4-2 10ZM5 20h14"],
  "Raid Leader":["#f4a58c","M5 21V3m0 1c5-4 9 4 16 0l-3 5 3 5c-7 4-11-4-16 0"],
  "Planner Editor":["#86d8cf","M4 16 16 4q1-1 2 0l2 2q1 1 0 2L8 20l-5 1ZM14 6l4 4"]
};
function directoryRank(label){
  const [color,path]=rankStyles[label];
  return `<span class="rankChip" style="--tone:${color}"><svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="${label==="Guild Master"?"currentColor":"none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>${label}</span>`;
}
function guildDirectory(account,icon,query,scope,unlinked,enabled) {
  const mine=account.guilds || [];
  const keys=new Set(mine.map(g=>g.key));
  const groups=new Map();
  for (const e of account.events || []) {
    if (!availableForSignup(e)) continue;
    if (!groups.has(e.guildKey)) groups.set(e.guildKey,{key:e.guildKey,name:e.guildName,events:[]});
    groups.get(e.guildKey).events.push(e);
  }
  const others=[...groups.values()].filter(g=>!keys.has(g.key));
  const root=`<div class="dashboard guildDirectory" data-panel-scope="${escape(scope)}">`;
  const head=(title,n,tip="")=>`<div class="dashHeader"><div class="charCount">${n} guild${n===1?"":"s"}</div>
    <h2><span>${title}${tip?` <button type="button" class="guildHelp" aria-label="About ${title}" data-tip="${tip}">?</button>`:""}</span></h2></div>`;
  // Only expose eligible runs to visitors. Guild roster access stays membership-scoped.
  const guest=!unlinked && others.find(g=>g.key===query.open);
  if(guest)return root+`<section class="upcoming"><a href="/guilds">← Back to Guilds</a><h2>${guildTag(guest.name)} · Open Raid Signups</h2>${summaries(guest.events,"",{ticket:true})}</section></div>`;
  function card(g,member) {
    const url=member?guildPath(g):"/guilds?open="+encodeURIComponent(g.key);
    const count=groups.get(g.key)?.events.length||0;
    const upcoming=(account.events||[]).filter(e=>e.guildKey===g.key&&!e.past&&!e.cancelled).length;
    const badge=icon(g,url)||`<span class="guildInitial" aria-hidden="true">${escape(Array.from(g.name)[0])}</span>`;
    const rank=["Officer","Guild Master"].includes(g.rank)?g.rank:"Member";
    return `<article class="dirCard"><div class="dirCover">
      ${g.banner?`<img class="guildBanner" src="${url}/images/banner" alt="">`:""}
      <a class="dirName" href="${url}">${badge}<span><small>Alliance · US PvP</small><strong>${guildTag(g.name)}</strong></span></a>
      <div class="guildActions">${member&&g.canManage?`<a class="button adminLink" href="${url}/admin">${cog}Guild Admin</a>`:""}<a class="button" href="${url}">View Guild →</a></div>
    </div><div class="dirMetrics">${member?`<div class="dirTags">${directoryRank(rank)}${g.raidLeader?directoryRank("Raid Leader"):""}${rank==="Member"&&g.editor?directoryRank("Planner Editor"):""}</div>
      ${Number.isInteger(g.raiders)?`<span>${g.raiders} raider${g.raiders===1?"":"s"}</span>`:""}<span>${upcoming} upcoming</span><span>${count} open for signup</span>`:`<strong>${count} raid${count===1?"":"s"} open for signup</strong>`}</div></article>`;
  }
  const directory=account.directory||[];
  return root+`${unlinked?`<section class="upcoming"><div class="dashHeader"><h2>My Guilds</h2></div>${characterPrompt(false,"guilds",false,enabled)}</section>`:`<section class="upcoming" data-fold="memberships">${head("My Guilds",mine.length)}
    <div class="dirGrid">${mine.map(g=>card(g,true)).join("")||"<p>No registered guild memberships yet. Guilds appear here when your characters match a registered roster.</p>"}</div></section>
    <section class="guildSection" data-fold="open">${head("Guilds with Open Raid Signups",others.length,"These guilds welcome outside players. View a guild to see raids your characters can sign up for.")}
    <div class="dirGrid">${others.map(g=>card(g,false)).join("")||"<p><strong>No open signups right now</strong><br>Other guilds will appear here when your characters can sign up for their raids.</p>"}</div></section>`}
    ${account.plannerOwner?`<section class="guildSection" data-fold="registry" ${"registrationFailed" in query?"data-error":""}>${head("Guild Registry",directory.length,"Only the planner owner can register guilds. Enter the in-game name of a WoW Forever US PvP Alliance guild. Rosters refresh every 30 minutes.")}
      <div class="dirRegistry"><form action="/guilds/register" method="post"><label>Guild name<input required maxlength="80" name="name" placeholder="In-game guild name"></label><button class="adminLink">+ Register Guild</button></form>
      ${directory.map(g=>`<div><strong>${guildTag(g.name)}</strong><a class="button adminLink" href="${guildPath({...g,kden:g.key==="forever:us:35728"})}">${cog}Manage Guild</a></div>`).join("")}</div></section>`:""}</div>`;
}
const previewRoles = {auto:"Roster role",member:"Guild member",leader:"Raid Leader",editor:"Planner Editor",officer:"Officer",master:"Guild Master"};
function viewControls(picker,guild,path) {
  if (!picker) return {};
  const fields = '<input type="hidden" name="path" value="'+escape(path)+'">';
  if (picker.view?.role==="unlinked") return {
    banner: `<form class="previewBar" method="post" action="/view-as">${fields}
      <span>Read-only preview · <strong>No Battle.net account linked</strong></span>
      <button name="role" value="exit">Exit preview</button></form>`
  };
  const rows = guild.members.filter(c=>c.id).sort((a,b)=>a.name.localeCompare(b.name));
  const selected = rows.find(c=>picker.view ? c.id===picker.view.id : c.mine) || rows[0];
  const label = picker.view ? escape(selected?.name)+" · "+previewRoles[picker.selected] : "";
  const banner = picker.view ? `<form class="previewBar" method="post" action="/view-as">
    ${fields}<span>Read-only preview · <strong>${label}</strong> · ${guildTag(guild.name)}</span>
    <button name="role" value="exit">Exit preview</button></form>` : "";
  const menu = `<details class="viewMenu"><summary>View As</summary>
    <form method="post" action="/view-as">${fields}
      <input type="hidden" name="guild" value="${escape(guild.key)}">
      <label>${guildTag(guild.name)} character<select name="id" required>
        ${rows.map(c=>`<option value="${escape(c.id)}" ${c===selected?"selected":""}>${escape(c.name)}</option>`).join("")}
      </select></label>
      <label>Role<select name="role">${Object.entries(previewRoles).map(([key,name])=>`<option value="${key}" ${picker.view?.role===key?"selected":""}>${name}</option>`).join("")}</select></label>
      <button>Preview</button>
    </form>
    <form method="post" action="/view-as">${fields}
      <button name="role" value="unlinked">No Battle.net account linked</button>
    </form></details>`;
  return {menu,banner};
}

export function renderPlanner({panelScope="",profile,directoryRows,picker,path, query, account, guild, sync, providers, labels, guildBeta = false, hosted = false}) {
  const lab=account?.plannerOwner&&!picker?.view&&({"/owner/style-guide":"Style Guide","/owner/components":"Components"})[path];
  const controls=viewControls(picker,guild,path);
  const settings = path === "/settings", directory = path === "/guilds";
  const admin = path.endsWith("/admin"), listing = path.endsWith("/roster");
  const planning=path.startsWith("/guilds/") && path.endsWith("/planner");
  const full = path.startsWith("/guilds/") && !listing && !admin && !planning;
  const home = path.replace(/\/(admin|roster|planner)$/, ""), list = home + "/roster";
  const guildView = full || listing || admin || planning;
  const icon = (g, url) => g?.icon ? `<img class="guildIcon" alt="" src="${url}/images/icon">` : "";
  const guildName = guildTag(guild?.name || "KDEN");
  const access = guild?.available;
  const memberships = account?.guilds || [];
  const unlinked=picker?.view ? picker.view.role==="unlinked" : !account?.providers?.includes("battlenet");
  const battleEnabled=!!providers.get("battlenet");
  const directoryPage = directory ? guildDirectory(account,icon,query,panelScope,unlinked,battleEnabled) : "";
  const scheduling = path === "/raids/new";
  const event = account?.events?.find(e => path === "/raids/" + e.key);
  const events = account?.events || [];
  const pending = events.filter(e => e.signups.some(row => needsConfirmation(e,row)));
  const reminders = pending.length && ["/","/dashboard"].includes(path) ? `<aside class="reminders" aria-label="Raid confirmations">
    <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3 2 21h20Z M12 10v4 M12 17v.2"/></svg>
    <div>${pending.map(e => `<div>Confirm your spot for <a href="/raids/${encodeURIComponent(e.key)}#confirm-spot">${escape(raidTitle(e))} →</a> <span class="leftTime" data-due="${escape(e.confirmBy||e.startsAt)}"></span></div>`).join("")}</div>
  </aside>` : "";
  function raidHost(event) {
    const g=memberships.find(group=>group.key===event.guildKey);
    const badge=g?.icon ? icon(g,guildPath(g)) :
      '<span class="guildInitial" aria-hidden="true">'+escape(Array.from(event.guildName || "?")[0])+'</span>';
    const name=badge+guildTag(event.guildName);
    return `<div class="line eventHost">${g ? `<a href="${guildPath(g)}">${name}</a>` : `<span>${name}</span>`}</div>`;
  }
  const characterLink=(id,name)=>{
    const group=memberships.find(g=>g.characterIds?.includes(id));
    return group?guildPath(group)+"/roster?character="+encodeURIComponent(name):"/characters?character="+encodeURIComponent(id);
  };
  function rosterName(s){
    const own=s.mine && account.characters?.find(c=>c.blizzardId && (s.id ? c.blizzardId===s.id :
      [c.firstName,c.lastName].filter(Boolean).join(" ")===s.name && c.characterClass===s.characterClass));
    const member=guild?.available && guild.key===event.guildKey && guild.members?.find(c=>
      c.characterClass===s.characterClass && (c.id && s.id && !s.manual && !s.guest ? c.id===s.id :
        c.name?.toLowerCase()===s.name?.toLowerCase()));
    const href=member?guildPath({...guild,kden:guild.key==="forever:us:35728"})+"/roster?character="+encodeURIComponent(member.name):
      own?"/characters?character="+encodeURIComponent(own.blizzardId):"";
    return href?`<a class="rosterName" href="${escape(href)}">${escape(s.name)}</a>`:escape(s.name);
  }
  function players(event,ticket=false){
    return event.signups.filter(s=>s.mine).map(s=>{
      const spec=s.assigned?.spec || s.spec,role=s.assigned?.role || s.role;
      return `<div class="playing"><a href="${characterLink(s.id,s.name)}" style="color:${color(s.characterClass)}">${classIcon(s.characterClass,17)}${escape(s.name)}</a>
        ${ticket?dashboardSpec(s.characterClass,spec,s.duty||role):role?`<span>${specIcon(s.characterClass,spec,role)}${[specLabel(s.characterClass,spec,role),role].filter(Boolean).map(escape).join(" · ")}</span>`:""}</div>`;
    }).join("");
  }
  const myGuilds = memberships.map(g => {
    const url=guildPath(g);
    const raids=events.filter(e=>e.guildKey===g.key && availableForSignup(e));
    const badge=icon(g,url)||`<span class="guildInitial" aria-hidden="true">${escape(Array.from(g.name||"?")[0])}</span>`;
    const title=`<a class="guildHostLink" href="${url}">${badge}${guildTag(g.name)}</a> Signups Available`;
    return `<section class="guildSection">${dashboardHeader(title,raids.length,{banner:g.banner?url+"/images/banner":""})}
      ${raids.length ? summaries(raids,"",{ticket:true}) : dashboardEmpty("guild")}</section>`;
  }).join("");
  const age = access ? Math.max(0, Math.floor((Date.now() - Date.parse(guild.syncedAt))/60000)) : 0;
  const characterPage = path === "/characters";
  const nav = [["/dashboard","My Dashboard"], ["/guilds","Guilds"], ["/characters","Characters"], ["/settings","Account"]];
  const current = path === "/" || scheduling || event ? "/dashboard" : guildView ? "/guilds" : path;
  const editing = event?.manager && !event.cancelled && ("edit" in query || "duplicate" in query);
  const notice = settings && "refreshed" in query ? "Account information refreshed."
    : settings && "refreshFailed" in query ? "Could not refresh the tag. Sign in with the account you linked."
    : settings && "saved" in query ? "Time preference saved."
    : settings && "failed" in query ? "Unable to save your time preference."
    : "guildRequired" in query ? "We couldn’t verify a level 60 character in KDEN or CUZZOS. Check your Battle.net account or try again after the next roster refresh."
    : "profileUnavailable" in query ? "We couldn’t load your WoW Forever characters. Allow Battle.net profile access and try again."
    : "privateBeta" in query ? "The planner is currently open only to the site owner."
    : "registrationFailed" in query ? "Could not verify the guild. Check the name, faction and realm, then try again."
    : "registered" in query ? "Guild registered and roster synced."
    : "duty" in query ? "Choose one main tank and one off tank from the seated tanks."
    : "alreadySigned" in query ? "That character is already on the roster."
    : "stale" in query ? "This raid changed while you were editing. Review the latest details and save again."
    : editing && "failed" in query ? "Check the title and time. Upcoming raids must stay in the future and historical raids in the past."
    : editing && "invalidTime" in query ? "Check the server time and signup deadline."
    : admin && ["banner","icon","leadership","access"].includes(query.updated) ? "Guild " + query.updated + " updated."
    : "invalidTime" in query && "backfill" in query ? "Choose a past, unambiguous start time."
    : "invalidTime" in query ? "Choose a future, unambiguous start time."
    : "deadline" in query ? "Choose a signup deadline in the future."
    : "capacity" in query ? "This raid is full. Release a seat or use the bench."
    : "overlap" in query ? "A player is already rostered for an overlapping raid. Check start times and durations."
    : "expired" in query ? "The confirmation deadline has passed. Adjust the deadline before requesting new confirmations."
    : "assigned" in query ? "This character already has a spot in another run of this raid this week."
    : "failed" in query ? "Could not save. Check your permissions, character and both fields for any flex choice."
    : "saved" in query ? "Raid updated."
    : "conflict" in query ? "This login is already linked. No accounts were merged. Sign in with your original provider and link the other login in Account."
    : "reauth" in query ? "Sign out and sign back in before linking another login."
    : "cancelled" in query ? "Sign-in cancelled. You can try again." : "";
  const actions = [...labels].map(([key,label]) => account?.providers?.includes(key)
    ? `<div class="line stat">${label}<small>Connected ✓</small></div>`
    : `<form method="post" action="/api/account/${account ? "link" : "login"}/${key}">
        <button ${providers.get(key) ? "" : "disabled"}>${account ? "Link" : "Continue with"} ${label}</button></form>`).join("");
  const accountPanel = `<section class="account"><h2>${account ? "Connected accounts" : "Sign in to Shadowform"}</h2>
    <p>${account ? account.plannerOwner ? "Planner owner" : "Shadowform member" : guildBeta ? "KDEN and CUZZOS members can join with a level 60 WoW Forever character. New Discord logins continue to Battle.net to verify membership and link both logins." : "Already have an account? Use your original login, then link the other provider in Account."}</p>
    ${actions}${account ? '<form method="post" action="/api/account/logout"><button>Sign out</button></form>' : ""}</section>`;
  const status = sync?.mismatch ? "Choose the Battle.net account linked to this login."
    : sync?.error === "format" ? "Blizzard returned an unfamiliar character format."
    : sync?.error ? "Blizzard could not load the roster. Try refreshing again."
    : sync?.empty ? "No level 60 characters found." : "";
  const chars = account?.characters || [];
  const isDashboard = !!account && (path === "/" || path === "/dashboard");
  const characterList=characterPage&&!profile;
  const characters = characterList ? `<div class="dashboard characterList"><section class="myChars upcoming">
    <div class="dashHeader">${chars.length?`<div class="charCount">${chars.length} character${chars.length===1?"":"s"}</div>`:""}<h2>My Characters</h2></div>
    ${chars.map(c=>{
      const name=[c.firstName,c.lastName].filter(Boolean).join(" ");
      const url="/characters?character="+encodeURIComponent(c.blizzardId);
      const g=memberships.find(group=>group.characterIds?.includes(c.blizzardId));
      const scene=specLandscape(c.characterClass,
        specLabel(c.characterClass,c.mainSpec,c.mainRole),specLabel(c.characterClass,c.offSpec,c.offRole));
      const tree=(label,spec,role)=>{
        const v=resolveSpec(c.characterClass,spec,role);
        return `<div class="charSpec"><b>${label} Spec</b>${v?dashboardSpec(c.characterClass,spec,v.role,{showRole:false}):treeLabel(c,spec,role)}</div>`;
      };
      return `<article class="landscapeRow">
        <div class="landscapeIdentity"><div class="landscapeArt" aria-hidden="true">${scene||'<div class="land horizonScene"></div>'}</div>
        <div class="charBio">${g?`<a href="${guildPath(g)}">${icon(g,guildPath(g))}${guildTag(g.name)}</a>`:"Unguilded"}</div>
        <a class="charName" href="${url}" style="color:${color(c.characterClass)}">${classIcon(c.characterClass,32)}<span>${escape(name)}</span></a></div>
        <div class="specFoot">${c.mainSpec?`<div class="rolePair">${tree("Main",c.mainSpec,c.mainRole)}${c.offSpec?tree("Off",c.offSpec,c.offRole):""}</div>`:""}
        <a class="setSpec" href="${url}${!c.mainSpec&&!picker?.view?"#set-spec":""}">${!c.mainSpec&&!picker?.view?"Set Your Spec":"View Profile"} →</a></div>
      </article>`;
    }).join("")||characterPrompt(!unlinked,"characters",false,battleEnabled)}
    ${status?`<p role="status">${status}</p>`:""}
    ${chars.length&&!unlinked&&battleEnabled&&!picker?.view?'<form method="post" action="/api/account/characters?from=characters"><button>Refresh characters</button></form>':""}
    </section></div>` : !isDashboard ? "" : `<section class="myChars" data-skin="framed">
    ${dashboardHeader("My Characters",chars.length,{characters:true})}
    ${chars.map(c=>{
      const name=[c.firstName,c.lastName].filter(Boolean).join(" ");
      const url="/characters?character="+encodeURIComponent(c.blizzardId);
      const g=memberships.find(group=>group.characterIds?.includes(c.blizzardId));
      const row=(label,spec,role)=>{
        const resolved=resolveSpec(c.characterClass,spec,role);
        return `<div class="charSpec"><b>${label} Spec</b>${resolved?dashboardSpec(c.characterClass,spec,resolved.role):treeLabel(c,spec,role)}</div>`;
      };
      return `<article class="specCard">
        <div class="charBio">${g?`<a href="${guildPath(g)}">${icon(g,guildPath(g))}${guildTag(g.name)}</a>`:"Unguilded"}</div>
        <a class="charName" style="color:${color(c.characterClass)}" href="${url}">${classIcon(c.characterClass,32)}<span>${escape(name)}</span></a>
        <div class="charTrees">${c.mainSpec?row("Main",c.mainSpec,c.mainRole)+(c.offSpec?row("Off",c.offSpec,c.offRole):""):picker?.view?'Spec not set':`<a class="setSpec" href="${url}#set-spec">Set Your Spec <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a>`}</div>
      </article>`;
    }).join("") || characterPrompt(!unlinked,"dashboard",false,battleEnabled)}
    ${status?`<p role="status">${status}</p>`:""}</section>`;
  const background = guildView && guild?.banner ? `<img class="guildBanner" src="${home}/images/banner" alt="">` : art;
  const banner = isDashboard || directory || characterList
    ? `<div class="banner"><div class="mastPreview">${art}<div class="mastContent"><div class="mastKicker">WoW Forever</div><h1>${directory?"Guilds":characterList?"Characters":"My Dashboard"}</h1></div></div></div>`
    : `<div class="banner">${background}<div class="copy"><small>WoW Forever${event ? " · " + guildTag(event.guildName) : home === "/guilds/kden" ? " · US PvP · Alliance" : ""}</small>
    <h1>${guildView ? icon(guild,home) : ""}${!account ? title : lab || (directoryRows ? "Account Directory" : settings ? "Account Settings" : characterPage ? "Your Characters" : scheduling ? ("backfill" in query?"Backfill Raid":"Schedule a raid") : event ? escape(raidTitle(event)) : directory ? "Guilds" : planning ? guildName+" · Raid Planner" : admin ? guildName + " · Guild admin" : full || listing ? guildName : "My Dashboard")}</h1>
    ${event?.manager && !editing && !event.cancelled ? `<div class="guildActions raidActions"><a class="button adminLink" href="/raids/${escape(event.key)}?edit">${cog}Edit Raid</a> <a class="button adminLink" href="/raids/${escape(event.key)}?duplicate">Duplicate raid</a>
      ${!event.past && event.template && event.revision ? `<a class="button adminLink" href="?plan">Raid Planner →</a>` : ""}${picker?.view?"":raidMenu(event)}</div>` : event?.cancelled && event.manager && !picker?.view ? raidMenu(event) : ""}
    ${admin || planning ? `<a href="${home}">← Guild overview</a>` : ""}
    ${admin ? '<nav class="adminNav"><a href="#leadership">Guild Leadership ↓</a></nav>' : ""}
    ${full || listing ? `<p>${guild.syncedAt ? `${guild.members.length} ${guild.members.length === 1 ? "Raider" : "Raiders"} · ${age >= 60 ? "Stale roster · " : ""}Synced ${age} min ago` : "Roster not synced yet"}</p>
    <div class="guildActions">${!listing ? `<a class="button" href="${list}">View roster →</a>` : `<a href="${home}">← Guild overview</a>`}
    ${full && (guild.canManage||guild.canBrand) && !picker?.view ? `<details class="commands"><summary aria-label="Admin Controls">${cog}<span>Admin Controls ▾</span></summary><div>${scheduleLink(guild)}${guild.canManage? `<a href="${home}/planner">Raid Planner →</a>` : ""}${guild.canBrand?`<a href="${home}/admin">Guild Settings</a>`:""}</div></details>`:""}
    ${!full && guild.canBrand ? `<a class="button adminLink" href="${home}/admin">${cog}Guild admin</a>` : ""}</div>` : ""}</div></div>`;
  const preference=["local","server"].includes(account?.timeDisplay)?account.timeDisplay:"auto";
  const clockMode=preference==="auto" && ["/","/dashboard","/guilds"].includes(path)?"local":preference;
  return `<!doctype html><html lang="en" data-clock="${clockMode}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${listing ? (query.character ? escape(query.character)+" · " : "") + guildName + " roster · " : ""}${title}</title><style>${css}${characterPromptCss}${isDashboard || directory || characterList ? dashboardCss : ""}${event && !editing ? rosterCss : ""}</style><script type="module" src="/raid-time.js"></script>
    <header><div class="wrap"><a class="brand" href="/">${seal}<span>${title}</span></a>
    ${account ? `<nav>${nav.map(([url,label]) => `<a href="${url}" ${current === url ? 'aria-current="page"' : ""}>${label}</a>`).join("")}</nav>` : ""}</div></header>
    <main class="wrap${event?.template?.size===40 && !editing?" largeRaid":""}">${controls.banner || ""}${reminders}${profile?"":banner}${notice ? `<p role="alert">${notice}</p>` : ""}
    ${lab ? library(path)+'<script type="module" src="/guild-ui.js"></script>' : profile ? characterProfile(profile,account) : !account ? accountPanel : directoryRows ? accountDirectory(directoryRows) : settings ? providerCards(account,labels,providers)+timeSettings(preference)+'<form class="signOut" method="post" action="/api/account/logout"><button>Sign out</button></form>' : characterPage ? characters : directory ? directoryPage : listing ? roster(guild,query,list)
      : planning ? plannerIndex(guild,account,events) : admin ? guildAdmin(guild,home) : scheduling ? schedule(account,guild,query) : editing ? schedule(account,guild,query,event,raidGuildIdentity(event,memberships))
      : event?.cancelled ? `<section class="cancelNotice"><h2>Raid cancelled</h2><p>${escape(event.cancelReason || "No reason recorded.")}</p></section>` + raidDetails(event,memberships) + auditPanel(event)
      : event ? (event.manager && !event.past ? event.signups.filter(s=>s.status==="Declined").map(s=>`<aside class="reminders">⚠ ${escape(s.name)} declined. Their seat was released.</aside>`).join(""):"") + spots(event,classIcon,rosterName) + raidDetails(event,memberships)
        + (!event.past || !event.template ? detail(event,classIcon,color) : "")
        + (event.template ? event.past && event.manager && query.attendance==="edit" && event.signups.length
          ? attendanceBoard(event,true) : rosterPanel(event,classIcon,color,rosterName) : "")
        + auditPanel(event)
      : full ? `<div class="grid guildOverview">${overview(guild, events.filter(e => e.guildKey === guild.key), home, players, query)}</div>`
      : `<div class="dashboard agenda" data-panel-scope="${escape(panelScope)}"><div>${dashboard(account,myGuilds,raidHost,players)}</div><aside>${characters}</aside></div>`}
    <footer><span aria-hidden="true">✦</span><span>Shadowform</span><span aria-hidden="true">·</span><span>${guildBeta ? "Guild beta" : hosted ? "Private beta" : "Local"}</span>${account?.plannerOwner ? '<span aria-hidden="true">·</span><span>Planner owner</span>' : ""}</footer>${account?.plannerOwner && !picker?.view && !directoryRows?'<div class="ownerTools"><a class="button adminLink" href="/owner/accounts">Account Directory →</a><a class="button adminLink" href="/owner/style-guide">Style Guide</a><a class="button adminLink" href="/owner/components">Components</a></div>':""}${controls.menu || ""}</main></html>`;
}

function raidMenu(e){
  if(!e.revision || ((e.cancelled || e.past) && !e.canDelete))return "";
  const form=(action,label,info)=>`<details class="${action==="delete"?"destructive":""}"><summary>${label}</summary>
    <form action="/raids/${action}" method="post">
    <input type="hidden" name="key" value="${escape(e.key)}"><input type="hidden" name="revision" value="${escape(e.revision)}">
    <p>${info}</p>
    ${action==="cancel"?'<label>Reason for cancellation<textarea name="reason" required maxlength="500" rows="3" placeholder="Tell raiders why this run was cancelled"></textarea></label>':""}
    <label><input type="checkbox" name="confirm" value="${action}" required> I understand this change.</label>
    <button>${label}</button></form></details>`;
  return `<button class="adminLink" id="raidMore" aria-label="More raid actions" aria-haspopup="dialog">•••</button>
    <dialog id="raidMenu" aria-labelledby="raidMenuTitle"><div class="line"><h2 id="raidMenuTitle">Raid actions</h2>
    <button type="button" aria-label="Close">×</button></div><p>${escape(raidTitle(e))}</p>
    ${!e.past && !e.cancelled?form("cancel","Cancel Raid","Releases all spots. Everyone who can see this raid will see your reason."):""}
    ${e.canDelete && e.cancelled && !e.past?form("restore","Restore Raid","Keeps signups but clears placements and drafts. Publish a new roster to request confirmations."):""}
    ${e.canDelete?form("delete","Delete Raid","Hides this raid and its attendance from everyone. It cannot be reopened in the planner."):""}</dialog>`;
}
