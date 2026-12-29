const menu=document.querySelector(".commands");
if(menu){
 document.addEventListener("click",e=>{if(!menu.contains(e.target))menu.open=false});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu.open){menu.open=false;menu.querySelector("summary").focus()}});
}
const scrolls=[...document.querySelectorAll(".scrollBox")].map(box=>{
 const cue=document.createElement("button");
 cue.className="moreCue";cue.textContent="Scroll for more ↓";
 cue.onclick=()=>box.scrollBy({top:box.clientHeight*.75,behavior:"smooth"});
 box.after(cue);
 const update=()=>{cue.hidden=getComputedStyle(box).overflowY!=='auto'||box.scrollHeight-box.clientHeight-box.scrollTop<3};
 box.onscroll=update;
 update();
 new ResizeObserver(update).observe(box);
 return update;
});
const filters=document.querySelectorAll("[data-show]");
for(const b of filters)b.onclick=()=>{
 for(const other of filters)other.setAttribute("aria-pressed",String(other===b));
 for(const row of document.querySelectorAll("[data-list]"))row.hidden=b.dataset.show!=="all"&&row.dataset.list!==b.dataset.show;
 document.querySelector("#noRuns").hidden=!!document.querySelector("[data-list]:not([hidden])");
 document.querySelector(".upNext .scrollBox").scrollTop=0;
 scrolls.forEach(fn=>fn());
};
for(const sample of document.querySelectorAll(".specimen code")){
 const style=getComputedStyle(sample.previousElementSibling);
 sample.textContent=[style.fontFamily,style.fontSize,style.color].join(" · ");
}
for(const chip of document.querySelectorAll(".swatch"))chip.querySelector("code").textContent=getComputedStyle(chip).borderLeftColor;
const clock=document.querySelector("#demoClock"),spec=document.querySelector("#demoSpec"),role=document.querySelector("#demoRole");
if(clock){
 clock.onchange=()=>document.documentElement.dataset.clock=clock.value;
 clock.onchange();
 spec.onchange=role.onchange=()=>document.querySelectorAll("[data-sample]").forEach((row,i)=>{
 row.hidden=i!==spec.selectedIndex;row.querySelector("span").hidden=!role.checked;
 });
 spec.onchange();
}
