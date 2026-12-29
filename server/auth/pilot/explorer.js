const { palette, variants, css } = JSON.parse(document.getElementById("registry").textContent);
const $ = (id) => document.getElementById(id),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
const icon = (src, n = 22) => '<img alt="" width="' + n + '" height="' + n + '" src="' + src + '">';
const sizes = ["Default", "Compact", "Large"],
  dims = (s) => (s === "Compact" ? 17 : s === "Large" ? 32 : 22);
const list = (items, key) => items.map((t) => [t, { [key]: t }]);
const buttons = ["Primary", "Admin", "Secondary", "Destructive", "Text link"],
  tones = [
    "Confirmed",
    "Signed Up",
    "Pending",
    "Benched",
    "Late",
    "Absent",
    "Declined",
    "Overdue",
    "Placed",
    "Draft",
    "Published",
    "Cancelled",
    "Present",
    "Excused",
    "Unmarked",
    "Tentative",
    "Completed",
    "Signups closed",
  ];
const cls = Object.keys(palette),
  profiles = ["Inline", "Compact", "Standard", "Detailed", "Hero"],
  zones = ["Browser", "Pacific", "Hawaii", "Central", "Eastern", "London", "Tokyo"],
  zone = [
    undefined,
    "America/Los_Angeles",
    "Pacific/Honolulu",
    "America/Chicago",
    "America/New_York",
    "Europe/London",
    "Asia/Tokyo",
  ];
