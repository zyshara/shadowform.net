const scenes = {
  Priest: {
    image:"chapel", neutral:"#ffffff",
    colors:{"Shadow Magic":"#8852be", Holy:"#ffea9a", Discipline:"#ccaeaa"}
  },
  Druid: {
    image:"world-tree", neutral:"#ff7d0a",
    colors:{"Feral Combat (Cat)":"#d5693b","Feral Combat (Bear)":"#d5693b",Restoration:"#4ca98e",Balance:"#4399bb"}
  }
};
export const sceneSpecs = Object.fromEntries(Object.entries(scenes).map(([cls,scene])=>[cls,Object.keys(scene.colors)]));

function roots(label,x) {
  const animal=label==="Feral Combat (Cat)"?"cat":label==="Feral Combat (Bear)"?"bear":"";
  if(!animal)return "";
  const grass=Array.from({length:47},(_,i)=>
    `M${i*17%100} 20q0 -3 ${i%7-3} -${2+i*23%11*.55}l4 ${2+i*23%11*.55}Z`).join("");
  return `<span style="position:absolute;left:${x}%;bottom:var(--feral-ground,10%);transform:translateX(-50%);width:min(var(--feral-width,19cqw),86cqh,210px);mix-blend-mode:multiply">
    <img alt="" src="/landscapes/${animal}.webp" style="display:block;width:100%;height:auto;max-width:none;border:0;border-radius:0;transform:scaleX(${x<55?-1:1});mask-image:linear-gradient(black 78%,transparent 99%)">
    <svg viewBox="0 0 100 20" preserveAspectRatio="none" style="position:absolute;width:128%;left:-14%;bottom:0;height:34%;mask-image:linear-gradient(transparent,black 45%,transparent)"><path fill="#14101d" opacity=".86" d="${grass}"/></svg>
    <span style="position:absolute;inset:83% -12% -3%;background:radial-gradient(ellipse,#191126ba,transparent 70%)"></span>
  </span>`;
}

// Inputs are display labels from the spec registry. Never guess a legacy Feral form.
export function specLandscape(cls,main,off,blend="Current"){
  if(!Object.hasOwn(scenes,cls))return "";
  const {colors,image,neutral}=scenes[cls];
  const tint=label=>Object.hasOwn(colors,label)?colors[label]:
    cls==="Druid" && label==="Feral Combat"?colors["Feral Combat (Cat)"]:null;
  const first=tint(main),second=first && off!==main && tint(off);
  const width=blend==="Soft"?24:blend==="Wide"?32:18;
  const light=second?`linear-gradient(100deg,${first} ${62-width}%,${second} ${62+width}%)`:first||neutral;
  const forms=cls==="Druid" && first?roots(main,second?52:61)+(second?roots(off,82):""):"";
  return `<span aria-hidden="true" style="position:absolute;inset:0;overflow:hidden;isolation:isolate;container-type:size;background:url(/landscapes/${image}.webp) 71% center/cover no-repeat;opacity:.94">
    <span style="position:absolute;inset:0;background:${light};mix-blend-mode:${first?'overlay':'screen;opacity:.11'}"></span>
    <span style="position:absolute;inset:0;background:${light};mix-blend-mode:multiply;opacity:.68"></span>
    ${forms}
  </span>`;
}
