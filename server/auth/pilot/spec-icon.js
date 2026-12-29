import { resolveSpec } from "./forever-specs.js";
export function specIcon(cls, spec, role) {
  const image = resolveSpec(cls, spec, role)?.icon;
  return image ? '<img alt="" src="/role-icons/' + image + '.jpg">' : "";
}
