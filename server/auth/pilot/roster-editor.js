import { raidTitle } from "./raid-title.js";
import { classes, variantsFor, resolveSpec, compositionGroup, compatibleRole } from "./forever-specs.js";
import { specIcon } from "./spec-icon.js";

const {
  runs,
  key,
  members: guildMembers = [],
  timeDisplay,
  historical = false,
  guildName,
  guildSlug,
} = JSON.parse(document.querySelector("#data").textContent);
const root = document.querySelector("#planner"),
  modal = document.querySelector("dialog"),
  size = runs[0].template.size;
document.body.classList.add("archive");
const past = () => historical;
const baseJob = (r) => (r?.endsWith("Tank") ? "Tank" : ["Melee", "Ranged"].includes(r) ? "DPS" : r);
const matchesPick = (spec, role, [t, r]) => t === spec && baseJob(role) === baseJob(r);
const active = (s) => ["Available", "Invited", "Late"].includes(s.status);
const seated = (s) => ["primary", "flex"].includes(s.assignment);
let mode = Math.max(
    0,
    runs.findIndex((r) => r.key === key),
  ),
  selected = null,
  query = "",
  drag,
  all = false,
  busy = false,
  live = false,
  notice = "",
  members,
  rows;
const stack = runs.map(() => []);
function signup(s, index) {
  const choices = [[s.spec, baseJob(s.role)]];
  if (s.flexSpec) choices.push([s.flexSpec, baseJob(s.flexRole)]);
  return {
    source: "existing",
    index,
    id: s.id,
    name: s.name,
    characterClass: s.characterClass,
    role: baseJob(s.role) || "DPS",
    spec: s.spec || "",
    mark: s.attended || "Unmarked",
    guest: s.guest,
    manual: s.manual,
    linked: !s.manual || s.verifiedProfile,
    link: s.link,
    status: s.status,
    confirmed: s.confirmed,
    choices: s.spec && s.spec !== "Unspecified" ? choices : [],
    slot: 0,
  };
}
function initial(r, draft) {
  const entries = draft && r.draft && !past() ? r.draft : null;
  const list = [];
  r.rows.forEach((s, i) => {
    const d = entries ? entries.find((t) => t.id === s.id && !t.invited) : s;
    if (!past() && (!active(s) || !d?.assignment)) return;
    const a = signup(s, i),
      pick = d?.override || (d?.assignment === "flex" ? { role: s.flexRole, spec: s.flexSpec } : s);
    Object.assign(a, {
      slot: d?.slot || 0,
      role: (past() && s.msRole) || d?.duty || baseJob(pick.role) || a.role,
      spec: (past() ? s.historySpec : undefined) ?? pick.spec ?? "",
    });
    if (!a.slot && d?.slot == null && (seated(d) || s.group)) {
      const first = ((s.group || 1) - 1) * 5 + 1;
      a.slot =
        Array.from({ length: s.group ? 5 : size }, (_, j) => first + j).find(
          (n) => !list.some((t) => t.slot === n) && !(entries || r.rows).some((t) => t.slot === n),
        ) || 0;
    }
    list.push(a);
  });
  for (const d of entries || [])
    if (d.invited && !list.some((t) => t.id === d.id)) {
      list.push({
        ...d,
        source: d.manual ? "manual" : "guild",
        guest: !!d.manual,
        linked: !!d.lookup,
        role: d.duty || d.role,
        slot: d.slot || 0,
      });
    }
  return list;
}
const saved = runs.map((r) => initial(r, false)),
  boards = runs.map((r) => initial(r, true));
