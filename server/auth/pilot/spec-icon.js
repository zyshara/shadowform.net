import { resolveSpec } from "./forever-specs.js";
const glyphs = {
  Fire: ["#a62c18", "M16 2Q30 14 26 24Q18 34 7 26Q1 20 12 9L12 17Z"],
  "Elemental Combat": ["#216aad", "M17 2H27L18 13H25L7 31 13 19H5Z"],
  Enhancement: ["#355990", "M5 7L18 2 24 12 11 18Z M15 17L20 15 27 29 22 31Z"],
  Retribution: ["#9a486a", "M14 2H18V11H28V16H18V30H14V16H4V11H14Z"],
  "Beast Mastery": ["#527634", "M6 9h5v6H6z M14 4h5v8h-5z M22 9h5v6h-5z M5 26Q16 4 27 26Z"],
  Demonology: ["#633982", "M2 3L14 12H18L30 3 26 23 16 30 6 23Z"],
  Assassination: ["#955e29", "M28 3L23 16 13 23 8 18Z M4 17L16 29 18 27 6 15Z"],
  Subtlety: ["#57457a", "M20 2Q5 19 30 22A15 15 0 1 1 20 2"],
};
export function specIcon(cls, spec, role) {
  const image = resolveSpec(cls, spec, role)?.icon;
  if (image) return `<img alt="" src="/role-icons/${image}.jpg">`;
  if (!Object.hasOwn(glyphs, spec)) return "";
  const [bg, path] = glyphs[spec];
  return `<svg width="16" height="16" aria-hidden="true" viewBox="0 0 32 32"><rect rx="5" fill="${bg}" width="32" height="32"/><path fill="#ffeab3" d="${path}"/></svg>`;
}
