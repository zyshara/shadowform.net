import { specPicker } from "./spec-picker.js";
// Also loaded as a browser module so the scheduling preview and server agree.
export const serverZone = "America/Chicago";
export function deadlineMinutes(days, minutes) {
  if (!/^\d{1,2}$/.test(days) || !/^\d{1,4}$/.test(minutes) || Number(minutes) >= 1440) return null;
  const total = Number(days) * 1440 + Number(minutes);
  return total <= 10080 ? total : null;
}
export function intervalMinutes(values,prefix){
  const parts=["Days","Hours","Minutes"].map(unit=>values[prefix+unit]);
  if(parts.some(part=>!/^\d{1,2}$/.test(part)))return null;
  const [days,hours,minutes]=parts.map(Number);
  if(hours>23 || minutes>59)return null;
  const total=days*1440+hours*60+minutes;
  if(prefix==="run")return total>0 && total<=1440 ? total : null;
  return total<=10080 ? total : null;
}
export function resolveStart(input) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(input)) return null;
  const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: serverZone, dateStyle: "short", timeStyle: "short" });
  const candidates = ["-05:00","-06:00"]
    .map(offset => new Date(input + offset))
    .filter(d => Number.isFinite(+d) && fmt.format(d).replace(" ", "T") === input);
  return candidates.length === 1 ? candidates[0] : null;
}
export function displayTime(date, timeZone) {
  return new Intl.DateTimeFormat("en-US", { timeZone, weekday:"short", month:"short", day:"numeric",
    year:"numeric", hour:"numeric", minute:"2-digit", timeZoneName:"short" }).format(new Date(date));
}
export function ticketCountdown(date,now,diff,duration=180) {
  const remaining=date-now;
  if(remaining<=0)return remaining > -duration*60000?"In progress":"Ended";
  if(diff>0)return diff===1?"Starts tomorrow":"Starts in "+diff+" days";
  if(remaining<60000)return "Starts in under a minute";
  const hours=remaining>=3600000;
  const count=hours?Math.round(remaining/3600000):Math.floor(remaining/60000);
  return "Starts in "+count+(hours?" hour":" minute")+(count===1?"":"s");
}
if (typeof document !== "undefined") {
  const mode=document.documentElement.dataset.clock;
  const calendarZone=mode==="server"?serverZone:undefined;
  const day=(date,zone)=>date.toLocaleDateString("sv-SE",{timeZone:zone});
  function refresh(){
    const now=new Date();
    for(const tab of document.querySelectorAll(".agenda .dateTab")){
      const date=new Date(tab.closest(".event").querySelector("time").dateTime);
      const diff=(Date.parse(day(date,calendarZone))-Date.parse(day(now,calendarZone)))/86400000;
      const part=options=>date.toLocaleDateString("en-US",{timeZone:calendarZone,...options});
      const ticket=tab.closest(".agendaTicket");
      const relative=ticket?.querySelector(".ticketRelative");
      if(relative)relative.textContent=ticketCountdown(date,now,diff,Number(ticket.dataset.duration));
      const label=ticket?"":diff===0?"Today":diff===1?"Tomorrow":diff>1&&diff<=7?"In "+diff+" days":"";
      tab.setAttribute("aria-label",part({dateStyle:"full"})+(calendarZone?" server":" local"));
      tab.innerHTML=`<small>${part({month:"short"})}</small><b>${part({day:"numeric"})}</b>${part({weekday:"short"})}${label?"<span>"+label+"</span>":""}`;
    }
    for(const timer of document.querySelectorAll("[data-due]")){
      const left=Math.ceil((Date.parse(timer.dataset.due)-now)/60000);
      timer.textContent=left<=0?"Deadline passed":(left>=60?Math.floor(left/60)+"h ":"")+left%60+"m left";
    }
  }
  if(document.querySelector(".dateTab,[data-due]")){
    refresh();
    setInterval(refresh,30000);
  }
  document.addEventListener("click",event=>{
    const clicked=event.target.closest(".question button");
    for(const button of document.querySelectorAll(".question button")){
      button.setAttribute("aria-expanded",String(button===clicked && button.getAttribute("aria-expanded")!=="true"));
    }
  });
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape")for(const button of document.querySelectorAll(".question button")){
      button.setAttribute("aria-expanded","false");
      button.blur();
    }
  });
  for (const node of document.querySelectorAll("time[data-local]")) node.textContent = displayTime(node.dateTime);
  for (const node of document.querySelectorAll(".raidWhen time")) {
    const timeZone=node.hasAttribute("data-local") ? undefined : serverZone;
    const date=new Date(node.dateTime);
    const day=document.createElement("span");
    day.textContent=date.toLocaleDateString("en-US",{timeZone,weekday:"short",month:"short",day:"numeric",year:"numeric"});
    node.replaceChildren(day,date.toLocaleTimeString("en-US",{timeZone,hour:"numeric",minute:"2-digit",timeZoneName:"short"}));
  }
  for (const node of document.querySelectorAll(".agenda .event time")) {
    const date=new Date(node.dateTime);
    const timeZone=node.hasAttribute("data-local") ? undefined : serverZone;
    const otherDate=day(date,timeZone)!==day(date,calendarZone);
    node.title=displayTime(date,timeZone);
    node.setAttribute("aria-label",node.title);
    node.textContent=date.toLocaleTimeString("en-US",{timeZone,hour:"numeric",minute:"2-digit",timeZoneName:"short",
      ...(otherDate ? {weekday:"short",month:"short",day:"numeric"} : {})});
  }
  const form = document.querySelector("#schedule");
  if (form) {
    const fields = form.elements;
    function update() {
      const start = resolveStart(fields.start.value);
      if(fields.invites){
      fields.invites.required = fields.visibility.value === "Invite-only";
      fields.invites.closest("label").hidden = !fields.invites.required;
      }
      document.getElementById("recommended").textContent=fields.template.selectedOptions[0]?.dataset.composition || "";
      const values=Object.fromEntries(Array.from(form.querySelectorAll(".units input"),el=>[el.name,el.value]));
      const clocks=[["start",start]];
      for(const prefix of fields.confirmMinutes?["run","confirm","close"]:["run"]){
        const offset=intervalMinutes(values,prefix);
        const date=start && offset!==null && new Date(+start+(prefix==="run"?1:-1)*offset*60000);
        const invalid=offset===null ? (prefix==="run"?"Choose a duration from one minute to one day.":"Choose an offset up to seven days.") :
          prefix==="close" && form.getAttribute("action")!=="/raids/edit" && date && +date<=Date.now() ? "Choose a signup deadline in the future." : "";
        fields[prefix+"Minutes"].setCustomValidity(invalid);
        clocks.push([prefix,date]);
      }
      fields.namedItem("title").setCustomValidity(fields.namedItem("title").value.trim() ? "" : "Enter a raid title.");
      fields.start.setCustomValidity(form.getAttribute("action")==="/raids/backfill" && start && +start>=Date.now() ? "Choose a time in the past." : fields.start.value && !start ? "Invalid or ambiguous server time. Choose another time." : "");
      for (const [key, d] of clocks) {
        for (const side of ["server","local"]) {
          document.getElementById(key + side).textContent = d && Number.isFinite(+d)
            ? displayTime(d, side === "server" ? serverZone : undefined) : "—";
        }
      }
    }
    form.addEventListener("input", update);
    update();
  }
  const menu=document.querySelector("#raidMenu");
  if(menu){
    document.querySelector("#raidMore").onclick=()=>menu.showModal();
    menu.querySelector("button").onclick=()=>menu.close();
    const reason=menu.querySelector("textarea");
    if(reason)reason.oninput=()=>reason.setCustomValidity(reason.value.trim()?"":"Enter a cancellation reason.");
  }
  const signup = document.querySelector("#signup");
  if (signup) {
    const character = signup.elements.namedItem("id");
    function loadCharacter(){
      const option=character.selectedOptions[0];
      const previous=JSON.parse(option.dataset.signup || "{}");
      const f=signup.elements;
      f.status.value=previous.status || "Available";
      specPicker(f.spec,f.role,option.dataset.class,previous.spec,previous.role);
      specPicker(f.flexSpec,f.flexRole,option.dataset.class,previous.flexSpec,previous.flexRole,{empty:"None"});
      update();
    }
    function update() {
      const absent = signup.elements.status.value === "Absent";
      for (const group of signup.querySelectorAll("fieldset")) group.disabled = absent;
      const { flexRole, flexSpec } = signup.elements;
      const duplicate=flexSpec.value && flexSpec.value===signup.elements.spec.value && flexRole.value===signup.elements.role.value;
      flexSpec.setCustomValidity(flexSpec.selectedOptions[0]?.dataset.pending?"Select an Off Spec variant or None.":duplicate?"Choose a different Off Spec or select None.":"");
      flexSpec.required = Boolean(flexRole.value);
      flexRole.required = Boolean(flexSpec.value.trim());
    }
    character.addEventListener("change",loadCharacter);
    signup.addEventListener("change",update);
    loadCharacter();
  }
}