const pools = runs.map((r) => {
  const candidates = past() ? [] : r.rows.map(signup).filter(active);
  for (const m of guildMembers) {
    if (r.rows.some((s) => s.id === m.id || s.name.toLowerCase() === m.name.toLowerCase())) continue;
    candidates.push({
      source: "guild",
      id: m.id,
      name: m.name,
      characterClass: m.characterClass,
      role: m.mainRole || "DPS",
      spec: m.mainSpec || "",
      slot: 0,
      mark: "Unmarked",
    });
  }
  return candidates;
});
const canonical = (s) => [s.id, s.name, s.slot, s.role, s.spec, past() ? s.mark : null];
const changed = (a, b) => JSON.stringify(a.map(canonical)) !== JSON.stringify(b.map(canonical));
const beforeRow = (s) => saved[mode].find((t) => t.id === s.id);
const needsFresh = (s) => {
  if (past() || !s.slot || (s.manual && !s.linked)) return false;
  const before = beforeRow(s);
  return !before?.slot || before.spec !== s.spec || baseJob(before.role) !== baseJob(s.role);
};
const problems = {
  stale: "Another planner changed this raid. Reload before editing.",
  lookup: "Could not verify a guest. Check their full character name.",
  membership: "Check the current guild roster.",
  invites: "Add this character to the invitation list first.",
  expired: "The confirmation deadline has passed. Edit it before requesting new confirmations.",
  unlinked: "An invited guild character needs a verified account before publication.",
  assigned: "This character already has a seat this raid week. Publish the release first.",
  overlap: "A player has an overlapping run. Check the schedule before publishing.",
  duty: "Assign only one Main Tank and one Off Tank.",
};
async function post(action, fields = {}) {
  const run = runs[mode];
  const response = await fetch("/raids/" + action, {
    method: "POST",
    body: new URLSearchParams({ planner: "1", key: run.key, revision: run.revision, ...fields }),
  });
  const result = await response.json();
  if (!response.ok || (action !== "lookup-player" && !result.saved))
    throw Error(problems[result.reason] || "Unable to save. Check your roster and refresh before retrying.");
  return result;
}
function serialize() {
  const event = runs[mode],
    additions = rows.filter((s) => s.source !== "existing");
  const values = {
    additions: JSON.stringify(
      additions.map((s) => ({
        id: s.id,
        name: s.name,
        characterClass: s.characterClass,
        manual: s.source === "manual",
        lookup: s.lookup,
        role: baseJob(s.role),
        spec: s.spec || "Unspecified",
      })),
    ),
  };
  [...event.rows, ...additions].forEach((entry, i) => {
    const s = rows.find((t) => t.id === entry.id);
    values["slot" + i] = s ? s.slot || "bench" : 0;
    if (!s?.slot) return;
    if (s.role.endsWith(" Tank")) values["duty" + i] = s.role;
    const index = s.choices?.findIndex((p) => matchesPick(s.spec, s.role, p));
    values["choice" + i] = index === 1 ? "flex" : "primary";
    if (index === -1 && s.source === "existing" && s.spec && s.spec !== "Unspecified") {
      values["override" + i] = JSON.stringify({ accepted: true, spec: s.spec, role: baseJob(s.role) });
    }
  });
  return values;
}
function alertBox(message) {
  modal.innerHTML =
    "<h2>Check the roster</h2><p>" +
    esc(message) +
    '</p><div class="actions">' +
    btn("Close", "close") +
    btn("Reload", "reload") +
    "</div>";
  if (!modal.open) modal.showModal();
}
async function persist(previous, undo = false) {
  const run = runs[mode];
  if (!past()) {
    busy = true;
    notice = "Saving draft…";
    render();
    try {
      const result = await post("draft", serialize());
      run.revision = result.revision;
      notice = "Draft saved";
    } catch (error) {
      boards[mode] = previous;
      notice = "Draft not saved";
      alertBox(error.message);
      return;
    } finally {
      busy = false;
      render();
    }
  }
  if (undo) stack[mode].pop();
  else stack[mode].push(previous);
  render();
}
function change(fn) {
  if (busy || live) return;
  const previous = structuredClone(rows);
  fn();
  selected = null;
  const duplicate = ["Main Tank", "Off Tank"].find(
    (r) => rows.filter((t) => t.slot && t.role === r).length > 1,
  );
  if (duplicate && !past()) {
    boards[mode] = previous;
    render();
    alertBox("Another player is already " + duplicate + ". Clear their duty first.");
    return;
  }
  if (!past())
    for (const t of rows.filter((s) => s.slot)) {
      const other = boards.findIndex((board, i) => i !== mode && board.some((s) => s.slot && s.id === t.id));
      if (other !== -1 && !previous.some((s) => s.id === t.id && s.slot)) {
        boards[mode] = previous;
        render();
        alertBox(t.name + " already has a seat in " + raidTitle(runs[other]) + ". Release them there first.");
        return;
      }
    }
  if (changed(previous, rows)) persist(previous);
  else render();
}
async function publish() {
  if (busy || live) return;
  busy = true;
  modal.close();
  render();
  try {
    await post(
      past() ? "history" : "compose",
      past()
        ? {
            rows: JSON.stringify(
              rows.map(({ source, index, id, name, characterClass, role, spec, mark, slot, lookup }) => ({
                source,
                index,
                id,
                name,
                characterClass,
                role,
                spec,
                mark,
                slot,
                lookup,
              })),
            ),
          }
        : serialize(),
    );
    stack[mode] = [];
    window.onbeforeunload = null;
    location.assign("/raids/" + encodeURIComponent(runs[mode].key) + "?saved#board");
  } catch (e) {
    busy = false;
    render();
    alertBox(e.message);
  }
}
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const btn = (label, action) => `<button type=button data-do="${action}">${label}</button>`;
const opts = (arr, val) =>
  arr.map((v) => `<option value="${esc(v)}" ${v === val ? "selected" : ""}>${esc(v)}</option>`).join("");
const marks = ["Present", "Late", "Absent", "Excused", "Unmarked"],
  roles = ["Main Tank", "Off Tank", "Healer", "DPS"];
