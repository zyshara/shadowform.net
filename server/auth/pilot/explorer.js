const { palette, variants, css, roleTiles } = JSON.parse(document.getElementById("registry").textContent);
const art = "/guilds/kden/images/icon";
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
    "PUG",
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
const paths = {
  Arrow: "M4 12h16m-7-7 7 7-7 7",
  Plus: "M4 12h16M12 4v16",
  Cog: "M21.95 11.02L21.95 12.98L19.27 14.21L18.70 15.58L19.73 18.34L18.34 19.73L15.58 18.70L14.21 19.27L12.98 21.95L11.02 21.95L9.79 19.27L8.42 18.70L5.66 19.73L4.27 18.34L5.30 15.58L4.73 14.21L2.05 12.98L2.05 11.02L4.73 9.79L5.30 8.42L4.27 5.66L5.66 4.27L8.42 5.30L9.79 4.73L11.02 2.05L12.98 2.05L14.21 4.73L15.58 5.30L18.34 4.27L19.73 5.66L18.70 8.42L19.27 9.79Z",
  Check: "M4 12l5 5 11-11",
  Close: "M5 5l14 14M5 19 19 5",
  Clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2",
  Diamond: "M12 3l9 9-9 9-9-9Z",
  Spark: "M12 3Q13 11 21 12Q13 13 12 21Q11 13 3 12Q11 11 12 3Z",
  Circle: "M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0",
  Pencil: "M4 16 16 4q1-1 2 0l2 2q1 1 0 2L8 20l-5 1ZM14 6l4 4",
  Chevron: "M9 5l7 7-7 7",
};
function questionMark(k, n) {
  const ring = k === "Help",
    size = Math.max(ring ? 18 : 16, n);
  return (
    '<svg width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">' +
    (ring ? '<circle cx="10" cy="10" r="9" fill="none" stroke="currentColor" stroke-width="1.35"/>' : "") +
    '<g transform="' +
    (ring ? "translate(0 0)" : "translate(-3 -3) scale(1.3)") +
    '"><path d="M6.4 7.25C6.46 5.22 7.94 4 10.1 4c2.12 0 3.52 1.19 3.52 3.04 0 1.54-.95 2.33-1.94 3.04-.81.58-1.05.89-1.05 1.92H8.7c0-1.66.48-2.27 1.64-3.14.87-.65 1.24-1.02 1.24-1.73 0-.88-.59-1.37-1.56-1.37-.94 0-1.58.52-1.65 1.49Z"/><circle cx="9.7" cy="15" r="1.22"/></g></svg>'
  );
}
const glyph = (k, n = 16) =>
  ["Help", "Question"].includes(k)
    ? questionMark(k, n)
    : '<svg width="' +
      n +
      '" height="' +
      n +
      '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      paths[k] +
      '"/>' +
      (k === "Cog" ? '<circle cx="12" cy="12" r="3"/>' : "") +
      "</svg>";
const scale = ["Default", "Compact", "Mini", "Large"],
  headerSizes = ["Default", "Large", "Compact", "Mini"],
  actionSize = { Large: "Compact", Default: "Mini", Compact: "Mini", Mini: "Mini" };
const px = (c, b = false) => (b ? [14, 13, 12, 16] : [17, 15, 13, 20])[scale.indexOf(c.Size)];
function panel(c) {
  const ix = headerSizes.indexOf(c.Size);
  const count = c["Show count"] ? '<span class="num">' + esc(c.Count) + " " + esc(c.Unit) + "</span>" : "";
  const action = c["Show action"]
    ? render(0, {
        Label: c.Action,
        Style: c["Action style"],
        Icon: c["Action icon"],
        Size: actionSize[c.Size],
      })
    : "";
  return (
    '<div class="panel countAbove" style="--title:' +
    [26, 32, 20, 17][ix] +
    "px;--meta:" +
    [13, 14, 12, 11][ix] +
    "px;--space:" +
    [6, 9, 4, 2][ix] +
    "px;--rule:" +
    (c["Show divider"] ? "1px" : "0px") +
    ' "><div class="ph">' +
    (count || action ? '<div class="aboveRow">' + count + action + "</div>" : "") +
    "<h2>" +
    esc(c.Title) +
    "</h2></div></div>"
  );
}
const skins = ["Amethyst", "Bare", "Shadow", "Silver", "Antique Gold", "Ornate"],
  steps = { Default: 32, Micro: 16, Mini: 20, Compact: 24, Large: 48, Hero: 64 };
const assets = {
  Class: Object.fromEntries(cls.map((k) => [k, "/class-icons/" + k.toLowerCase() + ".jpg"])),
  Spec: Object.fromEntries(variants.map((v) => [v.cls + " · " + v.label, "/role-icons/" + v.icon + ".jpg"])),
  Role: Object.fromEntries(
    ["Tank", "Healer", "Melee", "Ranged"].map((k) => [k, "/role-icons/" + k + ".svg"]),
  ),
  Guild: { KDEN: art },
};
const frameSkins = ["Antique Gold", ...skins.filter((k) => k !== "Antique Gold")],
  shapes = ["Rounded", "Circle", "Square", "Auto"];
