import {raidTitle} from "./raid-title.js";
import {variantsFor,resolveSpec,compatibleRole} from "./forever-specs.js";
import { classes, specsFor, compositionGroup, specLabel } from "./forever-specs.js";
"use strict";
document.body.classList.add("archive");
const {runs:[raid],members,preview,timeDisplay}=JSON.parse(document.querySelector("#data").textContent);
const root=document.querySelector("#planner"),modal=document.querySelector("#modal");
const size=raid.template.size;
const esc=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const btn=(label,action,cls="",disabled=false)=>`<button type="button" class="${cls}" data-do="${action}" ${disabled?"disabled":""}>${label}</button>`;
const trees=Object.fromEntries(classes.map(characterClass=>[characterClass,specsFor({characterClass})]));
const roles=["Main Tank","Off Tank","Healer","DPS"], marks=["Unmarked","Present","Late","Absent","Excused"];
const opts=(items,current)=>[...new Set([...items,current].filter(Boolean))].map(x=>`<option ${x===current?"selected":""}>${esc(x)}</option>`).join("");
const original=raid.rows.map((s,index)=>({
 source:"existing",index,guest:s.guest,name:s.name,id:s.id,characterClass:s.characterClass,
 slot:s.slot || 0,mark:s.attended||"Unmarked",role:s.msRole||s.duty||(s.assignment==="flex"?s.flexRole:s.role)||"",
 spec:s.historySpec??(s.assignment==="flex"?s.flexSpec:s.spec)??""
}));
for(const s of original)if(raid.rows[s.index].slot==null && (raid.rows[s.index].group || ["primary","flex"].includes(raid.rows[s.index].assignment))){
 const group=raid.rows[s.index].group;
 const first=((group||1)-1)*5+1;
 s.slot=Array.from({length:group?5:size},(_,i)=>first+i).find(slot=>!original.some(t=>t.slot===slot))||0;
}
let rows=structuredClone(original),stack=[],query="",selected=null,tab=1,picked=null,drag=null,saving=false;
const dirty=()=>JSON.stringify(rows)!==JSON.stringify(original);
const title=esc(raidTitle(raid));
const when=(timeDisplay==="local"?[undefined]:timeDisplay==="server"?["America/Chicago"]:["America/Chicago",undefined]).map(timeZone=>`<span><small>${timeZone?"Server time":"Your local time"}</small>${new Date(raid.startsAt).toLocaleString("en-US",{timeZone,weekday:"short",month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"})}</span>`).join("");
function change(fn){
 stack.push(structuredClone(rows));fn();picked=null;selected=null;render();
}
function identity(s){
 const cls=s.characterClass;
 return (Object.hasOwn(trees,cls)?`<img src="/class-icons/${cls.toLowerCase()}.jpg" alt="">`:"")+`<span class="who"><b>${esc(s.name)}</b><em>${esc([cls,s.role,variant(cls,s.spec,s.role)?.label||"Unknown spec",s.guest&&"PUG"].filter(Boolean).join(" · "))}</em></span>`;
}
function seat(s){
 const i=rows.indexOf(s);
 return `<div class="seat ${picked===i?"chosen":""}" draggable="true" data-row="${i}">
 <button class="person" data-do="edit:${i}">${identity(s)}</button>
 <select class="markColor" data-status="${esc(s.mark)}" aria-label="Attendance for ${esc(s.name)}" data-mark="${i}">${opts(marks,s.mark)}</select>
 ${btn(picked===i?"Cancel":"Move","move:"+i)}</div>`;
}
function list(){
 const visible=members.map((m,i)=>({...m,i})).filter(m=>!rows.some(r=>r.id===m.id || r.name.toLowerCase()===m.name.toLowerCase()) && (m.name+" "+m.characterClass).toLowerCase().includes(query.toLowerCase()));
 root.querySelector(".poolList").innerHTML=visible.map(m=>`<button class="seat" draggable="true" data-member="${m.i}" data-do="add:${m.i}">${identity(m)}＋</button>`).join("")||"<p>No matching members.</p>";
}
function render(){
 const seated=rows.filter(r=>r.slot);
 const stats=["Tank","Healer","Melee","Ranged"].map(role=>{
   const n=seated.filter(r=>role===compositionGroup(r.characterClass,r.spec,r.role)).length;
   return `<div class="stat"><img class="role" alt="" src="/role-icons/${role}.svg">${role} <b>${n}</b></div>`;
 }).join("");
 const groups=Array.from({length:size/5},(_,g)=>`<div><div class="row groupTitle"><h3>Party ${g+1}</h3><span>${seated.filter(r=>Math.ceil(r.slot/5)===g+1).length} / 5</span></div>${Array.from({length:5},(_,j)=>{
   const slot=g*5+j+1,s=rows.find(r=>r.slot===slot);
   return `<div data-slot="${slot}">${s?seat(s):btn("＋ Open seat","slot:"+slot,"seat empty")}</div>`;
 }).join("")}</div>`).join("");
 root.innerHTML=`<div class="hero"><small>WoW Forever · Historical editing${preview?" · Local preview":""}</small><h1>${title}</h1>
 ${preview?"Sample roster":`<a href="/raids/${esc(raid.key)}">← Back to raid</a>`} · ${esc(raid.template.name)} · ${size}m · Suggested ${raid.template.tanks} tanks, ${raid.template.healers} healers</div>
 <div class="tools"><div class="actions">${btn("Undo","undo","",!stack.length)}${btn("Mark All Present","present","",!seated.length)}</div>${btn("Review & Save","review","gold",!dirty())}</div>
 <div class="note" role="status">${picked!==null?"Choose a seat to move or swap players.":selected?"Choose a member for seat "+selected+".":"Drag to rearrange or select a player to edit. Changes stay here until saved. No invitations or confirmations."}</div>
 <div id="tabs">${btn("Guild Members","pool",!tab?"purple":"")}${btn("Roster","run",tab?"purple":"")}</div>
 <div id="grid"><section class="panel pool ${!tab?"active":""}"><div class="row"><h2>All Guild Members</h2>${btn("＋ PUG","manual","purple")}</div>
 <div class="poolSearch"><input id="search" aria-label="Find a member" placeholder="Search name or class…" value="${esc(query)}"></div><div class="poolList"></div></section>
 <section class="panel run ${tab?"active":""}"><div class="panelHead"><div class="row"><h2>${title}</h2><span class="counter">${seated.length} / ${size}</span></div><div class="times">${when}</div></div>
 <div class="stats">${stats}</div><div class="parties">${groups}</div>
 <div data-slot="0"><h3>Unseated · ${rows.length-seated.length}</h3>${rows.filter(r=>!r.slot).map(seat).join("")}${btn("Move out of party","slot:0","seat empty",picked===null)}</div></section></div>`;
 list();
}
function move(i,slot){
 const other=slot&&rows.find(s=>s.slot===slot);
 change(()=>{if(other)other.slot=rows[i].slot;rows[i].slot=slot});
}
const colors={Warrior:"#e4b788",Mage:"#69ccf0",Priest:"#fff",Paladin:"#f58cba",Hunter:"#abd473",Warlock:"#b49adc",Rogue:"#fff569",Shaman:"#62aaff",Druid:"#ff963d"};
const picture=path=>`<img alt="" src="/${path}">`;
const portrait=c=>classes.includes(c)?picture("class-icons/"+c.toLowerCase()+".jpg"):"?";
const badge=v=>v?.icon?picture("role-icons/"+v.icon+".jpg"):"";
const duty=g=>["Melee","Ranged","Tank","Healer"].includes(g)?picture("role-icons/"+g+".svg"):"";
const position=n=>n?"Party "+Math.ceil(n/5)+" · Seat "+((n-1)%5+1):"Unseated";
const variant=(c,t,r)=>resolveSpec(c,t,r)||resolveSpec(c,t);
function edit(s,index){
 const manual=s.source==="manual";
 let cls=s.characterClass||(manual?"Priest":""),role=s.role||"DPS",spec=s.spec||"";
 let slot=index!==undefined?s.slot:selected??Array.from({length:size},(_,i)=>i+1).find(n=>!rows.some(t=>t.slot===n))??0;
 modal.innerHTML=`<form class="seatEditor">
 <div class="archivePlayerHead"></div>
 ${manual?`<div class="guestFields"><label>Character name<input name="player" required maxlength="64" value="${esc(s.name)}"></label><label>Class<select name="cls">${opts(classes,cls)}</select></label></div>`:""}
 <div class="seatLayout"><div>
 <fieldset><legend>Role</legend><div class="duties"></div></fieldset>
 <fieldset><legend>Specialization</legend><div class="talents"></div></fieldset>
 <label class="markLine">Attendance<select name="mark" class="markColor">${opts(marks,s.mark||"Unmarked")}</select></label>
 </div><div><div class="mapHead">Seat<button type="button" data-slot="0">Unseat</button></div>
 <div class="seatMap"></div><div class="destination" aria-live="polite"></div></div></div>
 <p role="alert"></p><div class="actions">${index!==undefined?btn("Remove","remove:"+index):""}${btn("Cancel","close")}<button class="gold">Apply</button></div>
 <div class="seatTip" hidden></div></form>`;
 const form=modal.querySelector("form"),find=q=>form.querySelector(q),tip=find(".seatTip");
 const mark=form.elements.mark;
 mark.onchange=()=>mark.dataset.status=mark.value;
 mark.onchange();
 function draw(){
   const focus=document.activeElement?.dataset.pick;
   find(".archivePlayerHead").innerHTML=portrait(cls)+`<div><small>Historical roster · ${esc(cls||"PUG")}</small><h2 style="color:${colors[cls]||"inherit"}">${esc(s.name||"Add a PUG")}</h2></div>`;
   const choices=variantsFor(cls),active=variant(cls,spec,role);
   const option=(id,label,on)=>`<button type="button" data-pick="${id}" aria-pressed="${on}">${label}</button>`;
   const jobs=[...new Set(choices.map(v=>v.role))];
   const available=roles.filter(r=>!jobs.length||jobs.includes(r.endsWith("Tank")?"Tank":r)||role===r);
   find(".duties").innerHTML=available.map(r=>option(r,duty(compositionGroup(cls,spec,r))+r,r===role)).join("")+
     (role==="Tank"?"<small>Tank · duty unspecified</small>":"");
   find(".talents").innerHTML=choices.map((v,i)=>option(i,(badge(v)||portrait(cls))+esc(v.label),v===active)).join("")+option(-1,"? Unknown",!active);
   find(".seatMap").innerHTML=Array.from({length:size/5},(_,g)=>`<div class="partyLine"><span>Party ${g+1}</span>`+
    Array.from({length:5},(_,i)=>{
      const n=g*5+i+1,person=rows.find(t=>t.slot===n);
      if(!person)return `<button type="button" data-slot="${n}" class="vacancy" aria-label="${position(n)} · Open seat">＋</button>`;
      const current=person===s,c=current?cls:person.characterClass,r=current?role:person.role,t=current?spec:person.spec;
      const v=variant(c,t,r),job=duty(compositionGroup(c,t,r)),icon=badge(v)||portrait(c);
      const info=[person.name,c,v?.label||"Unknown spec",r,position(n),current?"Current seat":s.slot?"Swap":"Unseat occupant"];
      return `<button type="button" data-slot="${n}" class="${current?"originalSeat":""}" aria-label="${esc(info.join(" · "))}">
        <i>${icon}${job}</i><template><b style="color:${colors[c]||"inherit"}">${portrait(c)}${esc(person.name)} · ${esc(c)}</b>
        <span>${icon}${esc(info[2])} · ${job}${esc(r)}</span><span>${position(n)} · ${info[5]}</span></template></button>`;
    }).join("")+"</div>").join("");
   if(focus)find('[data-pick="'+focus+'"]')?.focus({preventScroll:true});
   destination();
 }
 function destination(){
   for(const b of form.querySelectorAll("[data-slot]"))b.setAttribute("aria-pressed",String(+b.dataset.slot===slot));
   const other=slot&&rows.find(t=>t.slot===slot&&t!==s);
   find(".destination").textContent=other?(s.slot?"Swap with ":"Unseat ")+other.name+" · "+position(slot):!slot?"Unseated":(slot===s.slot?"Current seat · ":"Move to ")+position(slot);
 }
 form.onclick=e=>{
   const b=e.target.closest("button");if(!b)return;
   tip.hidden=true;
   if(b.dataset.slot!==undefined){slot=+b.dataset.slot;destination();return}
   const pick=b.dataset.pick;if(!pick)return;
   if(roles.includes(pick)){
     role=pick;
     if(!compatibleRole(cls,spec,role))spec="";
   }else{
     const v=variantsFor(cls)[+pick];
     spec=v?.spec||"";
     if(v&&!(v.role==="Tank"&&role.endsWith("Tank")))role=v.role;
   }
   draw();
 };
 function showTip(e){
   const b=e.target.closest(".seatMap button");if(!b)return;
   const content=b.querySelector("template");
   tip.replaceChildren(content?content.content.cloneNode(true):b.getAttribute("aria-label"));
   tip.hidden=false;
   const box=b.getBoundingClientRect(),bounds=modal.getBoundingClientRect();
   tip.style.left=Math.max(5,Math.min(modal.clientWidth-tip.offsetWidth-5,box.left-bounds.left+(box.width-tip.offsetWidth)/2))+"px";
   tip.style.top=modal.scrollTop+(box.top-bounds.top>tip.offsetHeight+8?box.top-bounds.top-tip.offsetHeight-7:box.bottom-bounds.top+6)+"px";
 }
 form.onpointerover=showTip;
 form.onfocusin=showTip;
 form.onpointerout=form.onfocusout=()=>tip.hidden=true;
 if(manual)form.elements.cls.onchange=()=>{cls=form.elements.cls.value;spec="";role="DPS";draw()};
 draw();
 form.onsubmit=e=>{
   e.preventDefault();
   const values=Object.fromEntries(new FormData(form)),name=manual?values.player.trim():s.name;
   if(!name || rows.some(t=>t!==s&&t.name.toLowerCase()===name.toLowerCase())){form.querySelector("p").textContent="Enter a unique character name.";return}
   const next={...s,name,characterClass:values.cls||s.characterClass,role,spec,slot,mark:values.mark};
   modal.close();tab=1;
   change(()=>{
     const other=next.slot&&rows.find(t=>t.slot===next.slot);
     if(other)other.slot=s.slot||0;
     if(index===undefined)rows.push(next);else rows[index]=next;
   });
 };
 modal.showModal();
}
function review(){
 const summary=s=>s?[s.slot?"Party "+Math.ceil(s.slot/5)+" · Seat "+((s.slot-1)%5+1):"Unseated",s.role,specLabel(s.characterClass,s.spec,s.role),s.mark].filter(Boolean).join(" · "):"Removed";
 const changes=[...original.map(a=>[a,rows.find(b=>b.index===a.index)]),...rows.filter(b=>b.source!=="existing").map(b=>[null,b])].filter(([a,b])=>!a||!b||summary(a)!==summary(b));
 modal.innerHTML=`<small>Historical editing</small><h2>Review & Save</h2><p>${title} · This raid only</p>${changes.map(([a,b])=>`<div class="row"><div><b>${esc((a||b).name)}</b><p>${a?esc(summary(a)):"Added"} → ${esc(summary(b))}</p></div></div>`).join("")}<p role="alert"></p><div class="actions">${btn("Cancel","close")}${btn(preview?"Apply locally":"Save changes","save","gold",!changes.length)}</div>`;
 modal.showModal();
}
async function save(){
 if(saving)return;
 if(preview){rows.forEach((s,index)=>Object.assign(s,{index,source:"existing"}));original.splice(0,original.length,...structuredClone(rows));stack=[];modal.close();render();return}
 saving=true;
 try{
   const body=new URLSearchParams({key:raid.key,revision:raid.revision,rows:JSON.stringify(rows)});
   const response=await fetch("/raids/history",{method:"POST",body});
   const data=await response.json();
   if(!data.saved)throw Error(data.reason==="stale"?"This raid changed. Reload and review the latest roster.":"Unable to save. Check roster details and access.");
   stack=[];location.assign("/raids/"+encodeURIComponent(raid.key)+"?saved#board");
 }catch(error){saving=false;modal.querySelector('[role="alert"]').textContent=error.message;}
}
document.addEventListener("click",e=>{
 const target=e.target.closest("[data-do]");
 if(!target||saving)return;
 const [cmd,value]=target.dataset.do.split(":"),i=Number(value);
 if(cmd==="close")modal.close();
 if(cmd==="undo"){rows=stack.pop();picked=null;selected=null;render()}
 if(cmd==="present"&&confirm("Mark every seated player Present, replacing any previous attendance marks?"))change(()=>rows.forEach(s=>{if(s.slot)s.mark="Present"}));
 if(cmd==="pool"||cmd==="run"){tab=Number(cmd==="run");render()}
 if(cmd==="slot"){if(picked!==null)move(picked,i);else{selected=i;tab=0;render();root.querySelector("#search").focus()}}
 if(cmd==="move"||cmd==="edit"){
   if(picked!==null&&picked!==i)move(picked,rows[i].slot);
   else if(cmd==="edit")edit(rows[i],i);
   else{picked=picked===i?null:i;render()}
 }
 if(cmd==="add")edit({source:"guild",...members[i]});
 if(cmd==="manual")edit({source:"manual"});
 if(cmd==="remove"){modal.close();change(()=>rows.splice(i,1))}
 if(cmd==="review")review();
 if(cmd==="save")save();
});
root.oninput=e=>{if(e.target.id==="search"){query=e.target.value;list()}};
root.onchange=e=>{if(e.target.hasAttribute("data-mark"))change(()=>rows[+e.target.dataset.mark].mark=e.target.value)};
root.ondragstart=e=>{drag=e.target.closest("[draggable=true]")?.dataset;if(drag)e.dataTransfer.setData("text/plain","raid")};
root.ondragover=e=>{if(drag&&e.target.closest("[data-slot]"))e.preventDefault()};
root.ondragend=()=>drag=null;
root.ondrop=e=>{
 const dest=e.target.closest("[data-slot]");
 if(!drag||!dest)return;
 e.preventDefault();const slot=+dest.dataset.slot;
 if(drag.row!==undefined)move(+drag.row,slot);
 else{selected=slot;edit({source:"guild",...members[+drag.member]})}
 drag=null;
};
window.onbeforeunload=e=>{if(!preview&&!saving&&dirty()){e.preventDefault();e.returnValue=true}};
render();