function addPlayer() {
  selected = null;
  modal.innerHTML =
    '<small>Add player</small><h2>Find a character</h2><form id="findGuest"><label>Full character name<input id="lookup" required maxlength="64" autocomplete="off"></label><button>Look up on Battle.net</button></form><div id="results" aria-live="polite"></div><p>WoW Forever · US PvP · Alliance · Level 60</p><p>Verified guests can confirm when raid visibility allows. Manual guests cannot confirm online.</p><div class="actions">' +
    btn("Cancel", "close") +
    btn("Manual PUG", "manual") +
    "</div>";
  const input = modal.querySelector("input"),
    results = modal.querySelector("#results");
  const available = (m) => !rows.some((t) => t.id === m.id || t.name.toLowerCase() === m.name.toLowerCase());
  const show = () => {
    results.innerHTML = members
      .filter((m) => available(m) && m.name.toLowerCase().includes(input.value.toLowerCase().trim()))
      .slice(0, 10)
      .map(
        (m) =>
          '<button class=result data-do="add:' +
          members.indexOf(m) +
          '">' +
          portrait(m.characterClass) +
          esc(m.name) +
          "<span>" +
          esc(m.characterClass) +
          "</span></button>",
      )
      .join("");
  };
  input.oninput = show;
  show();
  modal.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const name = input.value.trim();
    const match = members.find((m) => m.name.toLowerCase() === name.toLowerCase());
    if (match && available(match)) {
      modal.close();
      edit(match);
      return;
    }
    results.textContent = "Looking up character…";
    try {
      const { character: c } = await post("lookup-player", { name });
      if (!modal.open || !results.isConnected || input.value.trim() !== name) return;
      if (!c || c.ineligible) {
        results.textContent = c
          ? "This character is not eligible."
          : "Character not found. Check the name or add a manual guest.";
        return;
      }
      if (!available(c) || runs[mode].rows.some((s) => s.id === c.id)) {
        results.textContent = "Already listed for this raid.";
        return;
      }
      const existing = members.find((m) => m.id === c.id);
      const result = document.createElement("button");
      result.className = "result";
      result.innerHTML =
        portrait(c.characterClass) +
        esc(c.name) +
        "<span>" +
        esc(c.characterClass) +
        " · " +
        esc(c.guild || "Unguilded") +
        "</span>";
      result.onclick = () => {
        modal.close();
        edit(
          existing || {
            source: "manual",
            guest: true,
            lookup: c.id,
            id: c.id,
            name: c.name,
            linked: true,
            manual: true,
            characterClass: c.characterClass,
            mark: "Unmarked",
            slot: 0,
          },
        );
      };
      results.replaceChildren(result);
    } catch {
      results.textContent = "Lookup unavailable. Retry or add a manual guest.";
    }
  };
  modal.showModal();
}
function status(s) {
  if (!s.slot) return "Bench";
  if (!live) return !beforeRow(s) || changed([s], [beforeRow(s)]) ? "Draft" : "Assigned";
  return s.manual && !s.confirmed
    ? "Manual"
    : s.confirmed
      ? "Confirmed"
      : Date.parse(runs[mode].confirmBy) <= Date.now()
        ? "Overdue"
        : "Pending";
}
function review() {
  const changes = rows.filter((s) => !beforeRow(s) || changed([s], [beforeRow(s)]));
  const removed = saved[mode].filter((s) => !rows.some((t) => t.id === s.id));
  const otherDrafts = runs.filter((_, i) => i !== mode && changed(boards[i], saved[i]));
  const conflict = runs.find(
    (_, i) => i !== mode && saved[i].some((t) => t.slot && rows.some((s) => s.slot && s.id === t.id)),
  );
  const expired = Date.now() >= Date.parse(runs[mode].confirmBy) && rows.some(needsFresh);
  modal.innerHTML =
    "<small>" +
    esc(raidTitle(runs[mode])) +
    "</small><h2>" +
    (past() ? "Review corrections" : "Review roster") +
    "</h2>" +
    changes
      .map(
        (s) =>
          "<p><b>" +
          esc(s.name) +
          "</b> · " +
          (s.slot ? position(s.slot) : past() ? "Unseated" : "Bench") +
          "<br>" +
          specRole(s.characterClass, s.spec, s.role) +
          (past()
            ? " · " + esc(s.mark)
            : s.choices?.length && !s.choices.some((p) => matchesPick(s.spec, s.role, p))
              ? " · Officer override"
              : "") +
          (needsFresh(s) ? (s.manual ? " · Confirmation if linked" : " · Confirmation required") : "") +
          "</p>",
      )
      .join("") +
    removed
      .map((s) => "<p>" + esc(s.name) + (past() ? " · Removed" : " · Placement cleared") + "</p>")
      .join("") +
    (otherDrafts.length
      ? "<p>Other drafts remain private · " + otherDrafts.map((t) => esc(raidTitle(t))).join(", ") + "</p>"
      : "") +
    (conflict ? "<p>Publish the release in " + esc(raidTitle(conflict)) + " first.</p>" : "") +
    (expired ? "<p>" + problems.expired + "</p>" : "") +
    "<div class=actions>" +
    btn("Cancel", "close") +
    (conflict || expired ? "" : btn(past() ? "Save changes" : "Publish roster", "apply")) +
    "</div>";
  modal.showModal();
}
function header() {
  const r = runs[mode];
  const clock = (date, zone) =>
    new Date(date).toLocaleString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: zone,
      timeZoneName: "short",
    });
  const tabs = runs
    .map(
      (t, i) =>
        '<button class="' +
        (mode === i ? "purple" : "") +
        '" data-do="mode:' +
        i +
        '">' +
        esc(raidTitle(t)) +
        "</button>",
    )
    .join("");
  return (
    '<div class="hero"><small>WoW Forever · ' +
    esc(guildName) +
    " · " +
    (past() ? "Historical roster" : "Raid planner") +
    "</small><h1>" +
    esc(r.template.name) +
    " · " +
    size +
    'm</h1><div class="row"><div class=actions>' +
    tabs +
    "</div><div class=times>" +
    (timeDisplay === "local"
      ? [undefined]
      : timeDisplay === "server"
        ? ["America/Chicago"]
        : ["America/Chicago", undefined]
    )
      .map(
        (z) =>
          "<span><small>" +
          (z ? "Server time" : "Your local time") +
          "</small>" +
          clock(r.startsAt, z) +
          (past() ? "" : "<time>Confirm by " + clock(r.confirmBy, z) + "</time>") +
          "</span>",
      )
      .join("") +
    '</div></div></div><div class="row boardTools"><div class=actions><a href="/raids/' +
    encodeURIComponent(r.key) +
    '">← Back to raid</a> · <a href="/guilds/' +
    encodeURIComponent(guildSlug) +
    '/planner">Raid Planner</a></div>' +
    (past()
      ? ""
      : "<div class=actions>" +
        btn(live ? "Back to draft" : "Published roster", "live") +
        btn("Remove signup", "deleteSignup") +
        "</div>") +
    "<span>Suggested · " +
    r.template.tanks +
    " tanks · " +
    (r.template.healers === 2 ? "2–3" : r.template.healers) +
    " healers</span></div>"
  );
}
function removeSignup() {
  const run = runs[mode];
  modal.innerHTML =
    '<h2>Remove signup</h2><p>This immediately removes the signup and any placement. To keep the signup, drag the player back to Signed Up.</p><form method="post" action="/raids/remove"><input type=hidden name=key value="' +
    esc(run.key) +
    '"><input type=hidden name=revision value="' +
    esc(run.revision) +
    '"><select name=id required><option value="">Choose player</option>' +
    run.rows.map((t) => '<option value="' + esc(t.id) + '">' + esc(t.name) + "</option>").join("") +
    "</select><label><input type=checkbox name=confirm value=remove required> Confirm removal</label><button>Remove signup</button></form>" +
    btn("Cancel", "close");
  modal.showModal();
}
const colors = {
  Warrior: "#e4b788",
  Mage: "#69ccf0",
  Priest: "#fff",
  Paladin: "#f58cba",
  Hunter: "#abd473",
  Warlock: "#b49adc",
  Rogue: "#fff569",
  Shaman: "#62aaff",
  Druid: "#ff963d",
};
const picture = (path) => `<img alt="" src="/${path}">`;
const portrait = (c) => (classes.includes(c) ? picture("class-icons/" + c.toLowerCase() + ".jpg") : "?");
const badge = (v) =>
  v?.icon ? picture("role-icons/" + v.icon + ".jpg") : v ? specIcon("", v.spec, v.role) : "";
