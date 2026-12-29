import {classes} from "./forever-specs.js";
import {specPicker} from "./spec-picker.js";
export const playerForm=`        <form method="post" action="/raids/manual"><input type="hidden" name="revision"><label>Run<select name="key"></select></label>
          <label>Full character name<input required name="name" maxlength="64"></label>
          <label>Class<select name="characterClass" required><option value="">Choose class</option>${classes.map(cls=>`<option>${cls}</option>`).join("")}</select></label>
          <label>Role<select name="role" required><option value="">Choose role</option><option>Tank</option><option>Healer</option><option>DPS</option></select></label>
          <label>Spec (optional)<select name="spec"><option value="">Unknown</option></select></label>
          <label id="otherTree" hidden>Other spec<input maxlength="48" disabled></label>
          <label><input type="checkbox" name="guest"> PUG</label><button>Add player</button>
        </form>`;
export function setupManual(manual){
    const {characterClass,spec,role}=manual.elements;
    const other=manual.querySelector("#otherTree");
    const custom=other.querySelector("input");
    function showCustom(){
      const enabled=spec.value==="__other";
      other.hidden=!enabled;
      custom.disabled=!enabled;
      spec.name=enabled?"specChoice":"spec";
      custom.name=enabled?"spec":"customTree";
      if(!enabled)custom.value="";
    }
    characterClass.onchange=()=>{
      specPicker(spec,role,characterClass.value,"","",{empty:"Unknown"});
      spec.add(new Option("Other…","__other"));
      showCustom();
    };
    spec.addEventListener("change",showCustom);
  }
