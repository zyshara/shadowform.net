import {it,expect} from "vitest";
import {existsSync} from "node:fs";
import {classes,variantsFor,specsFor,resolveSpec,validPair,compositionGroup} from "./forever-specs.js";
import {specIcon} from "./raid-roster.js";

const cls="Druid", tree="Feral Combat";
it("keeps class tree lists unique while resolving every configured variant",()=>{
  expect(classes).toHaveLength(9);
  const variants = classes.flatMap(variantsFor);
  expect(new Set(variants.map(v=>v.icon)).size).toBe(variants.length);
  for(const characterClass of classes){
    const trees=specsFor({characterClass});
    expect(trees).toHaveLength(3);
    for(const v of variantsFor(characterClass)){
      expect(trees).toContain(v.spec);
      expect(resolveSpec(characterClass,v.spec,v.role)).toBe(v);
      if(v.spec!==tree)expect(resolveSpec(characterClass,v.spec)).toBe(v);
      expect(v.icon).toMatch(/^[A-Za-z]+$/);
      expect(existsSync(new URL("./role-icons/"+v.icon+".jpg",import.meta.url))).toBe(true);
      expect(specIcon(characterClass,v.spec,v.role)).toContain("/role-icons/"+v.icon+".jpg");
    }
  }
});
it("leaves unresolved trees and unknown guests unclassified",()=>{
  expect(resolveSpec(cls,tree)).toBeNull();
  expect(resolveSpec(cls,tree,"Healer")).toBeNull();
  expect(resolveSpec("Warrior",tree,"Tank")).toBeNull();
  expect(resolveSpec("Unknown","Unspecified")).toBeNull();
  expect(specIcon(cls,tree)).toBe("");
  expect(compositionGroup(cls,tree,"")).toBe("");
});
it("distinguishes Bear and Cat without changing the stored spec",()=>{
  expect(resolveSpec(cls,tree,"Tank")).toMatchObject({spec:tree,label:"Feral Combat (Bear)",icon:"Bear",group:"Tank"});
  expect(resolveSpec(cls,tree,"DPS")).toMatchObject({spec:tree,label:"Feral Combat (Cat)",icon:"Feral",group:"Melee"});
  for(const duty of ["Main Tank","Off Tank"]){
    expect(compositionGroup(cls,tree,duty)).toBe("Tank");
    expect(specIcon(cls,tree,duty)).toContain("Bear.jpg");
  }
  expect(compositionGroup("Warrior","Fury","Tank")).toBe("Tank");
  expect(compositionGroup("Unknown","","Off Tank")).toBe("Tank");
});
it("permits both variants but rejects duplicates or an orphan Off Spec",()=>{
  expect(validPair(cls,tree,"Tank",tree,"DPS")).toBe(true);
  expect(validPair(cls,tree,"DPS",tree,"Tank")).toBe(true);
  expect(validPair(cls,tree,"Tank",tree,"Tank")).toBe(false);
  expect(validPair(cls,tree,"")).toBe(false);
  expect(validPair(cls,"","",tree,"DPS")).toBe(false);
  expect(validPair(cls,"Restoration")).toBe(true);
  expect(validPair(cls,"","")).toBe(true);
});