const duty = (g) =>
  ["Melee", "Ranged", "Tank", "Healer"].includes(g) ? picture("role-icons/" + g + ".svg") : "";
const position = (n) => (n ? "Party " + Math.ceil(n / 5) + " · Seat " + (((n - 1) % 5) + 1) : "Unseated");
const variant = (c, t, r) => resolveSpec(c, t, r) || resolveSpec(c, t);
function edit(s, index) {
  let unset = false,
    override = !!s.choices && !s.choices.some((p) => matchesPick(s.spec, s.role, p));
  const manual = s.source === "manual" && !s.lookup && index === undefined;
  let cls = s.characterClass || (manual ? "Priest" : ""),
    role = s.role || "DPS",
    spec = s.spec || "";
  let slot =
    index !== undefined
      ? s.slot
      : (selected ??
        Array.from({ length: size }, (_, i) => i + 1).find((n) => !rows.some((t) => t.slot === n)) ??
        0);
  modal.innerHTML = `<form class="seatEditor">
 <div class="archivePlayerHead"></div>
 ${manual ? `<div class="guestFields"><label>Character name<input name="player" required maxlength="64" value="${esc(s.name)}"></label><label>Class<select name="cls">${opts(classes, cls)}</select></label></div>` : ""}
 <div class="seatLayout"><div>
 <fieldset><legend>Role</legend><div class="duties"></div></fieldset>
 <fieldset><legend>Specialization</legend><div class="talents"></div></fieldset>
 <div class="extra"></div><label class="markLine">Attendance<select name="mark" class="markColor">${opts(marks, s.mark || "Unmarked")}</select></label>
 </div><div><div class="mapHead">Seat<button type="button" data-slot="0">${past() ? "Unseat" : "Bench"}</button></div>
 <div class="seatMap"></div><div class="destination" aria-live="polite"></div></div></div>
 <p role="alert"></p><div class="actions">${index !== undefined ? btn("Remove Player", "remove:" + index) : ""}${btn("Cancel", "close")}<button class="gold">Apply</button></div>
 <div class="seatTip" hidden></div></form>`;
  const form = modal.querySelector("form"),
    find = (q) => form.querySelector(q),
    tip = find(".seatTip");
  const mark = form.elements.mark;
  mark.onchange = () => (mark.dataset.status = mark.value);
  mark.onchange();
  if (!past()) {
    find(".markLine").remove();
    find(".destination").after(
      Object.assign(document.createElement("p"), {
        textContent:
          s.guest && !s.linked
            ? "Manual PUG · No online confirmation."
            : "Draft only · Players confirm after publication.",
      }),
    );
  }
  function draw() {
    if (!past() && !unset && role === "Tank" && !rows.some((r) => r !== s && r.slot && r.role === "Off Tank"))
      role = "Off Tank";
    const focus = document.activeElement?.dataset.pick;
    find(".archivePlayerHead").innerHTML =
      portrait(cls) +
      `<div><small>${past() ? "Historical roster" : "Draft assignment"} · ${esc(cls || "PUG")}</small><h2 style="color:${colors[cls] || "inherit"}">${esc(s.name || "Add a PUG")}</h2></div>`;
    const choices = variantsFor(cls),
      active = variant(cls, spec, role);
    const option = (id, label, on) =>
      `<button type="button" data-pick="${id}" aria-pressed="${on}">${label}</button>`;
    const jobs = [...new Set(choices.map((v) => v.role))];
    const available = roles.filter(
      (r) => !jobs.length || jobs.includes(r.endsWith("Tank") ? "Tank" : r) || role === r,
    );
    find(".duties").innerHTML =
      available.map((r) => option(r, duty(compositionGroup(cls, spec, r)) + r, r === role)).join("") +
      (role === "Tank" ? "<small>Tank · duty unspecified</small>" : "");
    if (!past() && role.endsWith(" Tank")) find(".duties").innerHTML += option("unset", "Clear duty", false);
    find(".talents").innerHTML =
      choices.map((v, i) => option(i, (badge(v) || portrait(cls)) + esc(v.label), v === active)).join("") +
      option(-1, '<span class="questionIcon">?</span> Unknown', !active);

    const panel = find(".extra");
    find(".duties").closest("fieldset").before(panel);
    const picks = past() ? [] : s.choices || [];
    panel.innerHTML =
      (picks.length
        ? '<fieldset><legend>Signed up as</legend><div class="signupChoices">' +
          picks
            .map(([tree, job], j) =>
              option("choice" + j, specRole(cls, tree, job), matchesPick(spec, role, [tree, job])),
            )
            .join("") +
          "</div></fieldset>"
        : "") +
      (picks.length && !picks.some((p) => matchesPick(spec, role, p))
        ? "<label class=warn><span><input type=checkbox required name=override> Override signup and require player confirmation</span></label>"
        : "");
    find(".archivePlayerHead").insertAdjacentHTML(
      "beforeend",
      '<button class="dismiss" type="button" aria-label="Close player editor" data-do="close">×</button>',
    );
    find(".seatMap").innerHTML = Array.from(
      { length: size / 5 },
      (_, g) =>
        `<div class="partyLine"><span>Party ${g + 1}</span>` +
        Array.from({ length: 5 }, (_, i) => {
          const n = g * 5 + i + 1,
            person = rows.find((t) => t.slot === n);
          if (!person)
            return `<button type="button" data-slot="${n}" class="vacancy" aria-label="${position(n)} · Open seat">＋</button>`;
          const current = person === s,
            c = current ? cls : person.characterClass,
            r = current ? role : person.role,
            t = current ? spec : person.spec;
          const v = variant(c, t, r),
            job = duty(compositionGroup(c, t, r)),
            icon = badge(v) || portrait(c);
          const info = [
            person.name,
            c,
            v?.label || "Unknown spec",
            r,
            position(n),
            current ? "Current seat" : s.slot ? "Swap" : "Unseat occupant",
          ];
          return `<button type="button" data-slot="${n}" class="${current ? "originalSeat" : ""}" aria-label="${esc(info.join(" · "))}">
        <i>${icon}${job}</i><template><b style="color:${colors[c] || "inherit"}">${portrait(c)}${esc(person.name)} · ${esc(c)}</b>
        <span>${icon}${esc(info[2])} · ${job}${esc(r)}</span><span>${position(n)} · ${info[5]}</span></template></button>`;
        }).join("") +
        "</div>",
    ).join("");
    if (focus) find('[data-pick="' + focus + '"]')?.focus({ preventScroll: true });
    destination();
  }
  function destination() {
    for (const b of form.querySelectorAll("[data-slot]"))
      b.setAttribute("aria-pressed", String(+b.dataset.slot === slot));
    const other = slot && rows.find((t) => t.slot === slot && t !== s);
    find(".destination").textContent = other
      ? (s.slot ? "Swap with " : "Unseat ") + other.name + " · " + position(slot)
      : !slot
        ? past()
          ? "Unseated"
          : "Bench"
        : (slot === s.slot ? "Current seat · " : "Move to ") + position(slot);
  }
  form.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    tip.hidden = true;
    if (b.dataset.slot !== undefined) {
      slot = +b.dataset.slot;
      destination();
      return;
    }
    const pick = b.dataset.pick;
    if (!pick) return;
    if (pick === "unset") {
      role = "Tank";
      unset = true;
    } else if (pick === "override") {
      override = !override;
      if (!override && !s.choices.some((p) => matchesPick(spec, role, p))) [spec, role] = s.choices[0];
    } else if (pick.startsWith("job")) {
      role = pick.slice(3);
      if (!resolveSpec(cls, spec, role)) spec = "";
    } else if (pick.startsWith("choice")) {
      const pair = s.choices[+pick.slice(6)];
      if (!matchesPick(spec, role, pair)) [spec, role] = pair;
    } else if (roles.includes(pick)) {
      role = pick;
      if (!past() && !resolveSpec(cls, spec, role)) {
        spec = s.choices?.find(([tree, r]) => r === baseJob(role))?.[0] || "";
      } else if (!compatibleRole(cls, spec, role)) spec = "";
    } else {
      const v = variantsFor(cls)[+pick];
      spec = v?.spec || "";
      if (v && !(v.role === "Tank" && role.endsWith("Tank"))) role = v.role;
    }
    draw();
  };
  function showTip(e) {
    const b = e.target.closest(".seatMap button");
    if (!b) return;
    const content = b.querySelector("template");
    tip.replaceChildren(content ? content.content.cloneNode(true) : b.getAttribute("aria-label"));
    tip.hidden = false;
    const box = b.getBoundingClientRect(),
      bounds = modal.getBoundingClientRect();
    tip.style.left =
      Math.max(
        5,
        Math.min(
          modal.clientWidth - tip.offsetWidth - 5,
          box.left - bounds.left + (box.width - tip.offsetWidth) / 2,
        ),
      ) + "px";
    tip.style.top =
      modal.scrollTop +
      (box.top - bounds.top > tip.offsetHeight + 8
        ? box.top - bounds.top - tip.offsetHeight - 7
        : box.bottom - bounds.top + 6) +
      "px";
  }
  form.onpointerover = showTip;
  form.onfocusin = showTip;
  form.onpointerout = form.onfocusout = () => (tip.hidden = true);
  if (manual)
    form.elements.cls.onchange = () => {
      cls = form.elements.cls.value;
      spec = "";
      role = "DPS";
      draw();
    };
  draw();
  form.onsubmit = (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(form)),
      name = manual ? values.player.trim() : s.name;
    if (!past() && s.choices?.length && !resolveSpec(cls, spec, role)) {
      form.querySelector("p[role=alert]").textContent = "Choose a valid spec and role.";
      return;
    }
    if (!name || rows.some((t) => t !== s && t.name.toLowerCase() === name.toLowerCase())) {
      form.querySelector("p[role=alert]").textContent = "Enter a unique character name.";
      return;
    }
    if (
      !past() &&
      !unset &&
      slot &&
      role === "Tank" &&
      !rows.some((r) => r !== s && r.slot !== slot && r.slot && r.role === "Off Tank")
    )
      role = "Off Tank";
    if (!past() && !slot && role.endsWith("Tank")) role = "Tank";
    if (!past() && s.source === "guild" && !resolveSpec(cls, spec, role)) {
      form.querySelector("p[role=alert]").textContent = "Choose a specialization first.";
      return;
    }
    const next = {
      ...s,
      name,
      characterClass: values.cls || s.characterClass,
      role,
      spec,
      slot,
      mark: values.mark || s.mark,
    };
    modal.close();
    change(() => {
      const other = next.slot && rows.find((t) => t.slot === next.slot);
      if (other) other.slot = s.slot || 0;
      if (index === undefined) rows.push(next);
      else rows[index] = next;
    });
  };
  modal.showModal();
}

