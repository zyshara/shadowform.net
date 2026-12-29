import {variantsFor,resolveSpec,compatibleRole} from "./forever-specs.js";

// Display variants separately while posting the original tree name and a canonical role.
export function specPicker(field,role,cls,tree,assigned,{empty="Choose spec",legacy=false}={}){
  const variants=variantsFor(cls);
  const selected=resolveSpec(cls,tree,assigned);
  const items=variants.map(v=>{
    const option=new Option(v.label,v.spec);
    option.dataset.role=v.role;
    option.selected=v===selected;
    return option;
  });
  field.replaceChildren(new Option(empty,""),...items);
  if(tree && !selected){
    if(legacy || resolveSpec(cls,tree)){
      field.add(new Option(tree,tree,false,true));
    }else{
      const pending=new Option(tree+" — choose role","",false,true);
      pending.disabled=true;
      pending.dataset.pending="true";
      field.add(pending);
    }
  }else if(selected)field.selectedIndex=variants.indexOf(selected)+1;
  role.value=assigned || selected?.role || "";
  function sync(){
    const spec=field.selectedOptions[0]?.dataset.pending?tree:field.value;
    for(const option of role.options){
      option.disabled=!!option.value && !compatibleRole(cls,spec,option.value) &&
        !(legacy && tree===spec && assigned===option.value);
    }
    const match=resolveSpec(cls,spec,role.value);
    if(match)field.selectedIndex=variants.indexOf(match)+1;
    field.setCustomValidity(field.selectedOptions[0]?.dataset.pending?"Choose a variant or clear the selection.":"");
  }
  field.onchange=()=>{
    const next=field.selectedOptions[0]?.dataset.role;
    if(next && !(next==="Tank" && ["Main Tank","Off Tank"].includes(role.value)))role.value=next;
    if(!next && !legacy)role.value="";
    sync();
  };
  role.onchange=sync;
  sync();
}