const mode = ["Server and local", "Server only", "Local only"];
const catalogs = [
  [
    "Buttons",
    "Foundations",
    "Choose an action style and test long labels or disabled states.",
    "Use purple for member actions, gold for administrative actions and red for destructive changes. Use text links for navigation.",
    "Mastheads · Raid forms · Roster editor",
    {
      Style: buttons,
      Label: "Schedule a Raid",
      Size: sizes,
      Icon: ["Arrow", "Cog", "Plus", "None"],
      Disabled: false,
    },
    list(buttons, "Style").concat([["Disabled", { Disabled: true }]]),
  ],
  [
    "Badges",
    "Foundations",
    "Compare status labels across signup, attendance and raid states.",
    "Keep the text visible so meaning survives without color. Only actionable states should become buttons.",
    "Agenda · Raid roster · Attendance",
    { Status: tones, Size: sizes, Icon: true },
    list(tones, "Status"),
  ],
  [
    "Tooltips",
    "Foundations",
    "Hover, focus or tap the question mark to reveal help.",
    "Give a short explanation of a field or permission. Keep required instructions outside the tooltip.",
    "Guild permissions · Schedule a Raid · Account settings",
    {
      Label: "Planner Editor",
      Help: "Can edit guild settings and manage raid rosters.",
      Placement: ["Above", "Below"],
      "Keep open": false,
    },
    [
      ["Above", { Placement: "Above", "Keep open": true }],
      ["Below", { Placement: "Below", "Keep open": true }],
    ],
  ],
  [
    "Panel Headers",
    "Foundations",
    "Balance a section title, count and optional action.",
    "Use one heading per panel and keep the primary contextual action on the right. Allow wrapping at narrow widths.",
    "Guild overview · Dashboard · Raid details",
    {
      Title: "Guild Leadership",
      Eyebrow: "KDEN",
      Count: "6",
      Action: "Edit roles",
      "Show eyebrow": false,
      "Show count": true,
      "Show action": true,
    },
    [
      ["Title only", { "Show count": false, "Show action": false }],
      ["With action", {}],
      ["With eyebrow", { "Show eyebrow": true }],
      ["Long title", { Title: "Upcoming Raids and Guild Events" }],
    ],
  ],
  [
    "Character Identity",
    "Character",
    "Preview a character at different levels of detail.",
    "Use inline names for tables, compact identities for roster cards and detailed identities when race or realm matters.",
    "Dashboard · Guild roster · Raid planner · Profiles",
    {
      Name: "Occultist Zyshara",
      Class: cls,
      Layout: profiles,
      Guild: "KDEN",
      "Class icon": true,
      "Class color": true,
      Link: true,
      "Show guild": true,
      PUG: false,
    },
    list(profiles, "Layout").concat([
      ["Guest", { PUG: true, "Show guild": false }],
      ["Long name", { Name: "An Exceptionally Long Character Name" }],
    ]),
  ],
  [
    "Spec & Role",
    "Character",
    "Inspect every supported specialization, including both Feral roles.",
    "Display the spec first, then the assigned role. Keep tank duty separate from the talent tree. Unknown specs fall back to the class icon.",
    "Character profiles · Agenda · Roster · Seat editor",
    {
      Class: ["Druid", ...cls.filter((c) => c !== "Druid")],
      Specialization: ["Restoration"],
      Duty: ["Tank", "Main Tank", "Off Tank"],
      Size: sizes,
      "Spec icon": true,
      "Spec name": true,
      "Role icon": true,
      "Role label": true,
    },
    variants
      .map((v) => [v.cls + " · " + v.label, { Class: v.cls, Specialization: v.label }])
      .concat([
        ["Unknown spec", { Specialization: "Unknown" }],
        ["No off spec", { Specialization: "None" }],
        ...["Main Tank", "Off Tank"].map((Duty) => [
          Duty,
          { Class: "Warrior", Specialization: "Protection", Duty },
        ]),
      ]),
  ],
  [
    "Guild Identity",
    "Character",
    "Pair a guild mark with the right amount of context.",
    "Use the compact mark in a cross-guild list. Hide repeated guild information inside an individual guild page.",
    "Guild directory · Dashboard · Raid details",
    { Guild: "KDEN", Size: sizes, Icon: true, Link: true, Realm: true, Membership: false },
    [
      ["Inline", { Realm: false }],
      ["Directory", {}],
      ["Member", { Membership: true }],
      ["Text only", { Icon: false, Realm: false }],
    ],
  ],
  [
    "Raid Time",
    "Raids",
    "Compare the server clock with a simulated player timezone.",
    "Keep clock labels visible. Show both dates when an evening raid crosses midnight. Account settings determine the live display.",
    "Guild history · Raid details · Scheduling · Planner",
    {
      Display: mode,
      Timezone: zones,
      Layout: ["Horizontal", "Stacked"],
      Format: ["Full", "Compact"],
      "Accent bars": true,
      "Cross midnight": true,
    },
    list(mode, "Display").concat([
      ["Hawaii · Previous day", { Timezone: "Hawaii" }],
      ["Tokyo · Next day", { Timezone: "Tokyo", "Cross midnight": false }],
      ["Stacked", { Layout: "Stacked" }],
    ]),
  ],
];
const extra = `
html,body{background:transparent;min-height:0}body{margin:0;padding:14px;display:grid;place-items:center;min-height:100vh;overflow-wrap:anywhere}#sample{width:100%;display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:8px;font-size:var(--sz)}
#sample img{vertical-align:middle;border-radius:5px;object-fit:cover;flex:none}#sample button,#sample a{width:auto;max-width:100%;white-space:normal;font-size:inherit}#sample button:disabled{opacity:.45}#sample .danger{background:#522532;border-color:#b85666;color:#ffd2db}#sample .secondary{background:#251e2d;border-color:#604d6e}#sample .tag{color:var(--tone);background:color-mix(in srgb,var(--tone) 10%,#16111e);border:1px solid color-mix(in srgb,var(--tone) 42%,transparent);border-radius:7px;padding:.23em .7em;font-weight:600}
#sample .who,#sample .pair{display:flex;align-items:center;gap:8px;min-width:0;max-width:100%}.who div{min-width:0}#sample .pair img{width:var(--ico);height:var(--ico)}.who p{font-size:13px;margin:2px 0;color:#bdaecd}#sample .tip{position:relative;text-align:center;padding:46px 0;width:100%}#sample .tip button{padding:0;border-radius:50%;width:23px;height:23px;min-height:0;margin-left:6px}#sample .hint{background:#2a1f36;border:1px solid #685180;border-radius:7px;position:absolute;left:50%;transform:translateX(-50%);width:min(260px,100%);padding:7px;font-size:13px;display:none}.tip .above{bottom:calc(50% + 19px)}.tip .below{top:calc(50% + 19px)}#sample .tip:is(:focus-within,:hover,.pinned) .hint{display:block}
#sample .line{width:100%;flex-wrap:wrap;border-bottom:1px solid var(--line);padding-bottom:12px}#sample h2{margin:0}#sample .clocks{width:100%;display:flex;flex-wrap:wrap;gap:16px;margin:0}#sample .clocks>div{flex:1 1 215px;min-width:0}#sample .clocks small{display:block}#sample .clocks time{white-space:normal}
`;
function render(i, c) {
  const n = dims(c.Size),
    picture = icon("/class-icons/" + (c.Class || "").toLowerCase() + ".jpg", n),
    guild = "&lt;" + esc(c.Guild) + "&gt;",
    link = (t) => (c.Link ? '<a href="#preview" style="color:inherit">' + t + "</a>" : t);
  if (i === 0) {
    const text =
      ({ Cog: "⚙ ", Plus: "＋ " }[c.Icon] || "") + esc(c.Label) + (c.Icon === "Arrow" ? " →" : "");
    return c.Style === "Text link"
      ? "<a " +
          (c.Disabled ? 'aria-disabled="true" style="opacity:.45"' : 'href="#preview"') +
          ">" +
          text +
          "</a>"
      : '<button class="button ' +
          ({ Admin: "adminLink", Destructive: "danger", Secondary: "secondary" }[c.Style] || "") +
          '" ' +
          (c.Disabled ? "disabled" : "") +
          ">" +
          text +
          "</button>";
  }
  if (i === 1) {
    const t = c.Status,
      k = /Confirmed|Present|Published/.test(t)
        ? 0
        : /Absent|Overdue|Declined|Cancelled/.test(t)
          ? 1
          : /Pending|Late|Tentative/.test(t)
            ? 2
            : /Benched|Excused/.test(t)
              ? 3
              : /Draft|Signed Up/.test(t)
                ? 4
                : 5;
    return (
      '<span class="tag" style="--tone:' +
      ["#90dfbb", "#ff999f", "#f3c780", "#99caff", "#d5b0fe", "#c1bace"][k] +
      '">' +
      (c.Icon ? ["✓ ", "× ", "◷ ", "◇ ", "✧ ", "• "][k] : "") +
      t +
      "</span>"
    );
  }
  if (i === 2)
    return (
      '<div class="tip ' +
      (c["Keep open"] ? "pinned" : "") +
      '">' +
      esc(c.Label) +
      '<button aria-label="Help" aria-describedby="hint">?</button><div role="tooltip" id="hint" class="hint ' +
      c.Placement.toLowerCase() +
      '">' +
      esc(c.Help) +
      "</div></div>"
    );
  if (i === 3)
    return (
      '<div class="line"><div>' +
      (c["Show eyebrow"] ? "<small>" + esc(c.Eyebrow) + "</small>" : "") +
      "<h2>" +
      esc(c.Title) +
      (c["Show count"]
        ? ' <span style="font:14px system-ui;color:#bea7d4">' + esc(c.Count) + "</span>"
        : "") +
      "</h2></div>" +
      (c["Show action"] ? '<a href="#">' + esc(c.Action) + " →</a>" : "") +
      "</div>"
    );
  if (i === 4) {
    let j = profiles.indexOf(c.Layout),
      size = [17, 25, 36, 54, 68][j];
    return (
      '<div class="who">' +
      (c["Class icon"] ? icon("/class-icons/" + c.Class.toLowerCase() + ".jpg", size) : "") +
      "<div>" +
      (c["Show guild"] && j > 0 ? "<small>" + guild + "</small><br>" : "") +
      '<strong style="color:' +
      (c["Class color"] ? palette[c.Class] : "inherit") +
      ";font-size:" +
      [14, 15, 17, 19, 27][j] +
      'px">' +
      link(esc(c.Name)) +
      "</strong>" +
      (c.PUG ? ' <small class="tag" style="--tone:#e9bd79">PUG</small>' : "") +
      (j > 2 ? "<p>Level 60 · " + c.Class + " · Alliance · PvP</p>" : "") +
      "</div></div>"
    );
  }
  if (i === 5) {
    if (c.Specialization === "None") return '<span style="color:#b9a5cc">—</span>';
    const v = variants.find((v) => v.cls === c.Class && v.label === c.Specialization),
      role = v?.role === "Tank" ? c.Duty : v?.role || c["Fallback role"] || "DPS",
      group = v?.group || (role === "DPS" ? "Melee" : role);
    const a =
        (c["Spec icon"] ? v?.img || picture : "") + (c["Spec name"] ? esc(v?.label || "Unknown spec") : ""),
      b = (c["Role icon"] ? icon("/role-icons/" + group + ".svg", n) : "") + (c["Role label"] ? role : "");
    return (
      [a, b]
        .filter(Boolean)
        .map((t) => '<span class="pair">' + t + "</span>")
        .join(" · ") || "All elements hidden"
    );
  }
  if (i === 6)
    return (
      '<div class="who">' +
      (c.Icon && c.Guild === "KDEN" ? icon("/guilds/kden/images/icon",n*1.6) : c.Icon
        ? '<span style="background:#45305e;border:1px solid #9676b4;border-radius:8px;padding:6px;color:#fae2af">' +
          esc(c.Guild.slice(0, 2).toUpperCase()) +
          "</span>"
        : "") +
      "<div>" +
      (c.Realm ? "<small>Alliance · US PvP</small><br>" : "") +
      "<strong>" +
      link(guild) +
      "</strong>" +
      (c.Membership ? " · Member" : "") +
      "</div></div>"
    );
  const d = new Date(c["Cross midnight"] ? "2027-01-03T06:30:00Z" : "2027-01-03T02:30:00Z");
  return (
    '<div class="clocks" style="flex-direction:' +
    (c.Layout === "Stacked" ? "column" : "row") +
    '">' +
    ["Server time", "Your local time"]
      .map((t, j) =>
        mode.indexOf(c.Display) === (j ? 1 : 2)
          ? ""
          : '<div style="' +
            (!c["Accent bars"] ? "border:none;padding:0;" : "") +
            (c.Layout === "Stacked" ? "flex:auto" : "") +
            '"><small>' +
            t +
            "</small><time>" +
            d.toLocaleString("en-US", {
              timeZone: j ? zone[zones.indexOf(c.Timezone)] : "America/Chicago",
              weekday: "short",
              month: "short",
              day: "numeric",
              year: c.Format === "Full" ? "numeric" : undefined,
              hour: "numeric",
              minute: "2-digit",
              timeZoneName: "short",
            }) +
            "</time></div>",
      )
      .join("") +
    "</div>"
  );
}
let index = 0,
  settings = {},
  width = 0;