function defaultTank(t) {
  if (!past() && t.slot && t.role === "Tank" && !rows.some((r) => r !== t && r.slot && r.role === "Off Tank"))
    t.role = "Off Tank";
}
function specRole(cls, tree, job) {
  const v = variant(cls, tree, job),
    group = compositionGroup(cls, tree, job);
  return (
    '<span class="specRole">' +
    (badge(v) || portrait(cls)) +
    " " +
    esc(v?.label || "Unknown") +
    " · " +
    duty(group) +
    " " +
    esc(job) +
    "</span>"
  );
}
function tile(s, add = false) {
  const i = add ? members.indexOf(s) : rows.indexOf(s),
    v = variant(s.characterClass, s.spec, s.role),
    g = compositionGroup(s.characterClass, s.spec, s.role);
  const alt =
    past() || !s.choices?.some((p) => matchesPick(s.spec, s.role, p))
      ? -1
      : s.choices.findIndex((p) => !matchesPick(s.spec, s.role, p));
  const [tree, job] = s.choices?.[alt] || [],
    name = variant(s.characterClass, tree, job)?.label || tree;
  const switcher =
    alt < 0
      ? ""
      : `<button class="swap" data-do="swapSpec:${i}:${alt}" title="Switch to ${esc(name)} · ${job}" aria-label="Switch ${esc(s.name)} to ${esc(name)} · ${job}">⇄ ${badge(variant(s.characterClass, tree, job))}<span>${esc(name)}</span></button>`;
  return `<div class="tile" draggable="true" data-index="${add ? "add:" : "edit:"}${i}"><button class="identity" data-do="${add ? "add:" : "edit:"}${i}">${portrait(s.characterClass)}<div><b style="color:${colors[s.characterClass]}">${esc(s.name)}</b>${s.guest || s.source === "manual" ? " <i class=pug>PUG</i>" : ""}${specRole(s.characterClass, s.spec, s.role)}</div></button>${switcher}${add ? "" : past() ? '<select aria-label="Attendance for ' + esc(s.name) + '" class=markColor data-status="' + s.mark + '" data-mark="' + i + '">' + opts(marks, s.mark) + "</select>" : "<small>" + status(s) + "</small>"}</div>`;
}
function eligibleMember(m) {
  return !rows.some((s) => s.id === m.id || s.name.toLowerCase() === m.name.toLowerCase());
}
function pool() {
  document.querySelector("#available").innerHTML =
    members
      .filter(
        (m, i) =>
          eligibleMember(m) &&
          (past() || (all && m.source === "guild") || (!all && ["existing", "manual"].includes(m.source))) &&
          !rows.some((s) => s.name === m.name) &&
          [m.name, m.characterClass, m.spec, ...(m.choices || []).map(([spec]) => spec)]
            .join(" ")
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      )
      .map((m) => tile(m, true))
      .join("") || "<p>No matching players.</p>";
}
function render() {
  rows = (live ? saved : boards)[mode];
  members = pools[mode];
  const filled = rows.filter((s) => s.slot),
    dirty = changed(rows, saved[mode]);
  root.innerHTML = `${header()} <div class=workspace><section class="box poolPanel" ${historical ? "" : "data-return"}><div class=row><h2>${historical ? "Guild Members" : "Raiders"}</h2>${historical ? btn("Add Player", "lookup") : ""}</div>
 ${historical ? "" : '<div class="actions sources"><button data-do="signups" class="' + (!all ? "purple" : "") + '">Signed Up</button><button data-do="guild" class="' + (all ? "purple" : "") + '">Guild Members</button><button class=gold data-do="lookup">Add Player</button></div>'}
 <input id=search placeholder="Search by name" value="${esc(query)}"><div class=dropHint>Drop to clear placement</div><div id=available></div></section>
 <section class=box><div class=row><h2>Roster <small>${filled.length} / ${size}</small></h2><div class=actions><span class=dim role=status>${live ? "Published · Read only" : notice || (dirty ? (historical ? "Unsaved edits" : "Private draft") : historical ? "" : runs[mode].published ? "Published" : "Draft")}</span><button data-do=undo ${stack[mode].length ? "" : "disabled"}>Undo</button><button class=gold data-do=review ${!dirty && (historical || runs[mode].published) ? "disabled" : ""}>${historical ? "Review & save" : "Review & publish"}</button></div></div>
 <div class=summary>${["Tank", "Healer", "Melee", "Ranged"].map((g) => "<div>" + duty(g) + g + " <b>" + filled.filter((s) => compositionGroup(s.characterClass, s.spec, s.role) === g).length + "</b></div>").join("")}</div>
 <div class=teams>${Array.from({ length: size / 5 }, (_, g) => g)
   .map(
     (g) =>
       "<div><h3>Party " +
       (g + 1) +
       "</h3>" +
       Array.from({ length: 5 }, (_, i) => {
         const n = g * 5 + i + 1,
           t = rows.find((s) => s.slot === n);
         return '<div data-drop="' + n + '">' + (t ? tile(t) : btn("＋ Open seat", "open:" + n)) + "</div>";
       }).join("") +
       "</div>",
   )
   .join("")}</div>
 <div data-drop="0"><div class=row><h3>${historical ? "Unseated" : "Bench"}</h3>${historical ? btn("Mark all present", "present") : ""}</div>${rows
   .filter((s) => !s.slot)
   .map((s) => tile(s))
   .join(
     "",
   )}<button data-do="open:0">＋ ${historical ? "Add unseated player" : "Add to bench"}</button></div></section></div>`;
  pool();
  root.inert = busy;
  if (live) root.querySelectorAll(".workspace button,.workspace input").forEach((b) => (b.disabled = true));
  root.querySelector("[data-do=deleteSignup]")?.toggleAttribute("disabled", live);
}
function openSlot(n) {
  selected = n;
  modal.innerHTML =
    "<h2>" +
    (!n ? (past() ? "Unseated" : "Bench") : position(n)) +
    "</h2>" +
    members
      .filter(eligibleMember)
      .filter((m) => !rows.some((s) => s.name === m.name))
      .map((m) => tile(m, true))
      .join("") +
    btn("Cancel", "close");
  modal.showModal();
}
function handle(cmd, i) {
  if (cmd === "reload") return location.reload();
  if (cmd === "live") {
    live = !live;
    render();
    return;
  }
  if (cmd === "mode") {
    notice = "";
    mode = i;
    selected = null;
    query = "";
    all = false;
    render();
  }
  if (cmd === "deleteSignup") return removeSignup();
  if (cmd === "edit") edit(rows[i], i);
  if (cmd === "add") {
    modal.close();
    edit(members[i]);
  }
  if (cmd === "open") openSlot(i);
  if (cmd === "close") {
    selected = null;
    modal.close();
  }
  if (cmd === "remove") {
    modal.close();
    change(() => rows.splice(i, 1));
  }
  if (cmd === "lookup") addPlayer();
  if (cmd === "manual") {
    modal.close();
    edit({ source: "manual", guest: true, manual: true, id: "guest:" + crypto.randomUUID() });
  }
  if (cmd === "present" && confirm("Replace all seated attendance marks with Present?"))
    change(() => rows.filter((s) => s.slot).forEach((s) => (s.mark = "Present")));
  if (cmd === "undo") {
    const before = rows;
    boards[mode] = rows = stack[mode].at(-1);
    persist(before, true);
  }
  if (cmd === "guild" || cmd === "signups") {
    all = cmd === "guild";
    render();
  }
  if (cmd === "review") review();
  if (cmd === "apply") publish();
}
document.onclick = (e) => {
  if (e.target.closest("select")) return;
  const target = e.target.closest("[data-do]") || e.target.closest(".tile")?.querySelector("button[data-do]");
  if (target) {
    const [cmd, i, j] = target.dataset.do.split(":");
    if (busy || (live && !["live", "mode"].includes(cmd))) return;
    if (cmd === "swapSpec") {
      const list = target.closest("#available,dialog") ? members : rows;
      const set = () => {
        const t = list[i];
        if (t.role?.endsWith(" Tank")) t.lastTank = t.role;
        [t.spec, t.role] = t.choices[j];
        if (t.role === "Tank" && t.lastTank && !list.some((x) => x !== t && x.slot && x.role === t.lastTank))
          t.role = t.lastTank;
      };
      if (list === members) {
        set();
        if (modal.open) {
          modal.close();
          openSlot(selected);
        } else pool();
      } else
        change(() => {
          set();
          defaultTank(rows[i]);
        });
    } else handle(cmd, +i);
  }
};
modal.oncancel = () => (selected = null);
root.oninput = (e) => {
  if (e.target.id === "search") {
    query = e.target.value;
    pool();
  }
};
root.onchange = (e) => {
  if (e.target.dataset.mark) change(() => (rows[+e.target.dataset.mark].mark = e.target.value));
};
root.ondragstart = (e) => {
  if (live || busy) return e.preventDefault();
  drag = e.target.closest("[data-index]")?.dataset.index;
  e.dataTransfer.setData("text/plain", drag);
};
root.ondragover = (e) => {
  const el = root.querySelector("[data-return]");
  const returning = el && drag?.startsWith("edit:") && el.contains(e.target);
  el?.classList.toggle("returning", !!returning);
  if (returning || (drag && e.target.closest("[data-drop]"))) e.preventDefault();
};
root.ondragleave = (e) => {
  if (!root.contains(e.relatedTarget)) root.querySelector("[data-return]")?.classList.remove("returning");
};
root.ondrop = (e) => {
  if (e.target.closest("[data-return]") && drag?.startsWith("edit:")) {
    e.preventDefault();
    const i = Number(drag.split(":")[1]);
    drag = null;
    const player = rows[i];
    if (!player) return;
    if (player.source === "manual" && !members.some((m) => m.id === player.id))
      members.push({ ...player, slot: 0, role: player.role.endsWith("Tank") ? "Tank" : player.role });
    all = player.source === "guild";
    query = "";
    change(() => rows.splice(i, 1));
    return;
  }
  const dest = e.target.closest("[data-drop]");
  if (!drag || !dest) return;
  e.preventDefault();
  const n = +dest.dataset.drop,
    [cmd, i] = drag.split(":");
  drag = null;
  const player = cmd === "add" ? { ...structuredClone(members[i]), slot: 0, mark: "Unmarked" } : rows[i];
  if (!player || (cmd === "edit" && player.slot === n)) return;
  if (!past() && cmd === "add" && player.source === "guild" && !player.spec) {
    notice =
      "Choose a specialization via the player card for " + esc(player.name) + " before assigning them.";
    render();
    return;
  }
  change(() => {
    const other = n && rows.find((s) => s.slot === n);
    if (other) other.slot = player.slot;
    if (cmd === "add") rows.push(player);
    player.slot = n;
    for (const t of [other, player].filter(Boolean)) {
      if (!past() && !t.slot && t.role.endsWith(" Tank")) t.role = "Tank";
      defaultTank(t);
    }
  });
};
window.onbeforeunload = (e) => {
  if (busy || (past() && changed(rows, saved[mode]))) {
    e.preventDefault();
    e.returnValue = true;
  }
};
modal.oncancel = () => (selected = null);
root.ondragend = () => {
  drag = null;
  root.querySelector("[data-return]")?.classList.remove("returning");
};
render();
