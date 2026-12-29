import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { needsConfirmation } from "./calendar.js";
import { spots, rosterPanel, auditPanel } from "./raid-roster.js";
import { classes, variantsFor } from "./forever-specs.js";
import { raidTitle } from "./raid-title.js";

const now = Date.UTC(2027, 0, 1);
beforeEach(() => vi.useFakeTimers({ now }));
afterEach(() => vi.useRealTimers());
const player = {
  name: "Tester",
  id: "1",
  characterClass: "Warrior",
  status: "Available",
  assignment: "primary",
  slot: 1,
  mine: true,
  ticket: "ticket",
  role: "Tank",
  spec: "Protection",
  assigned: { role: "Tank", spec: "Protection" },
};
const raid = {
  key: "run",
  revision: "v2",
  template: { size: 10, tanks: 2, healers: 2 },
  confirmBy: new Date(now + 60000).toISOString(),
};
const photo = () => "",
  color = () => "#fff",
  name = (s) => s.name;
const board = (s = {}, e = {}) =>
  rosterPanel({ ...raid, signups: [{ ...player, ...s }], ...e }, photo, color, name);
const spot = (s = {}, e = {}) => spots({ ...raid, signups: [{ ...player, ...s }], ...e }, photo, name);

it.each([
  ["primary", {}, {}, true],
  ["alternate", { assignment: "flex" }, {}, true],
  ["bench", { assignment: "bench", assigned: null }, {}, false],
  ["unplaced", { assignment: null, assigned: null }, {}, false],
  ["already confirmed", { confirmed: true }, {}, false],
  ["someone else", { mine: false }, {}, false],
  ["missing ticket", { ticket: null }, {}, false],
  ["cancelled", {}, { cancelled: true }, false],
  ["archived", {}, { past: true }, false],
  ["deadline exact", {}, { confirmBy: new Date(now).toISOString() }, false],
  ["one ms left", {}, { confirmBy: new Date(now + 1).toISOString() }, true],
  ["deadline passed", {}, { confirmBy: new Date(now - 1).toISOString() }, false],
])("player confirmation eligibility for %s", (_, s, e, allowed) => {
  expect(Boolean(needsConfirmation({ ...raid, ...e }, { ...player, ...s }))).toBe(allowed);
  expect(spot(s, e).includes('action="/raids/confirm"')).toBe(allowed);
});

it.each([
  ["manager", {}, {}, true],
  ["member", {}, { manager: false }, false],
  ["own seat", { mine: true }, {}, false],
  ["already confirmed", { confirmed: true }, {}, false],
  ["expired", {}, { confirmBy: new Date(now).toISOString() }, false],
  ["missing revision", {}, { revision: null }, false],
  ["historical", {}, { past: true }, false],
  ["unplaced", { assigned: null, assignment: null }, {}, false],
  ["bench", { assigned: null, assignment: "bench" }, {}, false],
])("confirm on behalf control for %s", (_, s, e, allowed) => {
  expect(board({ mine: false, ...s }, { manager: true, ...e }).includes("/raids/confirm-player")).toBe(
    allowed,
  );
});
it("does not show another player's spot", () => expect(spot({ mine: false })).toBe(""));
it("keeps the audit panel private and collapsed", () => {
  const event = {
    audit: [
      {
        who: "Officer",
        action: "Edit",
        changes: [{ label: "Duty", from: "Main Tank", to: "Off Tank" }],
        at: "2027-01-01",
      },
    ],
  };
  expect(auditPanel(event)).toBe("");
  expect(auditPanel({ ...event, manager: true })).toContain("<details>");
});
it.each(["Present", "Late", "Absent", "Excused", "Unmarked"])(
  "uses %s after the start instead of confirmation",
  (attended) => {
    const s = { confirmed: true, attended, flexSpec: "Fury", flexRole: "DPS" };
    expect(board(s)).toContain('data-status="Confirmed"');
    const history = board(s, { past: true });
    expect(history).toContain('data-status="' + attended + '"');
    expect(history).not.toMatch(/Off Spec|confirm-player|Confirmed/);
    expect(spot(s, { past: true })).toContain(attended);
  },
);
it.each([10, 20, 40])("renders %i seats with group boundaries", (size) => {
  const html = board({ slot: size }, { template: { ...raid.template, size } });
  expect(html.match(/class="raidSeat(?: openSlot)?"/g)).toHaveLength(size);
  expect(html.match(/class="party"/g)).toHaveLength(size / 5);
  expect(html.lastIndexOf("Tester")).toBeGreaterThan(html.indexOf("Group " + size / 5));
});
it.each(["Main Tank", "Off Tank"])("renders legacy %s only once", (duty) => {
  const html = spot({ msRole: duty, historySpec: duty.replace(" ", "-") }, { past: true });
  expect(html.match(/(?:off|main)[ -]tank/gi)).toHaveLength(1);
});
it.each(["", "Unspecified"])("retains an unknown guest spec %s", (historySpec) => {
  const html = board({ guest: true, historySpec }, { past: true });
  expect(html).toContain("Unknown spec");
  expect(html).toContain("Guest");
  expect(html).not.toContain("Protection");
});
it("records a different historical assignment without exposing an old signup spec", () => {
  const html = board({ msRole: "DPS", historySpec: "Fury", duty: "Main Tank" }, { past: true });
  expect(html).toContain("Fury.jpg");
  expect(html).not.toMatch(/Protection|Main Tank/);
});
for (const characterClass of classes)
  for (const v of variantsFor(characterClass)) {
    it("shows the assigned " + characterClass + " " + v.label + " before and after start", () => {
      const s = { characterClass, assigned: { spec: v.spec, role: v.role }, assignment: "flex" };
      for (const past of [false, true]) {
        const html = spot(s, { past });
        expect(html).toContain(v.label);
        expect(html).toContain("/role-icons/" + v.group + ".svg");
        expect(html).toContain(v.icon ? "/role-icons/" + v.icon + ".jpg" : "<svg");
      }
    });
  }
it.each(["🌺", "🌙", "⚡", "🌊"])("formats one %s prefix regardless of existing prefixes", (icon) => {
  for (const title of ["Test", icon + " Test", icon + " " + icon + " Test"])
    expect(raidTitle({ title, icon })).toBe(icon + " Test");
});

it("shows externally confirmed manual seats without implying historical attendance", () => {
  const row = { manual: true, mine: false, ticket: null, confirmed: true };
  expect(board(row)).toContain(">Confirmed<");
  expect(board({ ...row, confirmed: false })).toContain(">Placed<");
  expect(board(row, { past: true })).toContain(">Unmarked<");
});