if (typeof document !== "undefined") {
  const board=document.querySelector(".raidRoster");
  board?.addEventListener("click",event=>{
    const filter=event.target.closest("[data-filter]")?.dataset.filter;
    if(!filter)return;
    for(const button of board.querySelectorAll("[data-filter]"))button.setAttribute("aria-pressed",String(button.dataset.filter===filter));
    for(const seat of board.querySelectorAll(".raidSeat"))seat.hidden=filter!=="All" && seat.dataset.status!==filter;
    for(const party of board.querySelectorAll(".party,.otherPlayers"))party.hidden=!party.querySelector(".raidSeat:not([hidden])");
  });
  board?.addEventListener("submit",event=>{
    const name=event.target.dataset.player;
    if(name && !window.confirm("Confirm on behalf of "+name+"? Only confirm if they agreed to attend. This action will appear in the audit log."))event.preventDefault();
  });
}

if(typeof document!=="undefined"){
  const search=document.querySelector("#accountSearch");
  if(search){
    const groups=[...document.querySelectorAll(".accountTable tbody")];
    const count=document.querySelector("#accountCount");
    const summary=count.textContent;
    const index=groups.map(group=>[...group.querySelectorAll("th,td")].map(c=>c.textContent).join(" ").normalize("NFKC").toLowerCase());
    function filterAccounts(){
      const terms=search.value.trim().normalize("NFKC").toLowerCase().split(/\s+/);
      let found=0;
      groups.forEach((g,i)=>{
        g.hidden=!terms.every(t=>index[i].includes(t));
        if(!g.hidden)found++;
      });
      count.textContent=search.value.trim()?found+" of "+groups.length+" accounts":summary;
      document.querySelector("#noAccounts").hidden=found>0;
    }
    search.addEventListener("input",filterAccounts);
    filterAccounts();
  }
}

