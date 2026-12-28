const board = document.querySelector("#board");
const hint = board.querySelector("#hint");
const initial = hint.textContent;
const save = board.querySelector("#commit");
let picked, dragging;
let dirty = false;
function updateComposition() {
  const counts = {Tank:0,Healer:0,DPS:0};
  const duties = new Set();
  let warning = "";
  for (const pool of board.querySelectorAll("[data-pool]")) {
    const empty = [...pool.querySelectorAll(".seat")].filter(el=>!el.querySelector(".player"));
    if (!empty.length) {
      const seat = document.createElement("div");
      seat.className = "seat";
      seat.dataset.slot = pool.dataset.pool;
      pool.append(seat);
      empty.push(seat);
    }
    empty.slice(1).forEach(el=>el.remove());
    empty[0].innerHTML = '<button type="button" class="empty">' + (pool.dataset.pool==="bench"?"Move to bench":"Return to unassigned") + '</button>';
    const count = pool.querySelectorAll(".player").length;
    pool.querySelector("small").textContent = count + (count === 1 ? " player" : " players");
  }
  for (const player of board.querySelectorAll(".player")) {
    const position = player.parentElement.dataset.slot;
    const seated = Number(position)>0;
    const choice = player.querySelector('[name^="choice"]');
    const role = choice.selectedOptions[0]?.dataset.roleName;
    const label = player.querySelector("em");
    if (!label.dataset.original) {
      label.dataset.original = label.textContent;
      label.dataset.assignment = seated ? choice.value : position;
    }
    label.textContent = label.dataset.assignment === (seated ? choice.value : position)
      ? label.dataset.original : seated ? "Placed · Unsaved" : position === "bench" ? "Bench · Unsaved" : "Unassigned · Unsaved";
    const duty = player.querySelector('[name^="duty"]');
    duty.disabled = duty.hidden = !seated || role !== "Tank";
    if (seated) counts[role]++;
    if (!duty.disabled && duty.value) {
      if (duties.has(duty.value)) warning = "Duplicate tank duty";
      duties.add(duty.value);
    }
  }
  const limits = [board.dataset.tanks,board.dataset.heals,board.dataset.dps];
  const summary = Object.entries(counts).map(([role,n],i)=>{
    if (n>+limits[i]) warning = role + " limit exceeded";
    return role+" "+n+"/"+limits[i];
  });
  const tally = board.querySelector("#tally");
  tally.textContent = [...summary,warning].filter(Boolean).join(" · ");
  tally.classList.toggle("warning",!!warning);
  save.disabled = !dirty || !!warning;
}
function select(seat) {
  picked?.querySelector(".pick")?.setAttribute("aria-pressed","false");
  picked = seat;
  picked?.querySelector(".pick")?.setAttribute("aria-pressed","true");
  hint.textContent = picked ? "Select another slot to move or swap. Escape cancels." : initial;
}
function refresh() {
  for (const seat of board.querySelectorAll(".seat")) {
    const field = seat.querySelector("input");
    if (field) field.value = seat.dataset.slot;
    if (Number(seat.dataset.slot)>0 && seat.querySelector(".empty")) seat.querySelector(".empty").textContent="Open slot";
    const spec = seat.querySelector("[data-role]");
    if (spec) spec.hidden = spec.dataset.role !== seat.querySelector('select[name^="ms"]').value;
    else if (!seat.children.length) seat.innerHTML = '<button type="button" class="empty">Open slot</button>';
  }
  for (const group of board.querySelectorAll(".parties section")) {
    group.querySelector("small").textContent = group.querySelectorAll(".player").length + " / 5";
  }
  if (board.dataset.tanks) return updateComposition();
  const marks = [...board.querySelectorAll('select[name^="mark"]')].map(s => (s.dataset.mark = s.value));
  const present = marks.filter(m => m === "Present" || m === "Late").length;
  const pending = marks.filter(m=>m==="Unmarked").length;
  board.querySelector("#tally").textContent = pending === marks.length
    ? marks.length + " players · Attendance pending" : present + " attended · " + pending + " unmarked";
}
function swap(from,to) {
  select(null);
  if (!from || from === to || to.querySelector('[data-blocked="true"]')) return;
  const a = from.firstElementChild, b = to.firstElementChild;
  from.append(b);
  to.append(a);
  dirty = true;
  save.disabled = false;
  refresh();
  to.querySelector("button").focus({preventScroll:true});
}
board.addEventListener("click",e=>{
  const seat = e.target.closest(".seat");
  if (!seat || !e.target.closest("button")) return;
  if (picked) swap(picked,seat);
  else if (seat.querySelector(".player")) select(seat);
});
board.addEventListener("keydown",e=>{if(e.key==="Escape") select(null)});
board.addEventListener("change",()=>{dirty=true;save.disabled=false;refresh()});
board.addEventListener("dragstart",e=>{
  dragging = e.target.closest(".seat");
  if (!dragging) return;
  select(dragging);
  e.dataTransfer.setData("text/plain",dragging.dataset.slot);
  e.dataTransfer.effectAllowed="move";
});
board.addEventListener("dragover",e=>{
  const seat = e.target.closest(".seat");
  if (!dragging || !seat) return;
  e.preventDefault();
  seat.classList.add("target");
});
board.addEventListener("dragleave",e=>{
  const seat = e.target.closest(".seat");
  if (seat && !seat.contains(e.relatedTarget)) seat.classList.remove("target");
});
function end() {
  board.querySelectorAll(".target").forEach(s=>s.classList.remove("target"));
  dragging=null;
  select(null);
}
board.addEventListener("drop",e=>{
  const seat=e.target.closest(".seat");
  if (!dragging || !seat) return;
  e.preventDefault();
  swap(dragging,seat);
  end();
});
board.addEventListener("dragend",end);
board.addEventListener("submit",()=>{dirty=false;save.disabled=true});
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue=true}});
refresh();
