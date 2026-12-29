import {raidTitle} from "./raid-title.js";
import {playerForm,setupManual} from "./player-form.js";
import {specPicker} from "./spec-picker.js";
import { compositionGroup, resolveSpec, specLabel } from "./forever-specs.js";
"use strict";
const {runs,key,members=[],guildSlug,timeDisplay}=JSON.parse(document.querySelector("#data").textContent);
const zones=timeDisplay==="local"?[undefined]:timeDisplay==="server"?["America/Chicago"]:["America/Chicago",undefined];
const root=document.querySelector("#planner"), modal=document.querySelector("#modal");
const template=runs[0].template, roles=["Tank","Healer","Melee","Ranged"];
const esc=x=>String(x??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const button=(label,action,cls="",disabled=false)=>`<button class="${cls}" data-action="${action}" ${disabled?"disabled":""}>${label}</button>`;
const icon=role=>`<img class="role" src="/role-icons/${role}.svg" alt="${role}">`;
const fmt=(iso,timeZone,month=true)=>new Date(iso).toLocaleString("en-US",{weekday:"short",month:month?"short":undefined,day:month?"numeric":undefined,hour:"numeric",minute:"2-digit",timeZone,timeZoneName:month?"short":undefined});
const title=r=>esc(raidTitle(r));
const active=s=>["Available","Late","Invited"].includes(s.status);
const seated=s=>s.assignment==="primary"||s.assignment==="flex";
const spec=(s,a)=>a==="flex"?s.flexSpec:s.spec;
const displaySpec=(s,a)=>specLabel(s.characterClass,spec(s,a),role(s,a));
function role(s,a){
 const type=a==="flex"?s.flexRole:s.role;
 return compositionGroup(s.characterClass,spec(s,a),type);
}
members.sort((a,b)=>a.name.localeCompare(b.name)).forEach((m,index)=>m.index=index);
const people=[];
const eligible=s=>!s.proposed||!!s.assignment;
for(const [i,r] of runs.entries()){
 r.i=i;
 // Keep unsigned entries separate from real signup positions in the server payload.
 for(const m of [...members,...(r.draft||[]).filter(d=>d.invited)]){
  if(!m.id||r.rows.some(s=>s.id===m.id||s.name.toLowerCase()===m.name.toLowerCase()))continue;
  const d=r.draft?.find(t=>t.id===m.id&&t.invited);
  r.rows.push({id:m.id,name:m.name,characterClass:m.characterClass,proposed:true,status:"Invited",link:"proposed:"+m.id,role:d?.role,spec:d?.spec});
 }
 r.work=r.rows.map((s,j)=>{
  let person=people.find(p=>p.id===s.id);
  if(!person){person={id:s.id,index:people.length,entries:[]};people.push(person)}
  const d=r.draft?r.draft.find(v=>v.id===s.id):s;
  const row={...s,person:person.index,j,i,assignment:active(s)?d?.assignment:null,slot:d?.slot||0,duty:d?.duty||""};
  if(active(s))person.entries.push(row);
  return row;
 });
}
for(const r of runs){
 for(const s of r.work.filter(s=>seated(s)&&!s.slot)){
  s.slot=Array.from({length:template.size},(_,i)=>i+1).find(n=>!r.work.some(t=>t.slot===n));
  if(!r.draft)r.rows[s.j].slot=s.slot;
 }
}
const live=(s)=>runs[s.i].rows[s.j];
const positions=(r)=>r.work.map(s=>[s.assignment||null,s.slot||0,s.duty||"",s.proposed&&s.assignment?s.role:null,s.proposed&&s.assignment?s.spec:null]);
const modified=r=>JSON.stringify(positions(r))!==JSON.stringify(positions({work:r.rows}));
const overlap=(a,b)=>Date.parse(a.startsAt)<Date.parse(b.startsAt)+b.duration*60000&&Date.parse(b.startsAt)<Date.parse(a.startsAt)+a.duration*60000;
const conflict=(s,t)=>seated(t)&&(s.id===t.id||s.link===t.link&&overlap(runs[s.i],runs[t.i]));
let published=false,busy=false,tab=0,filter="All",query="",density="Comfortable",message="",drag=null,historyStack=[];
const snapshot=()=>runs.map(positions);
function display(s){return published?{...live(s),i:s.i,j:s.j,person:s.person}:s}
function specImage(s,a){
 const tree=spec(s,a);
 const image=resolveSpec(s.characterClass,tree,role(s,a))?.icon;
 return image?'<img class="spec" alt="" src="/role-icons/'+image+'.jpg">':"";
}
function skills(s,pool=false){
 return ["primary","flex"].filter(a=>spec(s,a)).map(a=>{
  const label=(a==="flex"?"Off Spec":"Main Spec")+" · "+role(s,a)+" · "+displaySpec(s,a);
  return `<button class="skill" title="${esc(label)}" aria-label="${esc(label)}" aria-pressed="${(pool&&!published?selected(s):s.assignment)===a}" data-action="spec:${s.i}:${s.j}:${a}:${pool}" draggable="${!published}" ${published?"disabled":""}>${icon(role(s,a))}${specImage(s,a)}${esc(displaySpec(s,a))} <small>${a==="flex"?"OS":"MS"}</small></button>`
 }).join("");
}
const classColor=s=>({Warrior:"#c79c6e",Paladin:"#f58cba",Druid:"#ff7d0a",Priest:"#fff",Warlock:"#ad98e2",Hunter:"#abd473",Mage:"#69ccf0",Shaman:"#449aff",Rogue:"#fff569"})[s.characterClass]||"#fff";
function card(s,pool=false){
 const original=live(s),r=runs[s.i];
 const status=pool?people[s.person].entries.filter(eligible).map(t=>`<span class="token" title="${title(runs[t.i])} · ${fmt(runs[t.i].startsAt,zones[0])}">${esc(runs[t.i].icon)}</span>`).join(""):s.assignment==="bench"?"Benched":!published?"Assigned":s.manual?"Manual":original.confirmed?"✓ Confirmed":Date.now()>=Date.parse(r.confirmBy)?"Overdue":"Pending";
 const color=classColor(s);
 return `<div class="seat" style="--ink:${color}" draggable="${!published}" data-player="${s.i}:${s.j}">
 <button class="person" data-action="choose:${s.i}:${s.j}" ${published?"disabled":""}><img src="/class-icons/${esc(s.characterClass.toLowerCase())}.jpg" alt=""><span class="who"><b>${esc(s.name)}</b><em>${esc(s.characterClass)}${s.status==="Late"?" · Late":""}${s.duty?" · "+esc(s.duty):""}</em></span></button>
 <span class="tag">${status}</span><div class="skills">${skills(s,pool)}</div></div>`;
}
function matches(s){
 return (filter==="All"||role(s,"primary")===filter||s.flexSpec&&role(s,"flex")===filter)&&[s.name,displaySpec(s,"primary"),displaySpec(s,"flex"),s.characterClass].join(" ").toLowerCase().includes(query.toLowerCase());
}
let directory=false;
function memberRow(m,r){
 return r.work.find(s=>s.id===m.id||s.name.toLowerCase()===m.name.toLowerCase());
}
function memberState(s){
 if(!s)return "Not signed up";
 const t=display(s);
 if(t.assignment==="bench")return "Benched";
 if(seated(t))return !published?"Assigned":t.confirmed?"Confirmed":"Placed";
 if(t.proposed)return "Not signed up";
 return t.status==="Available"?"Signed up":t.status;
}
function memberCard(m){
 const states=runs.map(r=>`<span title="${title(r)}">${esc(r.icon)} ${esc(memberState(memberRow(m,r)))}</span>`).join("");
 return `<button class="seat guildMember" data-action="member:${m.index}" style="--ink:${classColor(m)}">
   <img src="/class-icons/${esc(m.characterClass.toLowerCase())}.jpg" alt="">
   <span class="who"><b>${esc(m.name)}</b><em>${esc(m.characterClass)}</em></span>
   <span class="memberStates">${states}</span></button>`;
}
function memberDialog(m){
 const choices=runs.map(r=>{
  const s=memberRow(m,r);
  const unsigned=s?.proposed&&!s.assignment;
  const canAdd=unsigned&&m.specs?.length&&!published;
  const occupied=r.work.filter(seated).length;
  return `<section class="optionRun"><div class="row"><h3>${title(r)}</h3><span class="availability">${esc(memberState(s))}</span></div>
    <div class="times">${clocksFor(r)}</div>
    ${canAdd?`<div class="proposalFields">
     <label>Spec<select name="proposedSpec"><option value="">Choose spec</option>${m.specs.map(v=>`<option>${esc(v)}</option>`).join("")}</select></label>
     <label>Role<select name="proposedRole"><option value="">Choose role</option><option>Tank</option><option>Healer</option><option>DPS</option></select></label></div>
     <div class="pickActions">${button("Bench","invite:"+r.i+":"+s.j+":bench","",true)}${button(occupied>=template.size?"Run full":"Add to draft","invite:"+r.i+":"+s.j+":primary","purple",true)}</div>`:
     !published && s && active(s) && !unsigned?button("Manage placement →","choose:"+s.i+":"+s.j,"purple"):""}
    </section>`;
 }).join("");
 dialog(`<div class="assignPlayer"><div class="playerHead"><img src="/class-icons/${esc(m.characterClass.toLowerCase())}.jpg" alt=""><div><small>${esc(m.characterClass)} · Guild member</small><h2 style="color:${classColor(m)}">${esc(m.name)}</h2></div><button data-action="close" aria-label="Close">×</button></div>
 ${published?"":'<p class="proposalNote">Drafts are private. Publishing a seat requests confirmation from the linked player. Bench spots do not require confirmation.</p>'}
 <div class="optionsList">${choices}</div></div>`);
 for(const spec of modal.querySelectorAll("[name=proposedSpec]")){
  const box=spec.closest("section");
  const field=box.querySelector("[name=proposedRole]");
  function update(){
   for(const btn of box.querySelectorAll("[data-action^='invite:']"))btn.disabled=!spec.value||!field.value||btn.textContent==="Run full";
  }
  specPicker(spec,field,m.characterClass,m.mainSpec,m.mainRole);
  box.addEventListener("change",update);
  update();
 }
}
function pool(){
 const players=people.map(p=>p.entries.map(display).find(s=>!s.proposed&&s.status!=="Invited"&&matches(s)&&!seated(s)&&!p.entries.some(t=>seated(display(t))))).filter(Boolean);
 const rows=directory?members.filter(m=>(m.name+" "+m.characterClass).toLowerCase().includes(query.toLowerCase())):players;
 return `<section class="panel pool ${tab===0?"active":""}">
 <div class="poolTabs">${button("Raider Signups","source:signups",directory?"":"purple")}${button("All Guild Members","source:members",directory?"purple":"")}</div>
 ${directory||published?"":`<div class="actions playerTools">${button("＋ Add player or PUG","manual")}${button("Remove signup","removeSignup")}</div>`}
 <div class="poolSearch"><input id="search" aria-label="Find a raider" placeholder="Search name, class${directory?"":" or spec"}…" value="${esc(query)}"><span class="counter">${rows.length}</span></div>
 ${directory?"":`<div class="filters">${["All",...roles].map(v=>button((v==="All"?"":icon(v))+v,"filter:"+v,filter===v?"purple":"")).join("")}</div>`}
 <div class="poolList">${rows.map(s=>directory?memberCard(s):card(s,true)).join("")||(directory?"<p>No matching guild members.</p>":"<p>No unassigned signups match.</p>")}</div></section>`
}
function run(r){
 const rows=r.work.map(display),filled=rows.filter(seated),bench=rows.filter(s=>s.assignment==="bench");
 const tickets=filled.filter(s=>!s.manual),yes=tickets.filter(s=>s.confirmed).length;
 const expired=Date.now()>=Date.parse(r.confirmBy);
 const clocks=clocksFor(r,true);
 const summary=published?r.published?`${yes} confirmed<div class="bar"><div style="width:${100*yes/(tickets.length||1)}%"></div></div>${tickets.length-yes} ${expired?"overdue":"pending"}`:"Awaiting publication":
 `${!r.published?"Draft":modified(r)?"Unpublished changes":"Published"}${button("Review & publish","review:"+r.i,"gold",busy||!modified(r)&&r.published)}`;
 const stats=roles.map(v=>{
  const n=filled.filter(s=>role(s,s.assignment)===v).length;
  const target=v==="Tank"?2:v==="Healer"?template.healers:null;
  const max=target===2&&v==="Healer"?3:target;
  const hint=target&&(n<target||n>max);
  return `<div class="stat ${hint?"hint":""}" ${target?'tabindex="0" title="Suggested · '+target+(max!==target?"–"+max:"")+' '+v.toLowerCase()+'s"':""}>${icon(v)}${v} <b>${n}</b></div>`;
 }).join("");
 const parties=Array.from({length:template.size/5},(_,i)=>`<div><div class="row groupTitle"><h3>Party ${i+1}</h3><span class="dim">${filled.filter(s=>Math.ceil(s.slot/5)===i+1).length} / 5</span></div>${Array.from({length:5},(_,j)=>{
  const slot=i*5+j+1,s=filled.find(t=>t.slot===slot);
  return `<div data-drop="${r.i}:${slot}">${s?card(s):button("＋ Open seat","pick:"+r.i+":"+slot,"seat empty",published)}</div>`
 }).join("")}</div>`).join("");
 return `<section class="panel run ${tab===r.i+1?"active":""}"><div class="panelHead"><div class="response">${summary}</div><div class="row"><h2><a href="/raids/${esc(r.key)}">${title(r)}</a></h2><span class="counter">${filled.length} / ${template.size}</span></div>
 <div class="times">${clocks}</div></div><div class="stats">${stats}</div><div class="parties">${parties}</div>
 <div data-drop="${r.i}:0"><div class="row groupTitle"><h3>Bench</h3><span>${bench.length}</span></div>${bench.map(s=>card(s)).join("")}${published?"":button("＋ Add to bench","pick:"+r.i+":0","seat empty")}</div></section>`
}
function render(){
 document.body.className=density.toLowerCase();
 root.innerHTML=`<div class="hero"><small>WoW Forever · Raid Planner</small><h1>${esc(template.name)} · ${template.size}m</h1><a href="/raids/${esc(key)}">← Back to raid</a> ${guildSlug?`· <a href="/guilds/${esc(guildSlug)}/planner">Raid Planner</a>`:""} · Suggested per run · 2 tanks, ${template.healers===2?"2–3":template.healers} healers</div>
 <div class="tools"><div class="actions">${button("Draft","draft",published?"":"purple")}${button("Published","live",published?"purple":"")} ${button("Undo","undo","",published||busy||!historyStack.length)}</div>
 <div class="actions">${["Comfortable","Compact","Overview"].map(d=>button(d,"density:"+d,density===d?"purple":"")).join("")}</div></div>
 <div class="note" role="status">${esc(message || (published?"Published rosters · Read only":"Choose a spec, then click the card or drag it to a run. MS = Main Spec · OS = Off Spec. Drafts save automatically."))}</div>
 ${runs.flatMap(r=>r.rows.filter(s=>s.status==="Declined").map(s=>`<p class="warn">⚠ ${esc(s.name)} declined ${title(r)}.</p>`)).join("")}
 <div id="tabs">${["Raiders",...runs.map(r=>esc(r.icon)+" "+r.work.map(display).filter(seated).length+"/"+template.size)].map((v,i)=>button(v,"tab:"+i,tab===i?"purple":"")).join("")}</div>
 <div id="grid">${pool()}${runs.map(run).join("")}</div>`;
}
function playerDialog(remove,run,player){
 const entries=runs.flatMap(r=>r.rows.filter(t=>!t.proposed && t.id).map(t=>({r,t})));
 if(remove && !entries.length)return dialog("<p>No signups to remove.</p>");
 dialog(remove?`<h2>Remove signup</h2><form method="post" action="/raids/remove">
 <input type="hidden" name="revision"><input type="hidden" name="key"><input type="hidden" name="id">
 <label>Player and run<select required id="removeEntry"></select></label>
 <p>This removes the signup and releases the seat immediately. To keep the signup, use Release instead.</p>
 <label><input type="checkbox" name="confirm" value="remove" required> Remove signup and placement</label>
 <button class="danger">Remove signup</button></form>`:"<h2>Add a player or PUG</h2><p>Manual entries cannot confirm online.</p>"+playerForm);
 const form=modal.querySelector("form");
 const f=form.elements;
 if(remove){
   const select=form.querySelector("select");
   select.add(new Option("Choose player and run",""));
   entries.forEach(({r,t},index)=>select.add(new Option(t.name+" · "+raidTitle(r)+" · "+fmt(r.startsAt,"America/Chicago"),String(index),false,r===run && t.id===player?.id)));
   select.onchange=()=>{
     const item=entries[select.value];
     f.confirm.checked=false;
     if(item){f.key.value=item.r.key;f.revision.value=item.r.revision;f.id.value=item.t.id}
   };
   select.onchange();
 }else{
   setupManual(form);
   for(const r of runs)f.key.add(new Option(raidTitle(r)+" · "+fmt(r.startsAt,"America/Chicago"),r.key,false,r.key===key));
   f.key.onchange=()=>{f.revision.value=runs.find(r=>r.key===f.key.value).revision};
   f.key.onchange();
 }
}
function dialog(html){
 modal.removeAttribute("aria-labelledby");
 modal.innerHTML=html+'<div class="actions">'+button("Cancel","close")+'</div>';
 if(!modal.open)modal.showModal();
}
function restore(snapshot){
 runs.forEach((r,i)=>r.work.forEach((s,j)=>{const [assignment,slot,duty,role,spec]=snapshot[i][j];Object.assign(s,{assignment,slot,duty});if(s.proposed)Object.assign(s,{role,spec})}));
}
const problems={membership:"Check that all invited characters are still on the synced guild roster.",invites:"Add this character to the raid's invite list before assigning them.",stale:"Someone changed this raid. Refresh to see the latest roster.",overlap:"A player is rostered in an overlapping raid. Check start times and durations.",assigned:"This character is already rostered for another "+template.name+" run this week. Publish the removal first.",expired:"The confirmation deadline passed. Edit the raid deadline before requesting confirmations.",duty:"Choose only one main tank and one off tank."};
async function save(r,action){
 const body=new URLSearchParams({planner:"1",key:r.key,revision:r.revision});
 const rows=r.work.filter(eligible);
 body.set("additions",JSON.stringify(rows.filter(s=>s.proposed).map(({id,role,spec})=>({id,role,spec}))));
 rows.forEach((s,i)=>{
  body.set("slot"+i,seated(s)?s.slot:s.assignment==="bench"?"bench":"0");
  if(seated(s)){
   body.set("choice"+i,s.assignment);
   if(s.duty)body.set("duty"+i,s.duty);
  }
 });
 const response=await fetch("/raids/"+action,{method:"POST",body});
 const data=await response.json();
 if(data?.reason==="unlinked"){
  const name=r.work.find(t=>t.id===data.id)?.name || "A drafted character";
  throw Error(name+" needs a linked Battle.net character before publication. The draft is saved. Release that spot or ask the player to import their character.");
 }
 if(!data?.saved)throw Error(problems[data?.reason]||"Unable to save. Refresh the page and check your access.");
 r.revision=data.revision;
}
async function edit(fn,undo=false){
 const before=snapshot();
 fn();modal.close();busy=true;message="Saving draft…";render();
 try{
  for(const r of runs)if(JSON.stringify(before[r.i])!==JSON.stringify(positions(r)))await save(r,"draft");
  if(!undo)historyStack.push(before);
  message="Draft saved · Only visible to planners";
 }catch(e){return failure(e)}
 busy=false;render();
}
function failure(e){
 message="Save interrupted. Refresh before continuing.";render();
 dialog('<h2>Check the roster</h2><p>'+esc(e.message)+'</p>'+button("Reload","reload","purple"));
}
function clear(s){Object.assign(s,{assignment:null,slot:0,duty:""})}
function place(s,a,slot,approve=false){
 const r=runs[s.i];
 if(!active(s)||a==="flex"&&!s.flexSpec)return;
 if(a==="bench")return edit(()=>{clear(s);s.assignment="bench"});
 const previous=runs.flatMap(t=>t.work).filter(t=>s!==t&&conflict(s,t));
 if(!approve&&previous.length){
  return dialog(`<small>⚠ Placement conflict</small><h2>Move ${esc(s.name)}?</h2>${previous.map(t=>`<p>${esc(t.name)} is already assigned to ${title(runs[t.i])}. ${t.id===s.id?"This character can only be rostered for one "+esc(template.name)+" run this week.":"These characters share an account and the raids overlap."}</p>`).join("")}<p>Moving changes the draft only. Publish any removals before publishing the new spot.</p>${button("Move in draft",["move",s.i,s.j,a,slot].join(":"),"gold")}`);
 }
 const occupied=n=>r.work.find(t=>seated(t)&&t.slot===n&&!previous.includes(t));
 const dest=slot||s.slot||Array.from({length:template.size},(_,i)=>i+1).find(n=>!occupied(n));
 if(!dest)return dialog("<p>This run is full. Choose a bench spot or release a seat.</p>");
 const swap=occupied(dest);
 if(swap&&swap!==s&&!seated(s))return dialog("<p>Choose an open seat.</p>");
 edit(()=>{
  previous.forEach(clear);
  if(swap&&swap!==s)swap.slot=s.slot;
  s.slot=dest;s.assignment=a;
  if(role(s,a)!=="Tank")s.duty="";
 });
}
function selected(s){
 const choice=people[s.person].choice;
 return choice && spec(s,choice) ? choice : "primary";
}
function clocksFor(r,deadline=false){
 return zones.map(zone=>`<span><small>${zone?"Server time":"Your local time"}</small>${fmt(r.startsAt,zone)}${deadline?`<time>Confirm by ${fmt(r.confirmBy,zone,false)}</time>`:""}</span>`).join("");
}
function choose(s){
 const entries=people[s.person].entries.filter(eligible);
 const cards=entries.map(t=>{
  const r=runs[t.i],id=t.i+":"+t.j;
  const pick=seated(t)?t.assignment:selected(t);
  const full=!seated(t)&&r.work.filter(seated).length>=template.size;
  const label=full?"Run full":seated(t)?pick===t.assignment?"Assigned":"Change spec":"Assign to run";
  const picks=["primary","flex"].filter(a=>spec(t,a)).map(a=>
   `<button type="button" class="pickSpec" data-pick="${t.i}:${a}" aria-pressed="${a===pick}">
    ${specImage(t,a)}<span><small>${a==="flex"?"Off Spec":"Main Spec"}</small><b>${esc(displaySpec(t,a))}</b></span>
    <span class="pickRole">${icon(role(t,a))}${role(t,a)}</span></button>`).join("");
  return `<section class="optionRun" data-run-choice="${t.i}">
   <div class="row"><h3>${title(r)}</h3><span class="availability">${t.assignment==="bench"?"Benched":seated(t)?"Assigned":esc(t.status)}</span></div>
   <div class="times">${clocksFor(r)}</div><div class="pickSpecs">${picks}</div>
   ${seated(t)&&role(t,t.assignment)==="Tank"?'<div class="actions">'+["Tank","Main Tank","Off Tank"].map((v,i)=>button(v,"duty:"+id+":"+i,t.duty===v?"gold":"")).join("")+'</div>':""}
   <div class="pickActions">${t.assignment?button("Release","release:"+id):""}${t.assignment==="bench"?"":button("Bench","place:"+id+":bench:0")}
   ${button(label,"place:"+id+":"+pick+":0","purple",full||pick===t.assignment)}</div>${t.proposed?"":button("Remove signup","removeSignup:"+id,"danger")}</section>`;
 }).join("");
 modal.innerHTML=`<div class="assignPlayer">
  <div class="playerHead"><img alt="" src="/class-icons/${esc(s.characterClass.toLowerCase())}.jpg"><div><small>${esc(s.characterClass)} · ${esc(template.name)}</small>
  <h2 id="playerName" style="color:${classColor(s)}">${esc(s.name)}</h2></div><button data-action="close" aria-label="Close">×</button></div>
  ${entries.length>1?`<div class="runTabs" role="group" aria-label="Choose a run">${entries.map(t=>`<button data-run-tab="${t.i}" aria-pressed="${t.i===s.i}">${title(runs[t.i])}</button>`).join("")}</div>`:""}
  <div class="optionsList">${cards}</div></div>`;
 modal.setAttribute("aria-labelledby","playerName");
 const tabs=modal.querySelectorAll("[data-run-tab]");
 function selectRun(index){
  for(const tab of tabs) tab.setAttribute("aria-pressed",tab.dataset.runTab===index);
  for(const panel of modal.querySelectorAll("[data-run-choice]")) panel.classList.toggle("currentRun",panel.dataset.runChoice===index);
 }
 selectRun(String(s.i));
 for(const tab of tabs) tab.onclick=()=>selectRun(tab.dataset.runTab);
 for(const el of modal.querySelectorAll("[data-pick]")){
  el.onclick=()=>{
   const [i,a]=el.dataset.pick.split(":");
   const panel=el.closest(".optionRun");
   for(const other of panel.querySelectorAll("[data-pick]"))other.setAttribute("aria-pressed",other===el);
   const row=entries.find(t=>t.i===Number(i));
   const assign=panel.querySelector(".pickActions .purple");
   if(assign.textContent==="Run full")return;
   assign.dataset.action="place:"+row.i+":"+row.j+":"+a+":0";
   assign.disabled=row.assignment===a;
   assign.textContent=assign.disabled?"Assigned":seated(row)?"Change spec":"Assign to run";
  };
 }
 if(!modal.open)modal.showModal();
}
modal.addEventListener("close",()=>modal.removeAttribute("aria-labelledby"));
function review(r){
 const seats=r.work.filter(seated),old=r.rows.filter(seated);
 const requests=seats.filter(s=>!s.manual&&live(s).assignment!==s.assignment);
 const removed=old.filter(s=>!seated(r.work[r.rows.indexOf(s)]));
 const conflicts=runs.filter(t=>t!==r&&t.rows.some(s=>seats.some(v=>conflict(v,{...s,i:t.i}))));
 const names=rows=>rows.map(s=>esc(s.name)).join(", ");
 const expired=requests.length&&Date.now()>=Date.parse(r.confirmBy);
 const remaining=runs.filter(t=>t!==r&&modified(t));
 dialog(`<small>Review this run only</small><h2>${title(r)}</h2>
 <p>${seats.length} assigned · ${r.work.filter(s=>s.assignment==="bench").length} benched · ${seats.filter(s=>live(s).confirmed&&live(s).assignment===s.assignment).length} confirmations kept</p>
 <p>Suggested · 2 tanks, ${template.healers===2?"2–3":template.healers} healers</p>
 ${requests.length?"<p>Request confirmation from "+names(requests)+"</p>":""}
 ${removed.length?"<p>Release seats for "+names(removed)+"</p>":""}
 ${remaining.length?'<p class="warn">⚠ Other drafts stay private · '+remaining.map(title).join(", ")+'</p>':""}
 ${conflicts.length?'<p class="warn">⚠ Publish the conflicting removals first in '+conflicts.map(title).join(", ")+'</p>':""}
 ${expired?'<p class="warn">'+problems.expired+'</p>':""}
 ${button("Publish "+title(r),"publish:"+r.i,"gold",!!conflicts.length||!!expired)}`);
}
root.addEventListener("input",e=>{
 if(e.target.id!=="search")return;
 query=e.target.value;const node=document.createElement("template");
 node.innerHTML=pool();
 root.querySelector(".poolList").replaceChildren(...node.content.querySelector(".poolList").children);
 root.querySelector(".pool .counter").textContent=root.querySelectorAll(".poolList .seat").length;
});
document.addEventListener("click",async e=>{
 const card=e.target.closest("[data-player]");
 const action=e.target.closest("[data-action]")?.dataset.action || (card && "choose:"+card.dataset.player);
 if(!action)return;
 const [act,i,j,a,n]=action.split(":"),r=runs[i],s=r?.work[j];
 if(act==="close")return modal.close();
 if(act==="reload")return location.reload();
 if(busy)return;
 if(act==="live"||act==="draft"){published=act==="live";message=""}
 else if(act==="source"){directory=i==="members";query="";filter="All"}
 else if(act==="member")return memberDialog(members[i]);
 else if(act==="filter")filter=i;
 else if(act==="tab")tab=+i;
 else if(act==="density")density=i;
 else if(published)return;
 else if(act==="manual"||act==="removeSignup")return playerDialog(act==="removeSignup",r,s);
 else if(act==="invite"){
  const box=e.target.closest(".optionRun");
  s.spec=box.querySelector("[name=proposedSpec]").value;
  s.role=box.querySelector("[name=proposedRole]").value;
  if(s.spec)return place(s,a,0);
 }
 else if(act==="review")return review(r);
 else if(act==="undo"&&historyStack.length)return edit(()=>restore(historyStack.pop()),true);
 else if(act==="choose")return choose(s);
 else if(act==="spec"&&n==="true"){
  people[s.person].choice=a;
  for(const badge of card.querySelectorAll(".skill"))badge.setAttribute("aria-pressed",badge===e.target.closest(".skill"));
  return;
 }
 else if(act==="spec"||act==="place"||act==="move")return place(s,a,Number(n)||0,act==="move");
 else if(act==="release")return edit(()=>clear(s));
 else if(act==="duty")return edit(()=>s.duty=["","Main Tank","Off Tank"][a]);
 else if(act==="pick")return dialog('<h2>'+title(r)+'</h2>'+ (r.work.filter(t=>active(t)&&eligible(t)&&!seated(t)).map(t=>'<div class="row"><b>'+esc(t.name)+'</b><div class="actions">'+(+j?["primary","flex"].filter(v=>spec(t,v)).map(v=>button(icon(role(t,v))+" "+esc(displaySpec(t,v)),["place",i,t.j,v,j].join(":"))).join(""):button("Bench","place:"+i+":"+t.j+":bench:0"))+'</div></div>').join("")||"<p>No available signups.</p>"));
 else if(act==="publish"){
  busy=true;modal.close();message="Publishing…";render();
  try{await save(r,"compose");location.reload()}catch(err){busy=false;message="Publication failed. Review the draft.";render();dialog("<h2>Check the roster</h2><p>"+esc(err.message)+"</p>"+button("Reload","reload"))}
  return;
 }
 render();
});
root.addEventListener("dragstart",e=>{
 const source=e.target.closest("[data-player]");
 if(!source||published||busy)return e.preventDefault();
 const [i,j]=source.dataset.player.split(":");
 const row=runs[i].work[j];
 drag={s:row,a:e.target.closest(".skill")?.dataset.action.split(":")[3] || (source.closest(".pool")?selected(row):null)};
 e.dataTransfer.setData("text/plain",source.dataset.player);
});
root.addEventListener("dragover",e=>{if(drag&&e.target.closest("[data-drop]"))e.preventDefault()});
root.addEventListener("dragend",()=>drag=null);
root.addEventListener("drop",e=>{
 const target=e.target.closest("[data-drop]");
 if(!target||!drag||busy||published)return;
 e.preventDefault();
 const [i,slot]=target.dataset.drop.split(":").map(Number);
 const s=people[drag.s.person].entries.find(t=>t.i===i&&eligible(t));
 const a=drag.a||(seated(drag.s)?drag.s.assignment:"primary");
 drag=null;
 if(!s||slot&&a==="flex"&&!s.flexSpec)return dialog("<p>This player or spec is unavailable for this run.</p>");
 place(s,slot?a:"bench",slot);
});
render();