const slug = (t) => t.toLowerCase().replace(/[^a-z]+/g, "-"),
  groups = ["Foundations", "Character", "Raids"];
function mount(f, c) {
  const body = render(index, c);
  f.setAttribute("sandbox", "allow-same-origin");
  f.onload = () => {
    const doc = f.contentDocument;
    doc?.addEventListener("click", (e) => {
      if (e.target.closest("a")) e.preventDefault();
    });
    doc?.addEventListener("keydown", (e) => {
      if (e.key === "Escape") doc.activeElement.blur();
    });
  };
  f.srcdoc =
    '<!doctype html><meta charset="utf-8"><style>' +
    css +
    extra +
    '</style><body><div id="sample" style="--ico:' +
    dims(c.Size) +
    "px;--sz:" +
    (c.Size === "Compact" ? 13 : c.Size === "Large" ? 18 : 15) +
    'px">' +
    body +
    "</div>";
  f.style.height = (index === 2 ? 250 : index === 7 ? 225 : f.id ? 190 : 116) + "px";
}
// Change each status only after design review or rollout.
const statuses = {
  buttons: "In Review",
  badges: "In Review",
  tooltips: "In Review",
  "panel-headers": "In Review",
  "character-identity": "In Review",
  "spec-role": "In Review",
  "guild-identity": "In Review",
  "raid-time": "In Review",
};
function statusBadge(name) {
  const state = statuses[slug(name)] || "Draft";
  return '<span class="phase" data-state="' + state + '">' + state + "</span>";
}
function nav() {
  let options = "",
    markup = "";
  for (const group of groups) {
    let links = "";
    catalogs.forEach(([name, g], i) => {
      if (g !== group || !(name + " " + g).toLowerCase().includes($("search").value.toLowerCase().trim()))
        return;
      links +=
        '<button data-id="' +
        i +
        '" class="' +
        (i === index ? "active" : "") +
        '">' +
        name +
        statusBadge(name) +
        "</button>";
      options += '<option value="' + i + '" ' + (i === index ? "selected" : "") + ">" + name + "</option>";
    });
    if (links)
      markup +=
        '<details open style="border:none;margin:0;padding:0"><summary style="font:11px system-ui;color:#e9bd79;letter-spacing:.1em;text-transform:uppercase;margin:18px 0 6px">' +
        group +
        "</summary>" +
        links +
        "</details>";
  }
  $("nav").innerHTML = markup || "<p>No matches</p>";
  $("mobile").innerHTML =
    '<option value="" disabled ' +
    (!options.includes("selected") ? "selected" : "") +
    ">" +
    (options ? "Choose component" : "No matches") +
    "</option>" +
    options;
  $("nav")
    .querySelectorAll("button")
    .forEach((b) => (b.onclick = () => choose(+b.dataset.id)));
}
function controls() {
  const defs = { ...catalogs[index][5] };
  if (index === 5) {
    const trees = variants.filter((v) => v.cls === settings.Class);
    defs.Specialization = [...trees.map((v) => v.label), "Unknown", "None"];
    if (!defs.Specialization.includes(settings.Specialization))
      settings.Specialization = defs.Specialization[0];
    if (!trees.find((v) => v.label === settings.Specialization && v.role === "Tank")) delete defs.Duty;
    if (settings.Specialization === "Unknown") {
      defs["Fallback role"] = ["DPS", "Tank", "Healer"];
      settings["Fallback role"] ??= "DPS";
    }
  }
  $("fields").innerHTML = Object.entries(defs)
    .map(([k, v]) =>
      typeof v === "boolean"
        ? '<label class="check"><input type="checkbox" name="' +
          k +
          '" ' +
          (settings[k] ? "checked" : "") +
          ">" +
          k +
          "</label>"
        : "<label>" +
          k +
          (Array.isArray(v)
            ? '<select name="' +
              k +
              '">' +
              v
                .map((t) => "<option " + (settings[k] === t ? "selected" : "") + ">" + esc(t) + "</option>")
                .join("") +
              "</select>"
            : '<input maxlength="100" name="' + k + '" value="' + esc(settings[k]) + '">') +
          "</label>",
    )
    .join("");
  $("fields")
    .querySelectorAll("input,select")
    .forEach(
      (el) =>
        (el.oninput = () => {
          settings[el.name] = el.type === "checkbox" ? el.checked : el.value;
          if (index === 5 && ["Class", "Specialization"].includes(el.name)) {
            controls();
            $("fields")
              .querySelector('[name="' + el.name + '"]')
              .focus();
          }
          mount($("frame"), settings);
        }),
    );
  mount($("frame"), settings);
}
function choose(i) {
  index = i;
  const [name, group, info, usage, used, defs, examples] = catalogs[i];
  $("heading").textContent = name;
  $("status").innerHTML = statusBadge(name);
  $("category").textContent = group;
  $("intro").textContent = info;
  $("usage").textContent = usage;
  $("used").textContent = used;
  settings = Object.fromEntries(Object.entries(defs).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  if (!i) settings.Style = "Admin";
  if (i === 4) settings.Layout = "Standard";
  const url = new URL(location.href);
  url.searchParams.set("component", slug(name));
  history.replaceState(null, "", url);
  nav();
  controls();
  $("gallery").replaceChildren();
  for (const [label, over] of examples) {
    const box = document.createElement("div"),
      f = document.createElement("iframe");
    box.innerHTML = "<small>" + esc(label) + "</small>";
    f.title = label;
    box.append(f);
    $("gallery").append(box);
    mount(f, { ...settings, ...over });
  }
}
for (const [w, name] of [
  [0, "Desktop"],
  [768, "Tablet · 768"],
  [375, "Mobile · 375"],
  [320, "Stress · 320"],
]) {
  const b = document.createElement("button");
  b.textContent = name;
  b.className = w ? "" : "active";
  b.onclick = () => {
    width = w;
    $("frame").style.width = w ? w + "px" : "100%";
    for (const t of $("widths").children) t.classList.toggle("active", t === b);
  };
  $("widths").append(b);
}
new ResizeObserver(() => {
  $("size").textContent = $("frame").clientWidth + "px";
}).observe($("frame"));
$("mobile").onchange = (e) => choose(+e.target.value);
$("search").oninput = nav;
$("reset").onclick = () => choose(index);
choose(
  Math.max(
    0,
    catalogs.findIndex(([n]) => slug(n) === new URLSearchParams(location.search).get("component")),
  ),
);