export function setupRaidPanels(root) {
  const scope = root.dataset.panelScope;
  const browse = root.querySelector('a[href="#available-raids"]');
  let firstAvailable = true;
  root.querySelectorAll("section.upcoming, section.guildSection").forEach((panel,index) => {
    const header = panel.querySelector(".dashHeader");
    if(!header)return;
    const other = panel.classList.contains("otherRaids");
    const identity = panel.dataset.fold || header.querySelector(".guildHostLink")?.getAttribute("href") || (other ? "other" : "upcoming");
    const key = (panel.dataset.fold ? "guild-panels:" : "raid-panels:") + scope + ":" + identity;
    const populated = !!panel.querySelector(".agendaTicket");
    const rows = Array.from(panel.children).filter(row => row !== header);
    const button = document.createElement("button");
    button.className = "foldBtn";
    button.type = "button";
    button.innerHTML = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
    rows.forEach((row,i) => {if(!row.id) row.id = "raid-panel-" + index + "-" + i});
    button.setAttribute("aria-controls",rows.map(row => row.id).join(" "));
    header.querySelector(".charCount").append(button);
    function show(open) {
      button.setAttribute("aria-expanded",String(open));
      button.setAttribute("aria-label",(open ? "Collapse " : "Expand ") + header.querySelector("h2").textContent.trim().replace(/\s*\?$/, ""));
      panel.classList.toggle("folded",!open);
      rows.forEach(row => row.hidden = !open);
    }
    let saved;
    try { if(scope) saved = localStorage.getItem(key) } catch { /* Storage unavailable */ }
    show(identity === "registry" ? panel.hasAttribute("data-error") : saved == null ? !other || populated : saved === "open");
    button.addEventListener("click",() => {
      const open = button.getAttribute("aria-expanded") !== "true";
      show(open);
      try { if(scope && identity !== "registry") localStorage.setItem(key,open ? "open" : "closed") } catch { /* Page-only preference */ }
    });
    if(firstAvailable && populated && panel.classList.contains("guildSection")) {
      firstAvailable = false;
      panel.id = "available-raids";
      browse?.addEventListener("click",event => {
        event.preventDefault();
        show(true);
        button.focus({preventScroll:true});
        panel.scrollIntoView({block:"start"});
      });
    }
  });
}

if(typeof document !== "undefined") document.querySelectorAll(".dashboard[data-panel-scope]").forEach(setupRaidPanels);

if(typeof document !== "undefined" && document.querySelector(".dashboard [data-tip]")) {
  import("./tooltip.js").then(({attachTooltip})=>{
    for(const target of document.querySelectorAll(".dashboard [data-tip]"))
      attachTooltip(target,target.dataset.tip,{toggle:target.tagName!=="A"});
  });
}
