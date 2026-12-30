import {raidTitle} from "./raid-title.js";
import {specIcon} from "./spec-icon.js";
import { compositionGroup,resolveSpec,specLabel } from "./forever-specs.js";
import { displayTime, serverZone } from "./raid-time.js";
const esc = v => String(v ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const options = (items, selected) => items.map(v => `<option ${selected === v ? "selected" : ""}>${esc(v)}</option>`).join("");
export const guildTag = name => `&lt;${esc(name)}&gt;`;
export function times(date, preview = "") {
  const iso = date && new Date(date).toISOString();
  return `<div class="clocks">
    <div><small>Server time</small>${iso ? `<time datetime="${iso}">${displayTime(iso,serverZone)}</time>` : `<span id="${preview}server">—</span>`}</div>
    <div><small>Your local time</small>${iso ? `<time data-local datetime="${iso}">Requires JavaScript</time>` : `<span id="${preview}local">—</span>`}</div></div>`;
}
export function managed(account,guild) {
  const groups = (account.guilds || []).filter(g => g.canManage);
  if (account.plannerOwner) {
    for (const g of account.directory || []) {
      if (!groups.some(row=>row.key===g.key)) groups.push({...g,kden:g.key==="forever:us:35728"});
    }
  }
  if (guild?.canManage && !groups.some(g => g.kden)) groups.push({ key:"forever:us:35728", name:"KDEN" });
  return groups;
}
function help(id,label,tip,required=false){
  return `<div class="scheduleLabel"><label ${id==="runIcon"?"":`for="${id}"`}>${label}${required?' <span class="required" aria-hidden="true">*</span>':""}</label>
    <button type="button" aria-label="About ${label}" aria-describedby="${id}Help">?</button>
    <span role="tooltip" id="${id}Help">${tip}</span></div>`;
}
function interval(prefix,label,total,tip){
  const units=[["Days",Math.floor(total/1440),prefix==="run"?1:7],["Hours",Math.floor(total/60)%24,23],["Minutes",total%60,59]];
  return `<div class="interval" role="group" aria-label="${label}">
    ${help(prefix+"Days",label,tip)}
    <div class="units">${units.map(([unit,value,max])=>`<label>${unit}<input type="number" inputmode="numeric" id="${prefix+unit}" name="${prefix+unit}" required min="0" max="${max}" value="${value}"></label>`).join("")}</div>
    ${times(null,prefix)}</div>`;
}
const runIcons=Array.from("🌺🌙🔥🌊🍀🦊🐉🌸⚡🌟🍄🌴🐙💎🌈🐺🦉🦋🌵🐢🍒🌻🍍🦄");
export function schedule(account,guild,query,e = null,host = "") {
  const backfill=!e && "backfill" in query;
  const copy = e && "duplicate" in query;
  const locked = !copy && e && (e.past || e.signups.length);
  const minutes = e ? Math.round((Date.parse(e.startsAt)-Date.parse(e.deadline))/60000) : 60;
  const start = e && !copy ? new Intl.DateTimeFormat("sv-SE",{ timeZone:serverZone,dateStyle:"short",timeStyle:"short" }).format(new Date(e.startsAt)).replace(" ","T") : "";
  const groups = managed(account,guild);
  return `<form id="schedule" method="post" action="/raids/${backfill?"backfill":e && !copy ? "edit" : "create"}" class="grid raids">
    <section><h2>${copy ? "Duplicate raid" : e ? "Edit raid" : "Raid details"}</h2>
    ${e ? `<input type="hidden" name="key" value="${esc(e.key)}"><input type="hidden" name="revision" value="${esc(e.revision)}"><input type="hidden" name="guildKey" value="${esc(e.guildKey)}">
    ${host || guildTag(e.guildName)}` : `
    <label>Guild<select name="guildKey">${groups.map(g=>`<option value="${esc(g.key)}" ${query.guild === g.key ? "selected" : ""}>${guildTag(g.name)}</option>`).join("")}</select></label>` }
    ${help("raidTitle","Title","Give this run a name players will recognize on the calendar and in the planner.",true)}
    <input id="raidTitle" name="title" value="${esc(e?.title)}" maxlength="80" required>
    ${help("runIcon","Icon","Choose an emoji to distinguish this run from others in the raid planner.",true)}
    <div class="emojiPicker" role="radiogroup" aria-label="Run icon" aria-required="true">
      ${runIcons.map((icon,i)=>`<label><input type="radio" ${i===0?'id="runIcon"':""} name="icon" value="${icon}" ${icon===(e?.icon||runIcons[0])?"checked":""} required><span>${icon}</span></label>`).join("")}
    </div>
    <label>Raid instance<select name="template" ${locked?"disabled":""} required>
      ${Object.entries(account.templates || {}).map(([key,t])=>`<option value="${esc(key)}" ${key===e?.templateKey?"selected":""} data-composition="${t.tanks} tanks · ${t.healers} healers · ${t.size-t.tanks-t.healers} DPS">${esc(t.name)} · ${t.size} players</option>`).join("")}
    </select></label>
    <p class="suggestion"><b>Recommended</b> <span id="recommended" aria-live="polite"></span></p>
    <label>Raid description<textarea name="description" maxlength="2000">${esc(e?.description)}</textarea></label>
    ${help("officerNotes","Officer notes","Only guild officers, planner editors and admins can see these notes.")}<textarea id="officerNotes" name="officerNotes" maxlength="2000">${copy ? "" : esc(e?.officerNotes)}</textarea>
    ${backfill?"<p>Guild-only · No signup or confirmation requests.</p>":`<label>Visibility<select name="visibility" ${locked ? "disabled" : ""}>${options(["Guild-only","Public","Invite-only","PUG-friendly"],e?.visibility)}</select></label>
    <label>Invited characters<textarea name="invites" ${locked ? "disabled" : ""} maxlength="2000" placeholder="Full character names, one per line">${esc(e?.invites?.join("\n"))}</textarea></label>
    ${locked ? "<p>Raid instance and visibility are locked after signups or raid start.</p>" : `<p>Public accepts eligible US PvP Alliance players. PUG-friendly highlights guests for officers. All runs require officer placement. Invite-only checks imported names against your list.</p>`}`}
    ${!copy && e && !e.past && e.signups.length ? "<p>Changing the start time keeps placements and asks seated players to confirm again.</p>" : ""}</section>
    <section><h2>${backfill?"Raid time":"Time and signups"}</h2>
    <label>Raid start (Server time)<input type="datetime-local" name="start" value="${start}" required></label>${times(null,"start")}
    ${interval("run","Raid duration",e?.duration ?? 180,"How long the raid lasts, from one minute to one day. Players can join a second raid as soon as this one ends.")}
    ${backfill?"":`${interval("confirm","Confirm spot before start",copy || !e ? 1440 : e.confirmMinutes ?? (e.hours ?? 0)*60,"How early assigned players must confirm. Set all fields to zero to allow confirmations until the raid starts. Maximum seven days.")}
    ${interval("close","Close signups before start",minutes,"How early to stop accepting signups. Set all fields to zero to accept signups until the raid starts. Maximum seven days.")}`}
    <div class="line"><button>${backfill?"Create & edit roster":e && !copy ? "Save changes" : "Schedule raid"}</button><a href="${e ? "/raids/"+esc(e.key) : "/dashboard"}">Cancel</a></div></section></form>`;
}
function counts(e) {
  if (e.past) return e.signups.filter(s => ["Present","Late"].includes(s.attended)).length + " attended · " + e.signups.length + " on roster";
  const seated = e.signups.filter(s => s.assigned);
  const confirmed = seated.filter(s => s.confirmed).length;
  const tanks = seated.filter(s => s.assigned.role === "Tank").length;
  const heals = seated.filter(s => s.assigned.role === "Healer").length;
  const t = e.template;
  return t ? `${seated.length}/${t.size} placed · ${confirmed} confirmed · ${tanks}/${t.tanks} tanks · ${heals}/${t.healers} healers · ${seated.length-tanks-heals}/${t.size-t.tanks-t.healers} DPS` : `${confirmed} confirmed`;
}
export function needsConfirmation(event, signup) {
  return !event.cancelled && !event.past && (!event.confirmBy || Date.parse(event.confirmBy)>Date.now()) && signup?.mine && signup.ticket &&
    !signup.confirmed && ["primary","flex"].includes(signup.assignment);
}

function dateTab(date) {
  const part=options=>new Date(date).toLocaleDateString("en-US",{timeZone:serverZone,...options});
  return `<div class="dateTab" aria-label="Server date"><small>${part({month:"short"})}</small><b>${part({day:"numeric"})}</b>${part({weekday:"short"})}</div>`;
}
export function dashboardSpec(cls,spec,role,{showRole=true}={}) {
  if(!role)return "";
  const group=compositionGroup(cls,spec,role);
  const icon=["Tank","Healer","Melee","Ranged"].includes(group)?group:"Melee";
  const name=specLabel(cls,spec,role);
  const brief=/^Feral Combat/.test(name)?"Feral":name==="Shadow Magic"?"Shadow":name;
  const duty=showRole?` · <span><img alt="" src="/role-icons/${icon}.svg">${esc(role)}</span>`:"";
  return `<span class="ticketSpec" tabindex="0" data-tip="${esc(name||"Unknown spec")} · ${esc(role==="DPS"?icon+" DPS":role)}"><span>${specIcon(cls,spec,role)}${esc(brief||"Unknown spec")}</span>${duty}</span>`;
}
function dashboardHeading(e,mine,players,ticket=false,host) {
  const url="/raids/"+esc(e.key);
  const action=(label,anchor,style)=>{
    if(!ticket)return `<a class="raidAction ${style}" href="${url}#${anchor}">${label} →</a>`;
    const tip=anchor==="signup"?"Choose your character and spec for this raid.":anchor==="confirm-spot"?"Review and confirm your assigned spot.":"View raid details and roster.";
    return `<a class="raidAction button" data-tip="${tip}" href="${url}#${anchor}"><span>${label}</span><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a>`;
  };
  const hints={"Signed Up":"Waiting for roster placement.",Benched:"On reserve. You’ll need to confirm if promoted.","✓ Confirmed":"Your raid spot is confirmed.",Tentative:"You marked your availability as tentative.",Overdue:"The confirmation deadline has passed.",Placed:"You have a seat on the roster.",Absent:"You marked yourself absent.",Declined:"You declined this spot.",Cancelled:"This raid has been cancelled."};
  const badge=(label,style)=>`<span class="raidStatus ${style}"${ticket?' tabindex="0" data-tip="'+esc(hints[label]||label)+'"':""}>${label}</span>`;
  let state;
  if (!mine) state=e.open && e.choices?.length ? action("Sign Up","signup","joinRaid") : action("View","","joinRaid");
  else if (mine.assignment==="bench") state=badge("Benched","standby");
  else if (needsConfirmation(e,mine)) state=action("Confirm Spot","confirm-spot","confirmRaid");
  else if (mine.assignment && !mine.confirmed) state=badge("Overdue","uncertain");
  else if (mine.status==="Declined") state=badge("Declined","absent");
  else if (mine.confirmed) state=badge("✓ Confirmed","ready");
  else if (mine.status==="Absent") state=badge("Absent","absent");
  else if (mine.status==="Tentative") state=badge("Tentative","uncertain");
  else if (mine.manual && mine.assigned) state=badge("Placed","ready");
  else state=badge("Signed Up","waiting");
  const type=e.template ? esc(e.template.name)+" "+esc(e.template.size)+"m" : "";
  const meta=[type,mine?.status==="Late" ? "Arriving late" : ""].filter(Boolean).join(" · ");
  if(ticket){
    const duration=Number.isInteger(e.duration)&&e.duration>0?e.duration:180;
    const cancelled=e.cancelled;
    return `<article class="event agendaTicket${cancelled?" cancelNotice":""}" data-duration="${duration}">
      <div class="rtStub">${dateTab(e.startsAt)}<div class="timeSet">${times(e.startsAt)}${cancelled?"":'<span class="ticketRelative"></span>'}</div></div>
      <div class="rtBody"><div class="rtTop"><div class="ticketTitle"><a href="${url}">${esc(raidTitle(e))}</a>
      <div class="ticketMeta">${host?host(e):""}${e.visibility && (!host || e.visibility!=="Guild-only")?'<small>'+esc(e.visibility)+'</small>':""}${meta?'<span>'+meta+'</span>':""}</div></div>
      ${cancelled?badge("Cancelled","absent"):state}</div>
      ${cancelled?'<p>'+esc(e.cancelReason||"No reason recorded.")+'</p>':(players?.(e,true)||"")}</div></article>`;
  }
  return `<div class="raidHeading"><div><a href="${url}"><strong>${esc(raidTitle(e))}</strong></a>
    ${meta ? `<div class="raidType">${meta}</div>` : ""}${times(e.startsAt)}${players?.(e) || ""}</div>${state}</div>`;
}

export function summaries(events, empty, { host, players, showCounts = true, ticket=false } = {}) {
  return events.map(e => {
    const placed = ticket && e.signups.find(s=>s.mine && ["primary","flex"].includes(s.assignment));
    const mine = placed || e.signups.find(s=>s.mine && s.assigned) || e.signups.find(s=>s.mine && s.assignment) || e.signups.find(s=>s.mine);
    if(ticket)return dashboardHeading(placed?{...e,signups:[placed]}:e,mine,players,true,host);
    if(e.cancelled)return `<article class="event cancelNotice">${showCounts?"":dateTab(e.startsAt)}
      ${host?host(e):""}<div class="raidHeading"><div><a href="/raids/${esc(e.key)}"><strong>${esc(raidTitle(e))}</strong></a>
      ${times(e.startsAt)}<p>${esc(e.cancelReason || "No reason recorded.")}</p></div><small>Cancelled</small></div></article>`;
    return `<article class="event">${showCounts ? "" : dateTab(e.startsAt)}${host ? host(e) : `<small>${esc(e.visibility)}</small>`}
      ${!showCounts ? dashboardHeading(e,mine,players) : `<div class="line"><a href="/raids/${esc(e.key)}"><strong>${esc(raidTitle(e))}</strong></a>
      <a href="/raids/${esc(e.key)}">${e.past ? "Attendance" : mine ? needsConfirmation(e,mine) ? "Confirm spot" : esc(mine.placement) : e.open && e.choices.length ? "Sign up" : "View"} →</a></div>`}
      ${showCounts ? times(e.startsAt) : ""}${showCounts ? `<p>${counts(e)}${!e.open && !e.past ? " · Signups closed" : ""}</p>` : !e.open && !e.past ? "<p>Signups closed</p>" : ""}</article>`;
  }).join("") || `<p>${empty}</p>`;
}
export function availableForSignup(e) {
  return e.open && !e.past && !e.cancelled && e.choices?.length && !e.signups.some(s=>s.mine);
}
const emptyIcons = {
Calendar:'M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3ZM7 3v4m10-4v4M3 10h18M7 15h2',
'Calendar Plus':'M11 21H6q-3 0-3-3V8q0-3 3-3h12q3 0 3 3v3M7 3v4m10-4v4M3 10h18m-4 4v7m-3.5-3.5h7',
Users:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20v-1a7 5 0 0 1 14 0v1m0-16a4 4 0 0 1 0 8m2 2q4 1 4 6',
User:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 20c0-8 16-8 16 0',
};
export function dashboardEmpty(kind, browse=false){
  const [icon,title,copy,action] = {
    upcoming:["Calendar","No upcoming raids",browse?"Sign up for a raid to see it here.":"Your raids will appear here once you sign up.",browse?'<a href="#available-raids">Browse raids &#8594;</a>':""],
    guild:["Users","","No guild raids are open for signup.",""],
    other:["Calendar Plus","","No other raids are available right now.",""],
    unlinked:["User","No Battle.net account linked","Connect Battle.net to import your level 60 characters.",'<a href="/settings">Connect Battle.net &#8594;</a>'],
    characters:["User","No characters yet","Import your level 60 characters to get started.",'<a href="/characters">Import characters &#8594;</a>']
  }[kind];
  return `<div class="emptyPanel"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${emptyIcons[icon]}"/></svg>
    <div>${title?'<strong>'+title+'</strong>':""}${copy}${action}</div></div>`;
}
export function dashboardHeader(title,count,{banner="",characters=false}={}){
  return `<div class="dashHeader">
    ${banner?`<img class="headerArt" alt="" src="${esc(banner)}">`:""}
    <div class="charCount">${count} ${characters?"character":"raid"}${count===1?"":"s"}${characters&&count?' <a href="/characters">View all ›</a>':""}</div>
    <h2>${title}</h2></div>`;
}
export function dashboard(account, guildMarkup, host, players) {
  const events = account.events || [];
  const upcoming = events.filter(e => !e.past && e.signups.some(s => s.mine));
  const keys=new Set((account.guilds||[]).map(g=>g.key));
  const outside=events.filter(e=>!keys.has(e.guildKey)&&availableForSignup(e));
  return `<section class="upcoming">${dashboardHeader("My Upcoming Raids",upcoming.length)}
    ${upcoming.length ? summaries(upcoming,"", {host,players,showCounts:false,ticket:true}) : dashboardEmpty("upcoming",events.some(availableForSignup))}</section>
    ${guildMarkup}
    <section class="guildSection otherRaids">${dashboardHeader("Other Raids Available",outside.length)}
    ${outside.length ? summaries(outside,"",{host,ticket:true}) : dashboardEmpty("other")}</section>`;
}

function capacity(e) {
  const t = e.template;
  if (!t) return "";
  const seated = e.signups.filter(s=>s.assigned);
  const roles = [["Tank","Tanks",t.tanks],["Healer","Healers",t.healers],["DPS","DPS",t.size-t.tanks-t.healers]];
  return `<div class="roleMeters">${roles.map(([role,label,max])=>{
    const n = seated.filter(s=>s.assigned.role === role).length;
    return `<div><div class="line"><span>${label}</span><b>${n}</b></div>
      <span class="track"><b style="width:${Math.min(100,100*n/max)}%"></b></span></div>`;
  }).join("")}</div><p>${t.size-seated.length} open spots · ${seated.filter(s=>s.confirmed).length} confirmed</p>`;
}

export function detail(e,classIcon,color) {
  if (e.past && !e.manager) {
    const rows = [...e.signups].sort((a,b)=>(a.group || 99)-(b.group || 99) || (a.slot || 99)-(b.slot || 99));
    return `<section><div class="line"><h2>Attendance</h2><small>${counts(e)}</small></div>
      ${rows.map(s=>`<article class="signupRow"><div class="line">
        <strong class="classLabel" style="color:${color(s.characterClass)}">${classIcon(s.characterClass,28)}${esc(s.name)}</strong>
        <small>${esc(s.attended || "Unmarked")}</small></div>
        <p>${[s.group && "Group "+s.group,s.characterClass,s.msRole || s.duty || s.role].filter(Boolean).map(esc).join(" · ")}</p></article>`).join("") || "<p>No attendance recorded.</p>"}</section>`;
  }
  const mine = e.signups.find(s=>s.mine && s.assigned) || e.signups.find(s=>s.mine && s.assignment) || e.signups.find(s=>s.mine);
  const signed=e.signups.filter(s=>s.mine);
  const choices=e.choices.filter(c=>!signed.some(s=>s.id===c.id && s.assignment));
  const selected = choices.find(c => c.id === mine?.id) || choices[0];
  const key = `<input type="hidden" name="key" value="${esc(e.key)}">`;
  function plannerControls(s) {
    if (e.template && e.revision) return "";
    if (!e.manager || e.past || !["Available","Late"].includes(s.status)) return "";
    if (s.otherRuns?.some(r => r.placed)) return "<p>Placed in another run this week.</p>";
    const choices = [["primary", s.role, s.spec], ["flex", s.flexRole, s.flexSpec]]
      .filter(([,role]) => role).map(([value,role,spec]) =>
        `<option value="${value}" ${s.assignment === value ? "selected" : ""}>${esc(role)} · ${esc(specLabel(s.characterClass,spec,role))}</option>`).join("");
    return `<form class="placement" method="post" action="/raids/place">${key}
      <input type="hidden" name="id" value="${esc(s.id)}">
      <select name="assignment" aria-label="Placement for ${esc(s.name)}" required>
        <option value="">Choose placement</option>${choices}
        <option value="bench" ${s.assignment === "bench" ? "selected" : ""}>Bench</option>
        ${s.assignment ? '<option value="release">Release placement</option>' : ""}
      </select><button>Save</button></form>`;
  }
  function alternatives(s) {
    if (!s.otherRuns?.length) return "";
    return s.otherRuns.map(r=>`<div class="alternate"><small>${r.placed ? "Placed elsewhere" : "Also signed up · " + esc(r.status)}</small>
      <br>${r.key ? `<a href="/raids/${esc(r.key)}">${esc(raidTitle(r))} →</a>` : esc(raidTitle(r))}
      ${times(r.startsAt)}</div>`).join("");
  }
  const defaultRole=(c,tree,role)=>resolveSpec(c.characterClass,tree,role)?.role || "";
  const defaults=c=>c?.mainSpec?{spec:c.mainSpec,role:defaultRole(c,c.mainSpec,c.mainRole),flexSpec:c.offSpec,flexRole:defaultRole(c,c.offSpec,c.offRole)}:{};
  const editingSignup=signed.find(s=>s.id===selected?.id) || defaults(selected);
  function pair(flex) {
    const role = flex ? "flexRole" : "role", spec = flex ? "flexSpec" : "spec";
    return `<fieldset ${editingSignup?.status === "Absent" ? "disabled" : ""}><legend>${flex ? "Off Spec · optional" : "Main Spec"}</legend>
      <label>Role<select name="${role}" ${flex ? "" : "required"}><option value="">Choose role</option>
        ${options(["Tank","Healer","DPS"],editingSignup?.[role])}</select></label>
      <label>Spec<select name="${spec}" ${flex ? "" : "required"}><option value="">Choose spec</option>
        ${options(selected?.specs || [],editingSignup?.[spec])}</select></label></fieldset>`;
  }
  if (e.past && !e.signups.length) return '<section><h2>Attendance</h2><p>No signups recorded.</p></section>';
  return `<div class="raids signupLayout raidSignup"><section><div class="line"><h2>Your Signup</h2><small>${e.open ? "Open" : "Closed"}</small></div>${e.past ? "" : `
    <details><summary>How signups work</summary><p>Please sign up for every ${esc(e.template?.name || raidTitle(e))} time slot you can attend this week. Officers will assign you to one group based on your availability and the roles each group needs. <b>Once assigned, you must confirm your spot by the confirmation deadline.</b></p></details>
    ${signed.map(mine=>`<article><strong>${esc(mine.name)} · ${esc(mine.placement)}</strong>
      ${mine.assigned ? `<p>${esc(mine.assigned.role)} · ${esc(specLabel(mine.characterClass,mine.assigned.spec,mine.assigned.role))}</p>` : ""}
      ${mine.assignment === "bench" ? "<p>You’re on standby. If an officer moves you into a seat, confirm it here.</p>" : ""}
      ${mine.ticket && mine.assigned ? `<form method="post" action="/raids/decline">${key}<input type="hidden" name="ticket" value="${esc(mine.ticket)}"><button>Decline spot</button></form>` : !mine.assigned ? `<form method="post" action="/raids/withdraw">${key}<input type="hidden" name="id" value="${esc(mine.id)}"><button>Withdraw</button></form>` : ""}
      ${mine.assigned && !mine.confirmed && !needsConfirmation(e,mine) ? "<p>Confirmation deadline passed. Contact an officer.</p>" : ""}
      ${alternatives(mine)}</article>`).join("")}
    ${e.open && choices.length ? `<form id="signup" method="post" action="/raids/signup">${key}
      <label>Character<select name="id" required>${choices.map(c => `<option value="${esc(c.id)}" data-class="${esc(c.characterClass)}" data-specs="${esc(JSON.stringify(c.specs || []))}" data-signup="${esc(JSON.stringify(signed.filter(s=>s.id===c.id).map(({role,spec,flexRole,flexSpec,status})=>({role,spec,flexRole,flexSpec,status}))[0]||defaults(c)))}" ${selected?.id === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
      <label>Availability<select name="status">${options(["Available","Tentative","Absent","Late"],editingSignup?.status)}</select></label>
      ${pair(false)}${pair(true)}<button>${signed.length ? "Sign up or update character" : "Sign up"}</button></form>` :
      `<p>${mine ? "" : e.open ? "No eligible character. Check your imported characters." : "Signups closed."}</p>`}
`}
    </section>${e.template ? (e.manager && !e.revision ? e.signups.map(plannerControls).join("") : "") : `<section><div class="line"><h2>${e.past ? "Attendance" : "Raid Roster"}</h2><small>${e.signups.length} signed up</small></div>${e.past ? counts(e) : capacity(e)}

    ${e.signups.map(s => {
      const id = `<input type="hidden" name="id" value="${esc(s.id)}">`;
      return `<article class="signupRow"><div class="line"><strong class="classLabel" style="color:${color(s.characterClass)}">${classIcon(s.characterClass,28)}${esc(s.name)}</strong>${e.past && s.group ? `<small>Group ${esc(s.group)}</small>` : ""}<small>${esc(e.past ? s.attended || "Unmarked" : s.placement)}</small></div>
        <p>${esc(s.characterClass)}${!e.past && s.status !== s.placement ? " · " + esc(s.status) : ""}${s.guest ? " · Guest" : ""}
        ${s.role ? `<br>${esc(s.role)} · ${esc(specLabel(s.characterClass,s.spec,s.role))}` : ""}
        ${s.flexRole ? `<br>Off Spec · ${esc(s.flexRole)} · ${esc(specLabel(s.characterClass,s.flexSpec,s.flexRole))}` : ""}</p>
        ${s.group ? `<p>Group ${esc(s.group)}${s.duty ? " · "+esc(s.duty) : ""}</p>` : ""}
        ${s.assigned ? `<p>Assigned · ${esc(s.assigned.role)} · ${esc(specLabel(s.characterClass,s.assigned.spec,s.assigned.role))}</p>` : ""}
        ${!e.past && e.manager && !s.mine ? alternatives(s) : ""}${plannerControls(s)}
        ${e.manager && e.past && e.attendance ? `<form class="line" method="post" action="/raids/attendance">${key}${id}
          <select name="mark" aria-label="Attendance for ${esc(s.name)}">${options(["Unmarked","Present","Late","Absent","Excused"],s.attended)}</select><button>Save</button></form>` : ""}
        </article>`;
    }).join("") || '<p class="signupEmpty">No signups yet.</p>'}</section>`}</div>`;
}
