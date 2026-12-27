// @vitest-environment node
import { afterEach, beforeEach, expect, it } from "vitest";
import { createAccountPrototype } from "./accounts.js";

const discord = subject => ({ provider: "discord", subject });
const battle = subject => ({ provider: "battlenet", subject });
let store, owner, officer, member;
beforeEach(() => {
  owner = undefined;
  store = createAccountPrototype({ getOwnerId: () => owner });
  officer = store.signIn(discord("123456789012345678"));
  member = store.signIn(battle("100"));
});
afterEach(() => store.close());

it("does not bootstrap the first user or accept a supplied privilege", () => {
  const id = store.signIn({ ...discord("42"), isAdmin: true });
  for (const actor of [officer, id, undefined]) {
    expect(() => store.createGuild(actor, "One", officer)).toThrow("Owner required");
  }
});

it("maps both linked identities to one account without matching on email", () => {
  const email = "shared@example.invalid";
  const a = store.signIn({ ...discord("100"), email });
  expect(store.signIn({ ...battle("100"), email })).not.toBe(a);
  store.link(a, battle("200"));
  expect(store.signIn(battle("200"))).toBe(a);
  expect(store.signIn(discord("100"))).toBe(a);
});

it("rejects provider collisions and keeps the original login intact", () => {
  expect(() => store.link(officer, battle("100"))).toThrow("Identity conflict");
  expect(() => store.link(officer, discord("other"))).toThrow("Identity conflict");
  expect(store.signIn(battle("100"))).toBe(member);
});

it("rolls back removal of the last login", () => {
  store.link(member, discord("55"));
  store.unlink(member, "battlenet");
  expect(() => store.unlink(member, "discord")).toThrow("Keep one login");
  expect(store.signIn(discord("55"))).toBe(member);
});

it("requires a supported provider and string subject", () => {
  for (const identity of [discord(123), battle(" "), { provider: "other", subject: "1" }]) {
    expect(() => store.signIn(identity)).toThrow("Invalid identity");
  }
});

it("isolates officers across guilds and limits promotions to the owner", () => {
  owner = store.signIn(discord("owner"));
  const a = store.createGuild(owner, "Alpha", officer);
  const b = store.createGuild(owner, "Beta", member);
  expect(store.role(owner, b)).toBe("owner");
  expect(store.role(officer, b)).toBeNull();
  store.admitMember(member, b, officer);
  expect(store.role(officer, a)).toBe("admin");
  expect(store.role(officer, b)).toBe("member");
  expect(() => store.admitMember(officer, b, owner)).toThrow("Guild admin required");
  expect(() => store.setOfficer(member, b, officer, true)).toThrow("Owner required");
  store.setOfficer(owner, b, officer, true);
  expect(store.role(officer, b)).toBe("admin");
  store.setOfficer(owner, b, officer, false);
  expect(store.role(officer, b)).toBe("member");
  expect(store.role(officer, a)).toBe("admin");
});

it("requires a replacement before demoting the last officer", () => {
  owner = store.signIn(discord("owner"));
  const guild = store.createGuild(owner, "Alpha", officer);
  expect(() => store.setOfficer(owner, guild, officer, false)).toThrow("Keep an active officer");
  expect(store.role(officer, guild)).toBe("admin");
});
