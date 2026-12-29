import { needsConfirmation } from "./calendar.js";

const esc = value => String(value ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const hidden=(key,value)=>`<input type="hidden" name="${key}" value="${esc(value)}">`;
const images=new Set("Shadow Protection Holy Frost Balance Restoration Affliction Combat Marksmanship Feral Discipline Arcane Survival Destruction Fury Arms PaladinProtection PaladinHoly PriestHoly Bear".split(" "));
const glyphs={
  Fire:["#a62c18","M16 2Q30 14 26 24Q18 34 7 26Q1 20 12 9L12 17Z"],
  "Elemental Combat":["#216aad","M17 2H27L18 13H25L7 31 13 19H5Z"],
  Enhancement:["#355990","M5 7L18 2 24 12 11 18Z M15 17L20 15 27 29 22 31Z"],
  Retribution:["#9a486a","M14 2H18V11H28V16H18V30H14V16H4V11H14Z"],
  "Beast Mastery":["#527634","M6 9h5v6H6z M14 4h5v8h-5z M22 9h5v6h-5z M5 26Q16 4 27 26Z"],
  Demonology:["#633982","M2 3L14 12H18L30 3 26 23 16 30 6 23Z"],
  Assassination:["#955e29","M28 3L23 16 13 23 8 18Z M4 17L16 29 18 27 6 15Z"],
  Subtlety:["#57457a","M20 2Q5 19 30 22A15 15 0 1 1 20 2"]
};
export function specIcon(cls,spec,role){
  const tree=spec==="Shadow Magic"?"Shadow":spec==="Feral Combat"?(role==="Tank"?"Bear":"Feral"):spec;
  const image=images.has(cls+tree)?cls+tree:tree;
  if(images.has(image))return `<img alt="" src="/role-icons/${image}.jpg">`;
  if(!Object.hasOwn(glyphs,spec))return "";
  const [bg,path]=glyphs[spec];
  return `<svg width="16" height="16" aria-hidden="true" viewBox="0 0 32 32"><rect rx="5" fill="${bg}" width="32" height="32"/><path fill="#ffeab3" d="${path}"/></svg>`;
}
function roleOf(s){return s.msRole || s.duty || s.assigned?.role || s.role || ""}
function bits(s){
  const cls=s.characterClass,role=roleOf(s),spec=s.historySpec ?? s.assigned?.spec ?? s.spec;
  const ranged=["Mage","Hunter","Priest","Warlock"].includes(cls)||["Balance","Elemental Combat"].includes(spec);
  const icon=/tank/i.test(role)?"Tank":role==="Healer"?"Healer":ranged?"Ranged":"Melee";
  const norm=v=>String(v).toLowerCase().replace(/[ -]/g,"");
  return (role?`<span class="detailBit"><img src="/role-icons/${icon}.svg" alt="">${esc(role)}</span>`:"")+
    (role && (!spec || spec==="Unspecified")?'<span class="detailBit">Unknown spec</span>':spec && norm(spec)!==norm(role)?`<span class="detailBit" title="${esc(spec)}">${specIcon(cls,spec,role)}${esc(spec)}</span>`:"");
}
function state(e,s){
  if(e.past)return s.attended || "Unmarked";
  if(s.assignment==="bench")return "Benched";
  if(s.assigned)return s.confirmed?"Confirmed":e.confirmBy && Date.parse(e.confirmBy)<=Date.now()?"Overdue":"Pending";
  return ["Absent","Declined","Tentative"].includes(s.status)?s.status:"Waiting";
}
function flag(status){
  const tone=["Confirmed","Present"].includes(status)?"good":["Pending","Late","Waiting","Benched"].includes(status)?"wait":["Overdue","Absent","Declined"].includes(status)?"bad":"";
  return `<span class="flag ${tone}">${esc(status)}</span>`;
}
export function spots(e,photo){
  return e.signups.filter(s=>s.mine).map(s=>{
    const status=state(e,s);
    const hint=({Tentative:"Your signup is tentative. Update your availability when you know.",Waiting:"Waiting for placement. You can confirm once an officer publishes your spot.",Benched:"You’re on standby. No confirmation needed unless you’re promoted.",Overdue:"The confirmation deadline has passed. Contact an officer."})[status];
    const action=needsConfirmation(e,s)?`<form id="confirm-spot" method="post" action="/raids/confirm">${hidden("key",e.key)}${hidden("ticket",s.ticket)}<button>Confirm my spot</button></form>`:flag(status);
    return `<section class="spotBox">${photo(s.characterClass,44)}<div class="spotIdentity"><small>Your Spot</small><b>${esc(s.name)}</b>${hint?`<span>${hint}</span>`:""}</div><div class="spotInfo">${bits(s)}${s.group?" · Group "+esc(s.group):""}</div>${action}</section>`;
  }).join("");
}
function meters(e,rows){
  const t=e.template,roles=rows.map(s=>/tank/i.test(roleOf(s))?"Tank":roleOf(s));
  return '<div class="roleTotals">'+[["Tank","Tanks",t.tanks],["Healer","Healers",t.healers],["DPS","DPS",t.size-t.tanks-t.healers]].map(([role,label,target])=>{
    const n=roles.filter(r=>r===role).length;
    return `<div><div class="meterLabel"><span><img alt="" src="/role-icons/${role==="DPS"?"Melee":role}.svg">${label}</span><b>${n}</b></div><div class="track"><b style="width:${Math.min(100,100*n/target)}%"></b></div></div>`;
  }).join("")+"</div>";
}
export function rosterPanel(e,photo,color){
  const slots=Array(e.template.size).fill(null),others=[];
  for(const s of e.signups){
    if(s.slot>0 && s.slot<=slots.length && !slots[s.slot-1] && (e.past || s.assigned))slots[s.slot-1]=s;
    else others.push(s);
  }
  const extra=others.filter(s=>{
    if(e.past ? !s.group && !(s.assigned && s.slot==null) : !s.assigned)return true;
    const index=slots.findIndex((v,i)=>!v && (!s.group || Math.floor(i/5)+1===s.group));
    if(index<0)return true;
    slots[index]=s;
    return false;
  });
  const seated=slots.filter(Boolean);
  const total=e.past?[...seated,...extra.filter(s=>s.attended && s.attended!=="Unmarked")]:seated;
  const n=total.filter(s=>e.past?["Present","Late"].includes(s.attended):s.confirmed).length;
  const count=e.past?`${total.filter(s=>s.attended==="Late").length} late`:`${seated.length-n} pending · ${slots.length-seated.length} open seats`;
  const edit=e.manager && e.past?`<a class="button adminLink" href="/raids/${esc(e.key)}?plan">Edit Roster</a>`:"";
  function seat(s){
    if(!s)return '<div class="raidSeat openSlot">Open slot</div>';
    const status=state(e,s);
    const confirm=e.manager && !e.past && !s.mine && status==="Pending" && e.revision && s.id?
      `<form method="post" action="/raids/confirm-player" data-player="${esc(s.name)}">${hidden("key",e.key)}${hidden("id",s.id)}${hidden("revision",e.revision)}<button aria-label="Confirm on behalf of ${esc(s.name)}" class="mini adminLink">Confirm</button></form>`:"";
    return `<div class="raidSeat" data-status="${esc(status)}">${photo(s.characterClass,31)}<div class="seatIdentity"><b style="color:${color(s.characterClass)}">${esc(s.name)}</b><div class="seatDetail">${bits(s)}${s.guest?" · Guest":""}${!e.past&&s.status==="Late"?" · Late":""}</div>${!e.past&&!s.assigned&&s.flexSpec?`<div class="seatDetail">Off Spec ${bits({...s,role:s.flexRole,spec:s.flexSpec})}</div>`:""}</div><div class="slotControl">${flag(status)}${confirm}</div></div>`;
  }
  const filters=["All",...new Set(e.signups.map(s=>state(e,s)))].map(label=>`<button type="button" aria-pressed="${label==="All"}" data-filter="${esc(label)}">${esc(label)}${label==="All"?"":" · "+e.signups.filter(s=>state(e,s)===label).length}</button>`).join("");
  const group=(title,list)=>`<div class="party"><div class="groupTitle"><strong>${title}</strong><span>${list.filter(Boolean).length} / ${list.length}</span></div>${list.map(seat).join("")}</div>`;
  const groups=Array.from({length:slots.length/5},(_,i)=>group("Group "+(i+1),slots.slice(i*5,i*5+5)));
  return `<section id="board" class="raidRoster"><div class="line"><h2>Roster &amp; Attendance</h2>${edit}</div>${meters(e,seated)}
    <div class="pulse"><b>${n} / ${total.length} ${e.past?"attended":"confirmed"}</b><span>${count}</span></div>
    <div class="chips">${filters}</div><div class="partyGrid">${groups.join("")}</div>
    ${extra.length?`<div class="otherPlayers"><h3>Other signups</h3>${extra.map(seat).join("")}</div>`:""}</section>`;
}
const local=at=>`<time data-local datetime="${esc(at)}">${esc(at)}</time>`;
export function auditPanel(e){
  if(!e.manager)return "";
  const entries=e.audit || [];
  return `<section class="historyPanel"><details><summary class="logHead"><h2>Audit Log</h2><span>${entries.length} · Admins only</span><i>⌄</i></summary>
    ${entries.map(item=>`<div class="logEntry"><div><b>${esc(item.who)}</b> · ${esc(item.action)}
      ${item.changes.map(c=>{
        const value=v=>!v?"—":c.label==="Start" && Number.isFinite(Date.parse(v))?local(v):esc(v);
        return `<p>${esc(c.label)} ${"from" in c?value(c.from)+' → <span class="after">'+value(c.to)+'</span>':""}</p>`;
      }).join("")}</div><div><small>Local time</small>${local(item.at)}</div></div>`).join("") || "<p>No changes recorded yet.</p>"}
  </details></section>`;
}
