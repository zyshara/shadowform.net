const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const cms = require("node:path").resolve(process.env.PLANNER_CMS || "../shadowform-strapi-accounts");
const { manage } = require(cms + "/src/raid-management");
const { archiveRows } = require(cms + "/src/raid-history");
(async () => {
  const b = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge" });
  try {
    for (const [width, size, historical] of [
      [1280, 10, false],
      [375, 20, false],
      [1440, 40, true],
      [320, 10, true],
    ]) {
      const p = await b.newPage({ viewport: { width, height: 1100 } }),
        errs = [];
      p.setDefaultTimeout(3500);
      p.on("pageerror", (e) => {
        errs.push(e);
        console.error(e);
      });
      const people = [
        ["Known Pumper", "Warrior", "Protection", "Tank"],
        ["Cat", "Druid", "Feral Combat", "DPS"],
        ["Bear", "Druid", "Feral Combat", "Tank"],
        ["Guest", "Priest", "Holy", "Healer"],
        ["Nightfall", "Warlock", "Demonology", "DPS"],
      ];
      const rows = people.map(([name, characterClass, spec, role], i) => ({
        id: String(i + 1),
        actor: "test" + i,
        name,
        characterClass,
        spec,
        role,
        status: "Available",
        slot: i === 4 ? 0 : i + 1,
        assignment: i === 4 ? null : "primary",
        duty: i === 0 ? "Off Tank" : "",
        attended: "Present",
        confirmed: true,
      }));
      Object.assign(rows[0], { flexSpec: "Fury", flexRole: "DPS" });
      const event = {
        id: 1,
        raidKey: "sample",
        guild: { id: 2, roster: [] },
        signups: rows,
        startsAt: "2099-01-02T00:00Z",
        settings: { template: { 10: "barrow", 20: "hyjal", 40: "onyxia" }[size] },
      };
      const run = {
        template: { size, tanks: 2, healers: 4, name: "Raid" },
        key: "sample",
        title: "Demo",
        revision: "one",
        startsAt: event.startsAt,
        confirmBy: event.startsAt,
        rows,
      };
      const data = {
        historical,
        key: "sample",
        guildName: "Test",
        guildSlug: "test",
        runs: [run],
        members: [],
      };
      const posts = [];
      await p.route("**/*", async (route) => {
        const u = new URL(route.request().url()),
          path = u.pathname;
        if (route.request().method() === "POST") {
          const input = Object.fromEntries(new URLSearchParams(route.request().postData()));
          const action = path.split("/").at(-1);
          if (action === "history") {
            const saved = archiveRows(event, input.rows, () => new Set());
            assert.ok(saved);
            posts.push(saved);
            return route.fulfill({ json: { saved: true } });
          }
          const result = await manage({
            input,
            event,
            action,
            signups: structuredClone(event.signups),
            characters: { findMany: async () => [] },
            raids: {
              findMany: async () => [],
              update: async ({ data }) => {
                run.draft = data.settings.draft;
                posts.push(run.draft);
                return { updatedAt: new Date() };
              },
            },
            save: async ({ data }) => posts.push(data.signups),
          });
          assert.ok(result.saved, JSON.stringify(result));
          return route.fulfill({ json: result });
        }
        if (path === "/")
          return route.fulfill({
            contentType: "text/html",
            body:
              '<!doctype html><meta name="viewport" content="width=device-width"><link rel=stylesheet href="/composition.css"><main class=wrap id=planner></main><dialog id=modal></dialog><script type=application/json id=data>' +
              JSON.stringify(data) +
              '</script><script type=module src="/' +
              (historical ? "history" : "composition") +
              '.js"></script>',
          });
        if (path === "/raids/sample") return route.fulfill({ body: "Saved" });
        const file = "server/auth/pilot" + path;
        return fs.existsSync(file) ? route.fulfill({ path: file }) : route.abort();
      });
      await p.goto("http://localhost/");
      const click = (key) => p.click('[data-do="' + key + '"]');
      await p.waitForSelector(".tile");
      await click("edit:0");
      assert.ok(await p.evaluate(() => modal.scrollWidth <= modal.clientWidth + 1));
      if (historical) {
        await p.click('[data-slot="3"]');
        await p.selectOption("[name=mark]", "Late");
        await p.click("form .gold");
      } else {
        await p.click('[data-pick="0"]');
        await p.click("form .gold");
        assert.equal(posts.length, 0);
        await p.check("[name=override]");
        await p.click("form .gold");
        await p.waitForSelector("#planner:not([inert])");
        assert.equal(posts[0][0].override.spec, "Arms");
        await p.reload();
        await p.waitForSelector(".tile");
        assert.match(await p.innerText('[data-index="edit:0"]'), /Arms/);
        await click("live");
        assert.match(await p.innerText('[data-index="edit:0"]'), /Protection/);
        await click("live");
        if (width === 1280) {
          await p.dragAndDrop('[data-index="add:4"]', '[data-drop="6"]');
          await p.waitForSelector("#planner:not([inert])");
          assert.equal(posts.at(-1).at(-1).slot, 6);
          await click("lookup");
          await click("manual");
          await p.fill("[name=player]", "New Guest");
          await p.selectOption("[name=cls]", "Mage");
          await p.click('[data-pick="1"]');
          await p.click("form .gold");
          await p.waitForSelector("#planner:not([inert])");
          assert.ok(posts.at(-1).at(-1).manual);
          await p.locator('[data-index^="edit:"]').filter({hasText:"New Guest"}).dragTo(p.locator("[data-return]"));
          await p.waitForSelector("#planner:not([inert])");
          assert.ok(!posts.at(-1).some(row => row.manual));
          await p.locator('[data-index^="add:"]').filter({hasText:"New Guest"}).dragTo(p.locator('[data-drop="7"]'));
          await p.waitForSelector("#planner:not([inert])");
          assert.equal(posts.at(-1).find(row => row.manual).slot, 7);
          assert.equal(await p.locator("dialog[open]").count(), 0);
        }
      }
      await click("review");
      await click("apply");
      await p.waitForURL("**/raids/sample?saved#board");
      const final = posts.at(-1);
      if (historical) {
        assert.equal(final[0].attended, "Late");
        assert.equal(final[0].slot, 3);
        assert.equal(final[2].slot, 1);
      } else {
        assert.equal(final[0].override.spec, "Arms");
        assert.equal(final[0].confirmed, false);
        assert.equal(final[0].spec, "Protection");
      }
      assert.deepEqual(errs, []);
      console.log("passed", width, size, historical);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
