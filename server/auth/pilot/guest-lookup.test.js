// @vitest-environment node
import { it, expect, vi } from "vitest";
import { guestLookup } from "./guest-lookup.js";
const guest = {
  id: 123,
  name: "Example",
  character_class: { name: "Warrior" },
  ruleset: { id: 1 },
  faction: { type: "ALLIANCE" },
  level: 60,
  privateTag: "secret",
};
function setup(fields = {}, status = 200) {
  const request = vi.fn(async (url) =>
    url.endsWith("/token")
      ? Response.json({ access_token: "abc", expires_in: 200 })
      : Response.json({ ...guest, ...fields }, { status }),
  );
  return { lookup: guestLookup("client", "secret", request), request };
}
it("restricts cached results to public character fields on Forever US", async () => {
  const { lookup, request } = setup();
  const value = await lookup("Example");
  expect(value).toEqual({ id: "123", name: "Example", characterClass: "Warrior", level: 60, guild: "" });
  expect(await lookup("example")).toEqual(value);
  expect(request).toHaveBeenCalledTimes(2);
  expect(request.mock.calls[1][0]).toContain("/profile/wow/character/example?namespace=profile-forever-us");
});
for (const fields of [
  { id: 0 },
  { id: null },
  { character_class: null },
  { name: "Another" },
  { surname: "Other" },
])
  it("rejects " + JSON.stringify(fields), async () =>
    expect(await setup(fields).lookup("Example")).toBeNull(),
  );
for (const fields of [{ ruleset: { id: 2 } }, { level: 59 }, { faction: { type: "HORDE" } }])
  it("ineligible " + JSON.stringify(fields), async () =>
    expect(await setup(fields).lookup("Example")).toEqual({ ineligible: true }),
  );
it("handles missing profiles", async () => expect(await setup({}, 404).lookup("Example")).toBeNull());
it("distinguishes outages", async () =>
  await expect(setup({}, 503).lookup("Example")).rejects.toThrow("Battle.net unavailable"));