const frameExamples = [
  ...list(skins, "Skin"),
  ...Object.entries(steps)
    .sort((a, b) => a[1] - b[1])
    .map(([Size, n]) => [Size + " · " + n + "px", { Size }]),
  ...["Warrior", "Druid", "Mage"].map((Class, j) => [
    ["Front line", "Healing", "Guest"][j],
    { Class, example: j },
  ]),
];
function framed(c) {
  const { Asset: key, Type: type, Shape: shape, Skin: skin } = c,
    n = steps[c.Size],
    src =
      type === "Role" && (shape !== "Auto" || c["Role border"] !== undefined)
        ? roleTiles[key]
        : assets[type][key];
  const radius =
    shape === "Circle" || (shape === "Auto" && type === "Role")
      ? "50%"
      : shape === "Square"
        ? "0"
        : Math.max(3, Math.round(n * 0.2)) + "px";
  const ink = ["#a484ce", "transparent", "#090711", "#c4c3d0", "#e3b369", "#ecc889"][skins.indexOf(skin)];
  const style =
    "--edge:" +
    ink +
    ";--r:" +
    radius +
    ";--rim:" +
    (n >= 48 ? 2 : 1) +
    "px;--shade:" +
    (c.Shadow ? "0 4px 10px #05030999" : "0 0 transparent");
  const side = c.Corner || "Bottom right",
    sub = c.Overlay && c.Overlay !== "None" ? assets[c.Overlay][c.Secondary] : null;
  const d = Math.min(Math.round(n * 0.72), Number(c["Overlay size"]) || Math.max(12, Math.round(n * 0.46)));
  const label = key + (sub ? " · " + c.Secondary : "");
  return (
    '<span class="wowFrame" ' +
    (c.Tooltip ? 'tabindex="0" data-note="' + esc(label) + '"' : "") +
    ' role="img" aria-label="' +
    esc(label) +
    '" style="' +
    style +
    '"><span class="plate skin' +
    skins.indexOf(skin) +
    '">' +
    icon(src, n) +
    "</span>" +
    (sub
      ? '<span class="overlay" style="' +
        side
          .split(" ")
          .map((t) => t.toLowerCase() + ":-14%")
          .join(";") +
        ";border-radius:" +
        (c.Overlay === "Role" ? "50%" : "22%") +
        '">' +
        icon(sub, d) +
        "</span>"
      : "") +
    "</span>"
  );
}
function drawFrame(c) {
  if (c.example != null) {
    const j = c.example,
      Name = ["Known Pumper", "Shoots Braddah", "Jordy Taylor"][j];
    return render(4, {
      ...c,
      Name,
      Layout: "Standard",
      "Class icon": true,
      "Class color": true,
      "Show guild": false,
      PUG: j === 2,
      Size: "Default",
      Type: "Class",
      Asset: c.Class,
      Overlay: "Role",
      Secondary: ["Tank", "Healer", "Ranged"][j],
    });
  }
  return (
    '<div class="framedDemo">' +
    framed(c) +
    "<div>" +
    esc(c.Asset) +
    "<p>" +
    c.Skin +
    " · " +
    steps[c.Size] +
    "px</p></div></div>"
  );
}
function assetShelf() {
  const shelf = $("assets");
  shelf.hidden = index !== 9;
  if (shelf.hidden) {
    shelf.replaceChildren();
    return;
  }
  shelf.innerHTML =
    "<h2>Asset library</h2><p>Select any image to try it in the live preview.</p>" +
    Object.entries(assets)
      .map(
        ([type, items]) =>
          "<small>" +
          type +
          " · " +
          Object.keys(items).length +
          '</small><div class="assets">' +
          Object.entries(items)
            .map(
              ([k, src]) =>
                '<button data-kind="' +
                type +
                '" data-key="' +
                esc(k) +
                '" class="' +
                (settings.Type === type && settings.Asset === k ? "active" : "") +
                '">' +
                icon(src, 28) +
                esc(k) +
                "</button>",
            )
            .join("") +
          "</div>",
      )
      .join("");
  shelf.querySelectorAll("button").forEach(
    (b) =>
      (b.onclick = () => {
        settings.Type = b.dataset.kind;
        settings.Asset = b.dataset.key;
        controls();
        refreshGallery();
        $("heading").scrollIntoView({ block: "start" });
      }),
  );
}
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
      Size: scale,
      Icon: ["Arrow", "Cog", "Plus", "None"],
      Disabled: false,
    },
    list(buttons, "Style").concat([
      ["Disabled", { Disabled: true }],
      ...list(scale, "Size"),
      ...list(["Arrow", "Plus", "Cog"], "Icon"),
    ]),
  ],
  [
    "Badges",
    "Foundations",
    "Compare status labels across signup, attendance and raid states.",
    "Keep the text visible so meaning survives without color. Only actionable states should become buttons.",
    "Agenda · Raid roster · Attendance",
    { Status: tones, Size: scale, Icon: true },
    list(tones, "Status").concat(list(scale, "Size")),
  ],
  [
    "Tooltips",
    "Foundations",
    "Hover, focus or tap the icon. Escape or tap away to dismiss.",
    "Use a circled question mark for optional help beside a label. An existing control can supply its own tooltip. Keep essential instructions visible.",
    "Guild permissions · Schedule a Raid · Account settings",
    {
      Label: "Planner Editor",
      Help: "Can edit guild settings and manage raid rosters.",
      Trigger: [
        "Circled question",
        "Plain question",
        "Settings icon",
        "Spec icon",
        "Role icon",
        "Text label",
      ],
      Placement: ["Above", "Below"],
      "Keep open": false,
    },
    [
      ["Circled question", { "Keep open": true }],
      ["Plain question", { Trigger: "Plain question", "Keep open": true }],
      [
        "Existing control",
        { Trigger: "Settings icon", Help: "Guild settings", Placement: "Below", "Keep open": true },
      ],
      ...["Spec icon", "Role icon", "Text label"].map((Trigger) => [Trigger, { Trigger, "Keep open": true }]),
    ],
  ],
  [
    "Panel Headers",
    "Foundations",
    "B2 · Count Above — compare sizes with the same action and content.",
    "Use Large for featured sections, Default for standard panels, Compact for sidebars and Mini for nested groups. The action scales automatically. Large uses Compact on wide panels. Narrow panels and all other sizes use Mini.",
    "Guild overview · Dashboard · Raid details",
    {
      Size: headerSizes,
      Title: "Guild Leadership",
      Count: "6",
      Unit: "leaders",
      Action: "Edit roles",
      "Action style": ["Text link", "Primary", "Admin", "Secondary", "Destructive"],
      "Action icon": ["Chevron", "Arrow", "Cog", "Plus", "Pencil", "None"],
      "Show count": true,
      "Show action": true,
      "Show divider": true,
    },
    list(headerSizes, "Size"),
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
      PUG: true,
      Skin: frameSkins,
    },
    [
      ["Lavender · Mini", { PUG: true }],
      ...list(profiles, "Layout"),
      ["Long name", { Name: "An Exceptionally Long Character Name" }],
    ],
  ],
  [
    "Spec & Role",
    "Character",
    "Auto pairs a rounded spec with a circular role. Adjust each border independently.",
    "Display the spec first, then the assigned role. Keep tank duty separate from the talent tree. Unknown specs fall back to the class icon.",
    "Character profiles · Agenda · Roster · Seat editor",
    {
      Class: ["Druid", ...cls.filter((c) => c !== "Druid")],
      Specialization: ["Restoration"],
      Duty: ["Tank", "Main Tank", "Off Tank"],
      Size: sizes,
      Shape: ["Auto", "Rounded", "Square", "Circle"],
      "Spec skin": frameSkins,
      "Role skin": frameSkins,
      "Spec icon": true,
      "Spec name": true,
      "Show full spec names": false,
      "Spec border": true,
      "Spec shadow": false,
      "Role icon": true,
      "Role label": true,
      "Role border": true,
      "Role shadow": false,
      "Show dot": true,
      Tooltip: true,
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
    {
      Guild: "KDEN",
      Size: sizes,
      Skin: frameSkins,
      Shape: shapes,
      Shadow: false,
      Tooltip: true,
      Icon: true,
      Link: true,
      Realm: true,
      Membership: false,
    },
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
  [
    "Iconography",
    "Foundations",
    "Inspect the approved SVG icons at each size.",
    "Use the center guides to check alignment. Question marks have a minimum size for readability. Class, spec and role artwork stays separate.",
    "Buttons · Status badges · Panel actions",
    { Size: scale, Guides: false },
    list(scale, "Size"),
  ],
  [
    "WoW Icon & Frame",
    "Character",
    "Try a frame on any asset. The comparisons below follow your selection.",
    "Auto keeps role medallions circular and other artwork rounded. Overlay sizes are capped to keep the main icon visible. Use the asset library to switch examples.",
    "Character identity · Raid seats · Player details",
    {
      Type: Object.keys(assets),
      Asset: cls,
      Size: Object.keys(steps),
      Skin: frameSkins,
      Shape: ["Auto", "Square", "Rounded", "Circle"],
      Overlay: ["None", "Role", "Spec", "Class"],
      Secondary: ["Tank"],
      Corner: ["Bottom right", "Bottom left", "Top right", "Top left"],
      "Overlay size": ["Auto", "12", "16", "20", "24"],
      Shadow: true,
      Tooltip: true,
    },
    frameExamples,
  ],
];
const extra = `#sample .wowFrame{position:relative;display:inline-flex;flex:none;border-radius:var(--r);box-shadow:var(--shade);margin:3px}
#sample .wowFrame:has(.overlay){margin:7px}
#sample .plate,#sample .overlay{display:block;overflow:hidden;position:relative;line-height:0;border-radius:var(--r)}
#sample .wowFrame img{display:block;border-radius:0}
.plate:after{content:'';position:absolute;inset:0;box-shadow:inset 0 0 0 var(--rim) var(--edge);border-radius:inherit}
.skin2:after{box-shadow:inset 0 0 0 1px #08060e,inset 0 0 6px 2px #090610b0}
.skin5:after{box-shadow:inset 0 0 0 1px #f6d493,inset 0 0 0 3px #2c1a14,inset 0 0 0 4px #aa7848}
#sample .overlay{position:absolute;box-shadow:0 0 0 2px #130e19;background:#130e19}
.framedDemo{display:grid;justify-items:center;text-align:center;gap:9px;font-weight:600}
.framedDemo p{font:12px system-ui;margin:3px;color:#b9a5cc}
.nameRow{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
#sample .tag.pug{height:20px;align-items:center;--font:11px;--bp:2px 6px;--badgeLine:14px;--lineBox:14px;letter-spacing:0;font-size:11px;white-space:nowrap;flex:none;cursor:help}
#sample .who .wowFrame:not(:has(.overlay)){margin:0}#sample .who.identity{gap:var(--gap)}#sample .who.identity .nameRow{gap:6px}
#sample svg{display:block;flex:none}
#sample .ink{display:grid;align-items:center;min-width:0;min-height:var(--lineBox);line-height:var(--lineBox)}
#sample .ink>span{text-box:trim-both cap alphabetic;overflow-wrap:anywhere}
#sample .control{--lineBox:var(--buttonLine)}
#sample .tag{--lineBox:var(--badgeLine)}
#sample .control svg{width:var(--buttonIcon);height:var(--buttonIcon)}
#sample .tag svg{width:var(--badgeIcon);height:var(--badgeIcon)}
#sample .control,#sample .tag,#sample .act,.tool,.phTitle,.ph{display:inline-flex;align-items:center;gap:6px;line-height:1.2;font-weight:600}
#sample .control{padding:var(--pad);min-height:var(--ht);justify-content:center}
#sample .tag{font-size:var(--font);padding:var(--bp);border-radius:99px;gap:4px}
.panel{width:100%;background:linear-gradient(110deg,#1c1624,#15111c);border:1px solid #433451;border-radius:13px;padding:20px}
.ph{width:100%;justify-content:space-between;flex-wrap:wrap;gap:12px;border-bottom:1px solid var(--line);padding-bottom:14px}
.phTitle,.tool{gap:10px;flex-wrap:wrap;min-width:0}
#sample .ph h2{font-size:24px;font-weight:400}
.num{font:600 13px/1.3 var(--font-body);color:#cfbae5}
.p0 .num{padding:2px 8px;border-radius:20px;background:#392a49;border:1px solid #604671}
#sample .act{background:#291e36;color:#dec3ff;font-size:13px;border:1px solid #594369;padding:8px 11px;min-height:32px}
.countAbove .ph{display:grid;gap:5px;grid-template-columns:minmax(0,1fr)}
.aboveRow{display:flex;align-items:center;justify-content:space-between;gap:6px 12px;flex-wrap:wrap}
.aboveRow .num{font-weight:400;color:#b6a6c7}
#sample .aboveRow .control{margin-left:auto;font-size:var(--meta);max-width:100%}
#sample .aboveRow button.control{font-size:var(--sz)}
@media(max-width:460px){#sample .aboveRow button.control{--ht:26px;--pad:4px 8px;--buttonLine:14px;--buttonIcon:14px;font-size:12px}}
#sample .aboveRow a.control{padding:0;min-height:24px;gap:3px}
#sample .countAbove .ph{gap:var(--space);border-bottom-width:var(--rule);padding-bottom:calc(12 * var(--rule))}
#sample .countAbove .ph h2{font-size:var(--title);line-height:1.18}
#sample .countAbove .num{font-size:var(--meta)}
#sample .aboveRow .ink{min-width:0;overflow-wrap:anywhere}
.p1 .phTitle{display:grid;gap:4px}.p1 .num{font-weight:400;color:#b6a6c7}
#sample :is(.p1,.p3) .act{background:none;border:0;padding:4px 0}
.p2 .num{font:24px Georgia;color:var(--gold);border-right:1px solid #574263;padding-right:12px}
#sample .p2 .act{background:#33271f;border-color:#815f3b;color:#f7cf94}
.p3 .phTitle{border-left:3px solid var(--gold);padding-left:12px}.p3 .num:before{content:"("}.p3 .num:after{content:")"}
.p4 .ph{border:none;padding:0}.p4 .tool{margin-left:auto}.p4 .num{font-weight:400}
#sample .p4 .act{background:#503369;border-color:#78589b}
.strip{display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap;width:100%}.strip span{display:grid;place-items:center;min-width:26px;height:30px}
.guides span{background:linear-gradient(transparent 48%,#efbd7955 48% 52%,transparent 52%);outline:1px dashed #664979}
.strip small{width:100%;text-align:center}
@media(max-width:460px){.panel{padding:13px}#sample .ph h2{font-size:20px}.ph{gap:8px}.phTitle{gap:6px}#sample .act{font-size:12px;padding:6px 8px}}

html,body{background:transparent;min-height:0}body{margin:0;padding:14px;display:grid;place-items:center;min-height:100vh;overflow-wrap:anywhere}#sample{width:100%;display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:8px;font-size:var(--sz)}
#sample img{vertical-align:middle;border-radius:5px;object-fit:cover;flex:none}#sample button,#sample a{width:auto;max-width:100%;white-space:normal;font-size:inherit}#sample button:disabled{opacity:.45}#sample .danger{background:#522532;border-color:#b85666;color:#ffd2db}#sample .secondary{background:#251e2d;border-color:#604d6e}#sample .tag{color:var(--tone);background:color-mix(in srgb,var(--tone) 10%,#16111e);border:1px solid color-mix(in srgb,var(--tone) 42%,transparent);border-radius:7px;padding:.23em .7em;font-weight:600}
#sample .who,#sample .pair{display:flex;align-items:center;gap:8px;min-width:0;max-width:100%}.who div{min-width:0}#sample .pair .wowFrame{margin:0}#sample .pair{gap:6px}#sample .duo{display:flex;align-items:center;justify-content:center;gap:7px;max-width:100%;flex-wrap:wrap}
#sample .specDot{width:3px;height:3px;flex:none;background:#cbbad9;border-radius:50%}
#sample .duo.stacked{flex-direction:column;gap:6px}#sample .duo.stacked .specDot{display:none}.who p{font-size:13px;margin:2px 0;color:#bdaecd}#sample .tip{display:inline-flex;align-items:center;gap:4px}
#sample .tip button{width:28px;height:28px;display:grid;place-items:center;min-height:0;background:none;padding:0;border:none;color:#dfc9fa;cursor:help}
#sample .tip button:hover{color:#ffe1a6}
.hint{position:fixed;z-index:4;width:max-content;max-width:min(245px,calc(100vw - 20px));padding:10px 12px;background:#2a2037;color:#f4eafa;border:1px solid #614d77;border-radius:9px;box-shadow:0 6px 22px #090410aa;font:400 13px/1.45 var(--font-body)}
.hint[hidden]{display:none}
.hint{overflow-wrap:anywhere}
#sample .tip .textTip{width:auto;border-radius:0;border-bottom:1px dotted #c3a2dd}
.tipPointer{position:absolute;width:14px;height:7px;bottom:-7px;transform:translateX(-50%);background:#614d77;clip-path:polygon(0 0,100% 0,50% 100%)}
.tipPointer:after{content:"";position:absolute;inset:0;background:#2a2037;clip-path:polygon(9% 0,91% 0,50% 82%)}
.below .tipPointer{bottom:auto;top:-7px;transform:translateX(-50%) rotate(180deg)}
#sample .line{width:100%;flex-wrap:wrap;border-bottom:1px solid var(--line);padding-bottom:12px}#sample h2{margin:0}#sample .clocks{width:100%;display:flex;flex-wrap:wrap;gap:16px;margin:0}#sample .clocks>div{flex:1 1 215px;min-width:0}#sample .clocks small{display:block}#sample .clocks time{white-space:normal}
`;
function specDisplayName(v, full) {
  if (!v) return "Unknown spec";
  if (!full && v.spec === "Shadow Magic") return "Shadow";
  if (!full && v.spec === "Feral Combat") return "Feral";
  return v.label;
}
function render(i, c) {
  const n = dims(c.Size),
    picture = icon("/class-icons/" + (c.Class || "").toLowerCase() + ".jpg", n),
    guild = "&lt;" + esc(c.Guild) + "&gt;",
    link = (t) => (c.Link ? '<a href="#preview" style="color:inherit">' + t + "</a>" : t);
  if (i === 0) {
    const text =
      (["Cog", "Plus", "Pencil"].includes(c.Icon) ? glyph(c.Icon, px(c)) : "") +
      '<span class="ink"><span>' +
      esc(c.Label) +
      "</span></span>" +
      (["Arrow", "Chevron"].includes(c.Icon) ? glyph(c.Icon, px(c)) : "");
    return c.Style === "Text link"
      ? '<a class="control" ' +
          (c.Disabled ? 'aria-disabled="true" style="opacity:.45"' : 'href="#preview"') +
          ">" +
          text +
          "</a>"
      : '<button class="button control ' +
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
    const pug = t === "PUG";
    return (
      "<span " +
      (pug ? 'class="tag pug" data-note="Pick-up group player" tabindex="0"' : 'class="tag"') +
      ' style="--tone:' +
      (pug ? "#d5b0fe" : ["#90dfbb", "#ff999f", "#f3c780", "#99caff", "#d5b0fe", "#c1bace"][k]) +
      '">' +
      (c.Icon && !pug
        ? glyph(["Check", "Close", "Clock", "Diamond", "Spark", "Circle"][k], px(c, true))
        : "") +
      '<span class="ink"><span>' +
      t +
      "</span></span></span>"
    );
  }
  if (i === 2) {
    const k = c.Trigger,
      help = k.includes("question");
    const art =
      k === "Spec icon"
        ? icon("/role-icons/Restoration.jpg", 22)
        : k === "Role icon"
          ? icon("/role-icons/Tank.svg", 22)
          : k === "Text label"
            ? "Off Tank"
            : glyph(k === "Settings icon" ? "Cog" : k === "Plain question" ? "Question" : "Help", 20);
    const message =
      {
        "Settings icon": "Guild settings",
        "Spec icon": "Restoration",
        "Role icon": "Tank",
        "Text label": "Supports the main tank and picks up additional enemies.",
      }[k] || c.Help;
    return (
      '<div class="tip">' +
      (help ? "<span>" + esc(c.Label) + "</span>" : "") +
      '<button class="' +
      (k === "Text label" ? "textTip" : "") +
      '" aria-label="' +
      esc(help ? "About " + c.Label : k === "Text label" ? "Off Tank" : message) +
      '" data-tip="' +
      esc(message) +
      '">' +
      art +
      "</button></div>"
    );
  }
  if (i === 3) return panel(c);
  if (i === 8) {
    const marks = [...Object.keys(paths), "Question", "Help"],
      strip = (title, icons) =>
        '<div class="strip ' +
        (c.Guides ? "guides" : "") +
        '"><small>' +
        title +
        "</small>" +
        icons.map((v, j) => '<span title="' + marks[j] + '">' + v + "</span>").join("") +
        "</div>";
    return strip(
      c.Size + " · " + px(c) + "px SVG",
      marks.map((k) => glyph(k, px(c))),
    );
  }
  if (i === 9) return drawFrame(c);
  if (i === 4) {
    let j = profiles.indexOf(c.Layout);
    return (
      '<div class="who identity" style="--gap:' +
      [6, 7, 8, 10, 12][j] +
      'px">' +
      (c["Class icon"]
        ? framed({
            ...c,
            Type: "Class",
            Asset: c.Class,
            Shape: c.Shape || "Auto",
            Size: ["Micro", "Compact", "Default", "Large", "Hero"][j],
          })
        : "") +
      "<div>" +
      (c["Show guild"] && j > 0 ? "<small>" + guild + "</small><br>" : "") +
      '<div class="nameRow"><strong style="color:' +
      (c["Class color"] ? palette[c.Class] : "inherit") +
      ";font-size:" +
      [14, 15, 17, 19, 27][j] +
      'px">' +
      link(esc(c.Name)) +
      "</strong>" +
      (c.PUG ? render(1, { Status: "PUG", Size: "Mini" }) : "") +
      "</div>" +
      (j > 2 ? "<p>Level 60 · " + c.Class + " · Alliance · PvP</p>" : "") +
      "</div></div>"
    );
  }
  if (i === 5) {
    if (c.Specialization === "None") return '<span style="color:#b9a5cc">—</span>';
    const v = variants.find((v) => v.cls === c.Class && v.label === c.Specialization),
      role = v?.role === "Tank" ? c.Duty : v?.role || c["Fallback role"] || "DPS",
      group = v?.group || (role === "DPS" ? "Melee" : role);
    const tile = (Type, Asset) => {
      const k = Type === "Role" ? "Role" : "Spec";
      return framed({
        ...c,
        Type,
        Asset,
        Shape: c.Shape,
        Skin: c[k + " border"] ? c[k + " skin"] : "Bare",
        Shadow: c[k + " shadow"],
        Size: { Compact: "Micro", Default: "Mini", Large: "Default" }[c.Size],
      });
    };
    const a =
        (c["Spec icon"] ? (v ? tile("Spec", v.cls + " · " + v.label) : tile("Class", c.Class)) : "") +
        (c["Spec name"] ? esc(specDisplayName(v, c["Show full spec names"])) : ""),
      b = (c["Role icon"] ? tile("Role", group) : "") + (c["Role label"] ? role : "");
    return a || b
      ? '<span class="duo">' +
          [a, b]
            .filter(Boolean)
            .map((t) => '<span class="pair">' + t + "</span>")
            .join(c["Show dot"] ? '<i class="specDot" aria-hidden="true"></i>' : "") +
          "</span>"
      : "All elements hidden";
  }
  if (i === 6)
    return (
      '<div class="who">' +
      (c.Icon
        ? framed({
            ...c,
            Type: "Guild",
            Asset: "KDEN",
            Size: { Compact: "Compact", Default: "Default", Large: "Large" }[c.Size],
          })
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
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape")
    $("frame").contentDocument?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
});
let tooltipId = 0;
function attachTooltip(target, text, { side = "above", open = false, anchor = target, toggle = false } = {}) {
  const doc = target.ownerDocument,
    win = doc.defaultView;
  const tip = doc.createElement("div"),
    pointer = doc.createElement("span");
  tip.id = "helper-" + ++tooltipId;
  tip.className = "hint";
  tip.role = "tooltip";
  tip.hidden = true;
  const content = doc.createElement("div");
  content.textContent = text;
  tip.append(content);
  pointer.className = "tipPointer";
  tip.append(pointer);
  doc.body.append(tip);
  const prev = target.getAttribute("aria-describedby");
  target.setAttribute("aria-describedby", [prev, tip.id].filter(Boolean).join(" "));
  const ac = new AbortController(),
    on = (el, k, fn) => el.addEventListener(k, fn, { signal: ac.signal, capture: true });
  let timer,
    hover = false,
    focus = false,
    pin = open;
  function place() {
    if (tip.hidden) return;
    const r = anchor.getBoundingClientRect(),
      x = r.left + r.width / 2,
      vw = doc.documentElement.clientWidth,
      vh = win.innerHeight;
    const gap = 14,
      above = r.top - gap - 6,
      below = vh - r.bottom - gap - 6;
    const down =
      side === "below"
        ? below >= tip.scrollHeight + 2 || below >= above
        : above < tip.scrollHeight + 2 && below > above;
    content.style.maxHeight = Math.max(18, (down ? below : above) - 22) + "px";
    content.style.overflow = "auto";
    const w = tip.getBoundingClientRect().width;
    tip.style.left = Math.max(8, Math.min(x - w / 2, vw - w - 8)) + "px";
    tip.style.top = (down ? r.bottom + gap : r.top - gap - tip.getBoundingClientRect().height) + "px";
    tip.classList.toggle("below", down);
    pointer.style.left = x - tip.getBoundingClientRect().left - tip.clientLeft + "px";
  }
  function sync() {
    clearTimeout(timer);
    tip.hidden = !(pin || focus || hover);
    place();
  }
  function close() {
    pin = hover = focus = false;
    sync();
  }
  for (const el of [target, tip]) {
    on(el, "pointerenter", (e) => {
      if (e.target === el && e.pointerType === "mouse") {
        hover = true;
        sync();
      }
    });
    on(el, "pointerleave", (e) => {
      if (e.target === el && e.pointerType === "mouse") {
        hover = false;
        timer = setTimeout(sync, 160);
      }
    });
  }
  on(target, "focus", () => {
    focus = target.matches(":focus-visible");
    sync();
  });
  on(target, "blur", close);
  if (toggle)
    on(target, "click", () => {
      pin = !pin;
      hover = focus = false;
      sync();
    });
  on(doc, "pointerdown", (e) => {
    if (!target.contains(e.target) && !tip.contains(e.target)) close();
  });
  on(doc, "keydown", (e) => {
    if (e.key === "Escape") close();
  });
  on(win, "resize", place);
  on(win, "scroll", place);
  const observer = new ResizeObserver(place);
  observer.observe(anchor);
  observer.observe(tip);
  sync();
  return () => {
    clearTimeout(timer);
    ac.abort();
    observer.disconnect();
    tip.remove();
    if (prev) target.setAttribute("aria-describedby", prev);
    else target.removeAttribute("aria-describedby");
  };
}
function attachTip(f, c) {
  const button = f.contentDocument.querySelector("[data-tip]");
  if (button)
    attachTooltip(button, button.dataset.tip, {
      side: c.Placement.toLowerCase(),
      open: c["Keep open"],
      toggle: true,
      anchor: button.querySelector("svg,img") || button,
    });
}
function mount(f, c) {
  const id = index;
  f.setAttribute("sandbox", "allow-same-origin");
  f.onload = () => {
    f.contentDocument?.addEventListener("click", (e) => {
      if (e.target.closest("a")) e.preventDefault();
    });
    if ([4, 5, 6, 9].includes(id)) {
      const doc = f.contentDocument;
      const adjust = () => {
        const height = doc.querySelector("#sample")?.offsetHeight || 0;
        if (height + 32 > f.clientHeight) f.style.height = height + 32 + "px";
      };
      adjust();
      f.contentWindow.onresize = adjust;
    }
    if (id === 5) {
      const doc = f.contentDocument,
        duo = doc.querySelector(".duo");
      if (duo) {
        const fit = () => {
          duo.classList.remove("stacked");
          const pairs = duo.querySelectorAll(".pair");
          if (pairs.length === 2 && pairs[1].offsetTop >= pairs[0].offsetTop + pairs[0].offsetHeight)
            duo.classList.add("stacked");
        };
        fit();
        f.contentWindow.onresize = fit;
      }
    }
    if (id === 2) attachTip(f, c);
    for (const el of f.contentDocument.querySelectorAll("[data-note]"))
      attachTooltip(el, el.dataset.note, { toggle: true });
  };
  const body = render(index, c),
    q = Math.max(0, scale.indexOf(index === 3 ? actionSize[c.Size] : c.Size));
  f.srcdoc =
    '<!doctype html><meta charset="utf-8"><style>' +
    css +
    extra +
    '</style><body><div id="sample" style="--buttonLine:' +
    [18, 16, 14, 22][q] +
    "px;--buttonIcon:" +
    [18, 16, 14, 20][q] +
    "px;--badgeIcon:" +
    [14, 14, 12, 16][q] +
    "px;--badgeLine:" +
    [16, 16, 14, 20][q] +
    "px;--pad:" +
    ["10px 14px", "7px 11px", "4px 8px", "12px 18px"][q] +
    ";--ht:" +
    [44, 34, 26, 50][q] +
    "px;--bp:" +
    ["4px 10px", "3px 8px", "2px 6px", "6px 12px"][q] +
    ";--font:" +
    [13, 12, 11, 15][q] +
    "px;--ico:" +
    dims(c.Size) +
    "px;--sz:" +
    [15, 13, 12, 18][q] +
    'px">' +
    body +
    "</div>";
  f.style.height =
    (index === 5
      ? 165
      : index === 9
        ? 210
        : index === 4
          ? f.id
            ? 190
            : { Inline: 72, Compact: 84, Standard: 102, Detailed: 118, Hero: 138 }[c.Layout]
          : index === 8
            ? 180
            : index === 3
              ? 195
              : index === 2
                ? 250
                : index === 7
                  ? 225
                  : f.id
                    ? 190
                    : 116) + "px";
}
// Change each status only after design review or rollout.
const statuses = {
  "wow-icon-frame": "Approved",
  iconography: "Approved",
  buttons: "Approved",
  badges: "Approved",
  tooltips: "Approved",
  "panel-headers": "Approved",
  "character-identity": "Approved",
  "spec-role": "Approved",
  "guild-identity": "Approved",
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
  if (index === 9) {
    defs.Asset = Object.keys(assets[settings.Type]);
    if (!defs.Asset.includes(settings.Asset)) settings.Asset = defs.Asset[0];
    if (settings.Overlay === "None") {
      delete defs.Secondary;
      delete defs.Corner;
      delete defs["Overlay size"];
    } else {
      defs.Secondary = Object.keys(assets[settings.Overlay]);
      if (!defs.Secondary.includes(settings.Secondary)) settings.Secondary = defs.Secondary[0];
    }
  }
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
          if (
            (index === 9 && ["Type", "Overlay"].includes(el.name)) ||
            (index === 5 && ["Class", "Specialization"].includes(el.name))
          ) {
            controls();
            $("fields")
              .querySelector('[name="' + el.name + '"]')
              .focus();
          }
          mount($("frame"), settings);
          if ([4, 5, 6, 9].includes(index)) refreshGallery();
          if (index === 3)
            document
              .querySelectorAll("#gallery iframe")
              .forEach((f, j) => mount(f, { ...settings, Size: headerSizes[j] }));
        }),
    );
  mount($("frame"), settings);
}
function refreshGallery() {
  assetShelf();
  document
    .querySelectorAll("#gallery iframe")
    .forEach((f, j) => mount(f, { ...settings, ...catalogs[index][6][j][1] }));
}
function choose(i) {
  index = i;
  $("gallery").style.gridTemplateColumns = i === 3 || i === 8 ? "1fr" : "";
  const [name, group, info, usage, used, defs, examples] = catalogs[i];
  $("heading").textContent = name;
  $("category").textContent = group;
  $("status").innerHTML = statusBadge(name);
  $("intro").textContent = info;
  $("usage").textContent = usage;
  $("used").textContent = used;
  settings = Object.fromEntries(Object.entries(defs).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  if (!i) settings.Style = "Admin";
  if (i === 4) {
    settings.Layout = "Standard";
    settings.PUG = false;
  }
  const url = new URL(location.href);
  url.searchParams.set("component", slug(name));
  history.replaceState(null, "", url);
  nav();
  controls();
  assetShelf();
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
