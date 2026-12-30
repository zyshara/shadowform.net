import {specLandscape,sceneSpecs} from "/character-art.js";
import { attachTooltip } from "/tooltip.js";
const { palette, variants, css, roleTiles, horizon } = JSON.parse(
  document.getElementById("registry").textContent,
);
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
const affiliationColors={PUG:'#d5b0fe',Member:'#c1bace',Officer:'#99caff','Guild Master':'#e9bd79','Raid Leader':'#f4a58c','Planner Editor':'#86d8cf'};
const affiliationGlyphs={PUG:'Guest',Member:'Member',Officer:'Crown','Guild Master':'Royal Crown','Raid Leader':'Banner','Planner Editor':'Pencil'};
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
    ...Object.keys(affiliationColors),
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
const crownPath='M4 16 2 6l6 4 4-7 4 7 6-4-2 10ZM5 20h14';
const paths={
Crown:crownPath,'Royal Crown':crownPath,
Banner:'M5 21V3m0 1c5-4 9 4 16 0l-3 5 3 5c-7 4-11-4-16 0',
Member:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a8 5 0 0 1 16 0v2Z',
Guest:'M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20v-1a7 5 0 0 1 14 0v1m3-13v6m-3-3h6',

Calendar:'M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3ZM7 3v4m10-4v4M3 10h18M7 15h2',
'Calendar Plus':'M11 21H6q-3 0-3-3V8q0-3 3-3h12q3 0 3 3v3M7 3v4m10-4v4M3 10h18m-4 4v7m-3.5-3.5h7',
Users:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20v-1a7 5 0 0 1 14 0v1m0-16a4 4 0 0 1 0 8m2 2q4 1 4 6',
User:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 20c0-8 16-8 16 0',
Search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
Trophy:'M6 4h12v4c0 9-12 9-12 0ZM6 6H2q0 6 6 6m10-6h4q0 6-6 6m-4 3v4m-4 2h8m-6 0 2-2 2 2',
Chest:'M3 19V9q0-4 4-4h10q4 0 4 4v10ZM3 11h7m4 0h7M10 10h4v4h-4ZM7 6v4m10-4v4M7 12v6m10-6v6',
Hourglass:'M5 3h14M5 21h14M7 3v3q0 3 5 6 5-3 5-6V3M7 21v-3q0-3 5-6 5 3 5 6v3M10 18h4',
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
      '" viewBox="0 0 24 24" aria-hidden="true" fill="'+(k==="Royal Crown"?"currentColor":"none")+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' +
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
    (c["Banner image"] ? '<div class="panelArt" aria-hidden="true">'+horizon+'</div>' : "") +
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
      "Banner image": false,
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
      Skin: ["Silver", ...frameSkins.filter(s => s !== "Silver")],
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
    "Compare shared and separate calendars for local and server time.",
    "Shared uses the local date and shows a different server date beside its time. Separate tiles follow each clock.",
    "Guild history · Raid details · Scheduling · Planner",
    {
      Display: [...mode, "Custom"],
      Timezone: zones,
      "Custom zone": ["Pacific/Honolulu", "Europe/London", "Asia/Tokyo"],
      Size: ["Compact", "Mini", "Default", "Large"],
      Calendar: ["Rectangle", "Square", "Off"],
      Tiles: ["Shared", "One per clock", "Split on different dates"],
      Treatment: ["Compact stacked", "Minimal"],
      Layout: ["Stacked", "Horizontal"],
      Format: ["Compact", "Full"],
      "Accent bars": true,
      "Relative time": true,
      "Cross midnight": true,
    },
    [
      ["Compact stacked", { Treatment: "Compact stacked" }],
      ["Minimal", { Treatment: "Minimal" }],
      [
        "One per clock",
        { Tiles: "One per clock", Display: mode[0], Calendar: "Rectangle", Layout: "Horizontal" },
      ],
      [
        "Split across midnight",
        {
          Tiles: "Split on different dates",
          Display: mode[0],
          Calendar: "Square",
          Timezone: "Pacific",
          "Cross midnight": true,
        },
      ],
      ["Midnight crossover", { Display: mode[0], Timezone: "Pacific", "Cross midnight": true }],
      ["Horizontal", { Layout: "Horizontal" }],
      ["Without tile", { Calendar: "Off" }],
    ],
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
const extra = `#sample .identityLink{text-decoration:none;text-underline-offset:.18em;text-decoration-thickness:1px}#sample .identityLink:is(:hover,:focus-visible){text-decoration-line:underline}
#sample .wowFrame{position:relative;display:inline-flex;flex:none;border-radius:var(--r);box-shadow:var(--shade);margin:3px}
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
#sample .act{background:#291e36;color:#dec3ff;font-size:13px;border:1px solid #594369;padding:8px 11px;min-height:32px}
.countAbove:has(.panelArt){isolation:isolate;position:relative;overflow:hidden}
.panelArt,.panelArt svg,.panelArt:after{position:absolute;inset:0;width:100%;height:100%;z-index:-1}
.panelArt:after{content:"";background:linear-gradient(90deg,#110c1af7,#171022cf 45%,#1b12266b)}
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
  if(i===backgroundId)return sceneStudy(c);
  if (i === emptyId) return '<div class="p2 blankExample">'+panelSurface(emptyState(c))+'</div>';
  if (i >= 11) return phaseRender(i, c);
  if (i === 10) return roster(c);
  const n = dims(c.Size),
    picture = icon("/class-icons/" + (c.Class || "").toLowerCase() + ".jpg", n),
    guild = "&lt;" + esc(c.Guild) + "&gt;",
    link = (t) =>
      c.Link ? '<a class="identityLink" href="#preview" style="color:inherit">' + t + "</a>" : t;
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
      (affiliationColors[t] || ["#90dfbb", "#ff999f", "#f3c780", "#99caff", "#d5b0fe", "#c1bace"][k]) +
      '">' +
      (c.Icon
        ? glyph(affiliationGlyphs[t] || ["Check", "Close", "Clock", "Diamond", "Spark", "Circle"][k], px(c, true))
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
  return (
    '<div class="p2">' +
    clockGroup(c, new Date(c["Cross midnight"] ? "2027-01-03T06:30:00Z" : "2027-01-03T02:30:00Z")) +
    "</div>"
  );
}
catalogs.push([
  "Roster Panel",
  "Raids",
  "Phase 2 · Compare a published roster with recorded attendance.",
  "Review how character identity, spec, role and status fit together at each width. Preview actions are illustrative.",
  "Raid details · Historical raids",
  {
    View: ["Upcoming", "Attendance"],
    Size: ["Mini", "Compact"],
    Editor: true,
    Guild: true,
    PUG: true,
    Icons: true,
    Dense: false,
    "Show full spec names": false,
  },
  [
    ["Member view", { Editor: false }],
    ["Officer view", { Editor: true }],
    ["Attendance", { View: "Attendance" }],
    ["Compact rows", { Dense: true, Guild: false }],
  ],
]);
function roster(c) {
  const part = (i, opts) =>
    render(i, {
      ...Object.fromEntries(Object.entries(catalogs[i][5]).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])),
      ...opts,
    });
  const history = c.View === "Attendance";
  const people = [
    ["Known Pumper", "Warrior", "Protection", "Confirmed", "Present", "Off Tank"],
    ["Shoots Braddah", "Druid", "Restoration", "Pending", "Late"],
    ["Occultist Zyshara", "Priest", "Shadow Magic", "Confirmed", "Present"],
    ["Jordy Taylor", "Mage", "Unknown", "Benched", "Absent"],
  ];
  const row = (items) =>
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">' +
    items +
    "</div>";
  return (
    '<div style="width:100%;min-width:0;padding:14px;background:#18141f;border:1px solid #42364f;border-radius:12px;--ico:17px;--sz:13px">' +
    (c.Guild ? part(6, { Size: "Compact", Realm: false }) : "") +
    part(3, {
      Size: "Compact",
      Title: history ? "Raid Attendance" : "Raid Roster",
      Count: "4",
      Unit: "players",
      Action: "Edit roster",
      "Action style": "Admin",
      "Show action": c.Editor,
      "Show divider": false,
    }) +
    people
      .map(
        ([Name, Class, Specialization, status, attendance, duty], i) =>
          '<div style="padding:' +
          (c.Dense ? 8 : 14) +
          'px 0;border-top:1px solid #362c41">' +
          row(
            '<div style="display:grid;gap:6px">' +
              part(4, { Name, Class, Layout: "Inline", "Show guild": false, PUG: c.PUG && i === 3 }) +
              part(5, {
                Class,
                Specialization,
                Size: "Compact",
                Duty: duty || "Tank",
                "Show full spec names": c["Show full spec names"],
              }) +
              "</div>" +
              part(1, { Status: history ? attendance : status, Icon: c.Icons }),
          ) +
          "</div>",
      )
      .join("") +
    "</div>"
  );
}
const raids2 = ["Hyjal Summit", "Barrow Deeps", "Onyxia"],
  states2 = [
    "Sign Up",
    "Signed Up",
    "Confirm Spot",
    "Confirmed",
    "Benched",
    "Tentative",
    "Late",
    "Absent",
    "Signups closed",
    "Cancelled",
  ],
  attendance2 = ["Present", "Late", "Absent", "Excused", "Unmarked"];
const phaseEntry = (name, desc, usage, where, defs, examples) =>
  catalogs.push([
    name,
    ["Panel", "Calendar Tile", "Time", "Relative Time", "Notifications"].includes(name) ? "Foundations" : "Raids",
    desc,
    usage,
    where,
    defs,
    examples,
  ]);
const who2 = ["Shadow Priest", "Feral Bear", "Feral Cat", "Unknown spec"],
  raidFields = { Raid: raids2, Title: "", Guild: true, Emoji: true },
  identityFields = { ...raidFields, "Metadata position": ["Above", "Below"] };
const panelLooks = {
  Background: {
    "Subtle Gradient": "linear-gradient(110deg,#1e1827,#15111c)",
    Solid: "#120f19",
    "Radial Glow": "radial-gradient(ellipse at 85% 0%,#2c2039 0%,#1e1728 52%,#15111c 100%)",
    Transparent: "transparent",
  },
  Shadow: {
    Soft: "0 3px 9px -3px #050309aa",
    None: "none",
    Elevated: "0 6px 14px -4px #030107eb,0 0 10px #9464c425",
    Inset: "inset 0 3px 10px #040208aa",
  },
  Border: { Subtle: "#433451", None: "none", Lavender: "#8f73ae", Gold: "#766044" },
};
const panelPresets = {
  Standard: { Background: "Subtle Gradient", Shadow: "Soft", Border: "Subtle" },
  Inset: { Background: "Solid", Shadow: "Inset", Border: "Subtle" },
  Elevated: { Background: "Subtle Gradient", Shadow: "Elevated", Border: "Lavender" },
  Featured: { Background: "Radial Glow", Shadow: "Soft", Border: "Gold" },
  Quiet: { Background: "Transparent", Shadow: "None", Border: "None" },
};
function panelFinish(c) {
  return (
    "background:" +
    panelLooks.Background[c.Background] +
    ";box-shadow:" +
    panelLooks.Shadow[c.Shadow] +
    ";border:" +
    (c.Border === "None" ? "none" : "1px solid " + panelLooks.Border[c.Border])
  );
}
function syncPanel(key) {
  if (key === "Preset") Object.assign(settings, panelPresets[settings.Preset]);
  else if (key in panelLooks)
    settings.Preset =
      Object.keys(panelPresets).find((name) =>
        Object.keys(panelLooks).every((k) => panelPresets[name][k] === settings[k]),
      ) || "Custom";
  else return;
  for (const k of ["Preset", ...Object.keys(panelLooks)])
    $("fields").querySelector('[name="' + k + '"]').value = settings[k];
}
phaseEntry(
  "Panel",
  "Choose a preset, then adjust the background, shadow and border independently.",
  "Use Standard for most panels, Inset for nested content and Elevated for floating controls. Reserve Featured for a highlight. Quiet groups content without a visible frame.",
  "Dashboard · Guilds · Characters · Raid details",
  {
    Preset: [...Object.keys(panelPresets), "Custom"],
    ...Object.fromEntries(Object.entries(panelLooks).map(([key, map]) => [key, Object.keys(map)])),
    Padding: ["Default", "Compact", "Roomy"],
    Header: true,
    Count: true,
    Action: true,
    Divider: true,
    Empty: false,
    Title: "Guild Leadership",
  },
  [...Object.entries(panelPresets), ["Headerless", { Header: false }], ["Empty", { Empty: true }]],
);

phaseEntry(
  "Raid Identity",
  "Pair a run title with its instance, size and guild.",
  "Keep the raid emoji attached to the title. Hide guild context inside a guild page.",
  "Dashboard · Raid masthead · History",
  identityFields,
  [
    ...list(raids2, "Raid"),
    ["Metadata below", { "Metadata position": "Below" }],
    ["Within a guild", { Guild: false }],
    ["Long title", { Title: "Malama da ʻāina · Tuesday night progression group" }],
  ],
);
phaseEntry(
  "Raid Status & Attendance",
  "Separate signup actions from attendance records.",
  "Show an action when the player has a next step. Use a badge for a recorded outcome.",
  "Agenda · Your Spot · Raid history",
  {
    Stage: ["Upcoming", "Historical"],
    Signup: states2,
    Attendance: attendance2,
    Icons: true,
    Size: ["Compact", "Mini"],
  },
  [
    ...states2.map((Signup) => [Signup, { Stage: "Upcoming", Signup }]),
    ...attendance2.map((Attendance) => [Attendance, { Stage: "Historical", Attendance }]),
  ],
);
phaseEntry(
  "Signup & Roster Cards",
  "Compare offered specs with an assigned role or recorded attendance.",
  "Keep signup choices visible until placement. Show only the assigned spec on historical records.",
  "Planner · Signups · Attendance",
  {
    View: ["Signup", "Placed", "Historical"],
    Player: who2,
    "Second spec": true,
    PUG: false,
    Name: "",
    Attendance: attendance2,
    "Show full spec names": false,
  },
  [
    ["One choice", { View: "Signup", "Second spec": false }],
    ["Two choices", { View: "Signup", "Second spec": true }],
    ["Tank duty", { Player: "Feral Bear", View: "Placed" }],
    ["Melee", { Player: "Feral Cat", View: "Placed" }],
    ["Manual guest", { View: "Historical", Player: "Unknown spec", PUG: true }],
  ],
);
phaseEntry(
  "Composition Breakdown",
  "Compare filled seats with suggested roles.",
  "Recommendations guide planning. A third healer is allowed. Bench players stay outside the active total.",
  "Planner · Raid roster",
  {
    Raid: raids2,
    Fill: ["Partial", "Empty", "Full", "Extra healer"],
    Recommendations: true,
    "Split DPS": false,
  },
  [...list(raids2, "Raid"), ...list(["Empty", "Full", "Extra healer"], "Fill")],
);
const ticketFields = {
  Shape: ["Rectangle", "Square"],
  Display: [mode[2], mode[1], "Custom", mode[0]],
  "Custom zone": [
    "Pacific/Honolulu",
    "America/New_York",
    "Europe/London",
    "Asia/Tokyo",
    "Australia/Sydney",
    "UTC",
  ],
};
const timeColors = {
  Gold: ["#d6ac72", "#efc282"],
  Lavender: ["#997bb7", "#d8beff"],
  Teal: ["#58afa8", "#93e2d7"],
};
function clockGroup(c, instant) {
  const server = c.Display === "Server only",
    both = c.Display === "Server and local",
    custom = c.Display === "Custom";
  const zoneName = custom ? c["Custom zone"] : zone[zones.indexOf(c.Timezone)];
  const primary = server ? "America/Chicago" : zoneName;
  const day = (d, tz) =>
    new Date(d.toLocaleDateString("sv-SE", { timeZone: tz, dateStyle: "short" }) + "T12:00:00");
  const different =
    both && localDateKey(day(instant, primary)) !== localDateKey(day(instant, "America/Chicago"));
  const below = c["Relative time"];

  const split =
    both &&
    c.Calendar !== "Off" &&
    (c.Tiles === "One per clock" || (different && c.Tiles === "Split on different dates"));
  const tileFor = (tz) =>
    c.Calendar === "Off"
      ? ""
      : calendarTile(day(instant, tz), c.TileSize || c.Size, {
          Shape: c.Calendar,
          Month: c.Calendar === "Rectangle" && c.Month !== false,
          Weekday: c.Weekday !== false,
          "Relative day": !below && c["Relative day"],
          Today: day(new Date(), tz),
        });
  const tile = tileFor(primary);
  const clock = (isServer) =>
    singleClock(
      {
        ...c,
        Countdown: below && isServer === server ? countdown(instant, primary) : "",
        Calendar: "Off",
        Layout: tile ? "Stacked" : c.Layout,
        Kind: isServer ? "Server" : custom ? "Custom" : "Local",
        Timezone: isServer ? "Server" : zoneName ? "Custom" : "Local",
        "Custom zone": zoneName,
        Label: isServer ? "Server time" : custom ? "" : "Your local time",
        "Show label": true,
        "Timezone abbreviation": true,
        "Accent bar": c["Accent bars"] === false ? "Off" : "Auto",
        "Date format":
          different && !split && isServer
            ? "Short"
            : tile
              ? "Hidden"
              : c.Format === "Full"
                ? "Full"
                : "Short",
      },
      instant,
    );
  if (split)
    return (
      '<div class="clockTiles ' +
      (c.Layout === "Horizontal" ? "sideBySide" : "") +
      '">' +
      timeGroup(tile, clock(false), c) +
      timeGroup(tileFor("America/Chicago"), clock(true), c) +
      "</div>"
    );
  return timeGroup(tile, clock(server) + (both ? clock(true) : ""), c);
}
function timeGroup(tile, clocks, c) {
  return (
    '<div class="timeGroup ' +
    (c.Treatment === "Minimal" ? "minimal" : "") +
    '">' +
    tile +
    '<div class="timeSet ' +
    (c.Layout === "Horizontal" ? "across" : "") +
    '">' +
    clocks +
    "</div></div>"
  );
}
function raidTicket(c, date, heading, action, people) {
  const times = clockGroup(
    {
      ...c,
      "Accent bars": false,
      Calendar: c.Shape,
      TileSize: c.Size,
      Size: c["Time size"],
      Layout: "Stacked",
      Timezone: "Browser",
    },
    date,
  );
  const body = '<div class="rtTop">' + heading + action + "</div>" + people;
  return (
    '<div class="agendaTicket relativeTicket control' +
    (c.Size === "Compact" ? "Mini" : "Compact") +
    '" style="--body2:' +
    { Large: 14, Default: 13, Compact: 12 }[c.Size] +
    "px;--ticketTitle:" +
    { Large: 22, Default: 19, Compact: 17 }[c.Size] +
    'px">' +
    panelSurface(
      '<div class="rtTicket"><div class="rtStub">' +
        times +
        '</div><div class="rtBody">' +
        body +
        "</div></div>",
      panelFinish(panelPresets[c.Panel]),
    ) +
    "</div>"
  );
}

const tileOptions = { Shape: ["Square", "Rectangle"], "Relative day": false, Month: true, Weekday: true };
const tileExamples = [
  ["Square", { Shape: "Square", "Relative day": false }],
  ["Rectangle", { Shape: "Rectangle", "Relative day": false }],
  ["Today", { Shape: "Square", "Relative day": true }],
  [
    "Three days away",
    {
      Shape: "Rectangle",
      "Relative day": true,
      Date: localDateKey(new Date(new Date().setDate(new Date().getDate() + 3))),
    },
  ],
];
phaseEntry(
  "Raid Agenda",
  "Review the same run across signup states.",
  "Size scales the calendar, title and spacing together. The tile and Time use the same local start. The calendar follows the selected timezone. Preview runs start today.",
  "Dashboard · Guild overview",
  {
    ...identityFields,
    "Metadata position": ["Below", "Above"],
    "Time size": ["Mini", "Compact", "Default", "Large"],
    Size: ["Large", "Default", "Compact"],
    Panel: Object.keys(panelPresets),
    Month: true,
    Weekday: true,
    ...ticketFields,
    "Relative time": true,
    Treatment: ["Compact stacked", "Minimal"],
    Signup: ["Confirm Spot", ...states2.filter((s) => s !== "Confirm Spot")],
    Alt: false,
    Stack: false,
  },
  [
    ...list(["Large", "Default", "Compact"], "Size"),
    ["Minimal", { Treatment: "Minimal" }],
    ["Square", { Shape: "Square" }],
    ["No countdown", { "Relative time": false }],
    ...list(ticketFields.Display, "Display"),
    ["Open", { Signup: "Sign Up" }],
    ["Two characters", { Signup: "Signed Up", Alt: true, Stack: false }],
    ["Needs confirmation", { Signup: "Confirm Spot" }],
    ["Benched", { Signup: "Benched" }],
    ["Cancelled", { Signup: "Cancelled" }],
    ["Three runs", { Stack: true, "Relative time": true }],
  ],
);
const alerts2 = ["Confirm spot", "Roster changed", "Spot declined", "Raid cancelled"];
phaseEntry(
  "Notifications",
  "Compare player reminders with officer alerts.",
  "Keep each message specific to one run and offer one next step.",
  "Dashboard · Raid details",
  { Notice: alerts2, Raid: raids2, Action: true },
  list(alerts2, "Notice"),
);
phaseEntry(
  "Raid History Rows",
  "Compare compact records with full run titles and attendance.",
  "Show the instance separately from the title. Include personal attendance only on character pages.",
  "Guild history · Character history",
  { ...raidFields, Guild: false, Attendance: false, Rows: ["Three", "One", "Empty"] },
  [
    ["Guild", { Guild: false, Attendance: false }],
    ["Character", { Guild: true, Attendance: true }],
    ["Single record", { Rows: "One" }],
    ["No raids", { Rows: "Empty" }],
  ],
);
function panelSurface(content, style = "") {
  return '<div class="box2" style="' + style + '">' + content + "</div>";
}
phaseEntry(
  "Calendar Tile",
  "A weekday and day of the month for compact lists.",
  "Use the same calendar day as the adjacent start time. The agenda uses your local day.",
  "Raid Agenda · Dashboard",
  { Date: localDateKey(new Date()), ...tileOptions, Size: ["Default", "Compact", "Large"] },
  [
    ...list(["Compact", "Default", "Large"], "Size"),
    ...tileExamples,
    ["Single digit", { Date: "2027-01-03" }],
    ["Month end", { Date: "2027-01-31" }],
  ],
);
const clockSizes = ["Default", "Mini", "Compact", "Large"];
phaseEntry(
  "Time",
  "One moment in a single timezone, with an optional calendar.",
  "Start with Auto layout and date format. Mini fits inline, Compact shows just the time, and larger sizes include the date unless the tile already shows it. Leave Label blank for the timezone name.",
  "Dashboard · Audit log · Notifications · Raid Time",
  {
    Size: ["Compact", "Mini", "Default", "Large"],
    Treatment: ["Compact stacked", "Minimal"],
    Layout: ["Auto", "Stacked", "Inline"],
    Calendar: ["Square", "Rectangle", "Off"],
    "Relative day": false,
    "Show label": true,
    Label: "",
    Timezone: ["Local", "Server", "Custom"],
    "Custom zone": [
      "America/Los_Angeles",
      "Pacific/Honolulu",
      "America/New_York",
      "Europe/London",
      "Asia/Tokyo",
      "Australia/Sydney",
      "UTC",
    ],
    "Date format": ["Auto", "Hidden", "Short", "Full"],
    "Timezone abbreviation": true,
    "Accent bar": ["Auto", "Lavender", "Gold", "Teal", "Off"],
  },
  [
    ["Minimal", { Treatment: "Minimal" }],
    ...list(clockSizes, "Size"),
    ["Square calendar", { Calendar: "Square", "Relative day": true }],
    ["Detailed calendar", { Calendar: "Rectangle", "Relative day": true }],
    ["Server", { Timezone: "Server" }],
    ["Next day in Tokyo", { Timezone: "Custom", "Custom zone": "Asia/Tokyo", "Date format": "Full" }],
    ["Inline deadline", { Layout: "Inline", Label: "Confirm by", "Date format": "Short" }],
    ["Time only", { "Show label": false, "Date format": "Hidden", "Accent bar": "Off", Calendar: "Off" }],
  ],
);

const sampleTime = new Date();
sampleTime.setUTCHours(23, 30, 0, 0);
function singleClock(c, instant = sampleTime) {
  const zoneName =
    c.Timezone === "Local" ? undefined : c.Timezone === "Server" ? "America/Chicago" : c["Custom zone"];
  const fmt = (d, options) => d.toLocaleString("en-US", { timeZone: zoneName, ...options });
  function dayInZone(d) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: zoneName,
      day: "numeric",
      month: "numeric",
      year: "numeric",
    }).formatToParts(d);
    const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return new Date(+values.year, +values.month - 1, +values.day, 12);
  }
  if (c.Calendar !== "Off") {
    const tile = calendarTile(dayInZone(instant), c.Size, {
      Shape: c.Calendar,
      Month: c.Calendar === "Rectangle",
      Weekday: true,
      "Relative day": c["Relative day"],
      Today: dayInZone(new Date()),
    });
    return timeGroup(
      tile,
      singleClock(
        {
          ...c,
          Calendar: "Off",
          Layout: "Stacked",
          "Date format": c["Date format"] === "Auto" ? "Hidden" : c["Date format"],
        },
        instant,
      ),
      c,
    );
  }
  const mini = c.Size === "Mini",
    inline = c.Layout === "Inline" || (c.Layout === "Auto" && mini);
  const [font, caption, gap] = {
    Mini: [12, 10, 5],
    Compact: [13, 10, 7],
    Default: [14, 11, 10],
    Large: [17, 12, 13],
  }[c.Size];
  const auto = mini || c.Size === "Compact" ? "Hidden" : c.Size === "Large" ? "Full" : "Short";
  const format = c["Date format"] === "Auto" ? auto : c["Date format"];
  const label =
    c.Label.trim() ||
    (c.Timezone === "Local"
      ? "Your local time"
      : c.Timezone === "Server"
        ? "Server time"
        : zoneName.split("/").pop().replaceAll("_", " ") + " time");
  const accent = c["Accent bar"];
  const [edge, ink] =
    timeColors[accent] ||
    timeColors[{ Server: "Lavender", Local: "Gold", Custom: "Teal" }[c.Kind || c.Timezone]];

  const date =
    format === "Hidden"
      ? ""
      : fmt(
          instant,
          format === "Full" ? { dateStyle: "full" } : { weekday: "short", month: "short", day: "numeric" },
        );
  const time = fmt(instant, {
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: c["Timezone abbreviation"] ? "short" : undefined,
  });
  return (
    '<div class="singleClock ' +
    (c.Size === "Large" ? "largeClock" : "") +
    '" style="--clock-gap:' +
    gap +
    "px;font-size:" +
    font +
    "px;--clock-color:" +
    edge +
    '"' +
    ">" +
    '<div class="clockCopy ' +
    (inline ? "horizontal " : "") +
    (accent === "Off" ? "" : "accent") +
    '">' +
    (c["Show label"]
      ? '<span class="cap2" style="font-size:' + caption + "px;color:" + ink + '">' + esc(label) + "</span>"
      : "") +
    '<time datetime="' +
    instant.toISOString() +
    '">' +
    (date ? "<span>" + date + "</span>" : "") +
    "<strong>" +
    time +
    "</strong></time>" +
    (c.Countdown || "") +
    "</div></div>"
  );
}
function localDateKey(d) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function relativeDays(delta) {
  return new Intl.RelativeTimeFormat("en-US", { numeric: "auto" })
    .format(delta, "day")
    .replace(/^./, (x) => x.toUpperCase());
}
function calendarTile(date, size = "Default", opts = {}) {
  if (!Number.isFinite(date.getTime())) return "Choose a date";
  const day = date.toLocaleDateString("en-US", { weekday: "short" });
  const [w, h, label, num] = {
    Mini: [38, 40, 9, 16],
    Default: [52, 54, 11, 21],
    Compact: [44, 46, 10, 18],
    Large: [62, 64, 12, 26],
  }[size];
  const key = localDateKey(date),
    square = opts.Shape !== "Rectangle";
  const delta = (Date.parse(key) - Date.parse(localDateKey(opts.Today || new Date()))) / 86400000;
  const relative = opts["Relative day"] ? relativeDays(delta) : "";
  const caption = relative ? '<span class="today2">' + relative + "</span>" : "";
  const month = date.toLocaleDateString("en-US", { month: "short" });
  const top = square ? day : opts.Month ? month : opts.Weekday ? day : "";
  return (
    '<div class="tileWrap2"><time class="date2" datetime="' +
    key +
    '" aria-label="' +
    date.toLocaleDateString("en-US", { dateStyle: "full" }) +
    '" style="width:' +
    w +
    "px;" +
    (square ? "padding:0;height:" : "min-height:") +
    (square ? w : Math.round(h * 1.36)) +
    "px;font-size:" +
    (label + 1) +
    'px">' +
    (top ? '<span class="cap2" style="font-size:' + label + 'px">' + top + "</span>" : "") +
    '<span class="name2" style="font-size:' +
    num +
    'px">' +
    date.getDate() +
    "</span>" +
    (!square && opts.Month && opts.Weekday ? "<span>" + day + "</span>" : "") +
    (square ? "" : caption) +
    "</time>" +
    (square ? caption : "") +
    "</div>"
  );
}

const relativeExamples = [
  "Later today",
  "One hour",
  "Final hour",
  "Final minute",
  "Tomorrow",
  "Three days",
  "In progress",
  "Ended",
];
phaseEntry(
  "Relative Time",
  "Preview a raid countdown at specific points before and after the start.",
  "Calendar days follow the selected clock. Same-day starts use hours, then minutes during the last hour. These examples use a fixed clock and a three-hour raid.",
  "Raid Time · Raid Agenda",
  { Scenario: relativeExamples },
  list(relativeExamples, "Scenario"),
);
function relativeTime(start, now = new Date(), zoneName, end = new Date(+start + 10800000)) {
  const ms = start - now;
  if (ms <= 0) return now < end ? "In progress" : "Ended";
  const dayNumber = (date) => {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: zoneName,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    }).formatToParts(date);
    const d = Object.fromEntries(parts.map((p) => [p.type, Number(p.value)]));
    return Date.UTC(d.year, d.month - 1, d.day) / 86400000;
  };
  const days = dayNumber(start) - dayNumber(now);
  if (days > 0) return days === 1 ? "Starts tomorrow" : "Starts in " + days + " days";
  if (ms < 60000) return "Starts in under a minute";
  const hours = ms >= 3600000;
  const count = hours ? Math.round(ms / 3600000) : Math.floor(ms / 60000);
  return "Starts in " + count + (hours ? " hour" : " minute") + (count === 1 ? "" : "s");
}
function relativePreview(scenario) {
  const now = new Date("2027-01-02T08:00:00Z");
  return (
    '<span class="relativeDayText">' +
    relativeTime(
      new Date(+now + [510, 60, 35, 0.5, 1440, 4320, -30, -180][relativeExamples.indexOf(scenario)] * 60000),
      now,
      "UTC",
    ) +
    "</span>"
  );
}
function countdown(start, zoneName) {
  return (
    '<span class="relativeDayText" data-start="' +
    start.toISOString() +
    '" data-zone="' +
    esc(zoneName || "") +
    '">' +
    relativeTime(start, new Date(), zoneName) +
    "</span>"
  );
}
function updateCountdowns(doc) {
  const now = new Date();
  doc.querySelectorAll("[data-start]").forEach((el) => {
    const label = relativeTime(new Date(el.dataset.start), now, el.dataset.zone || undefined);
    if (label !== el.textContent) el.textContent = label;
  });
}

const mastPages = {
  Dashboard: ["My Dashboard", "WoW Forever", "Your upcoming raids, guilds and characters."],
  Guild: ["<KDEN>", "WoW Forever · US PvP · Alliance", "Guild roster, upcoming raids and history."],
  Raid: ["🌺 Malama da ʻāina", "WoW Forever · <KDEN>", "Hyjal Summit · 20 players"],
  Character: ["Occultist Zyshara", "WoW Forever · <KDEN>", "Level 60 · Night Elf · Priest"],
  Settings: ["Account Settings", "WoW Forever", "Connected accounts and display preferences."],
};
catalogs.push([
  "Masthead",
  "Foundations",
  "Preview the page title, artwork and actions across the planner.",
  "Use a single page title. Keep secondary context in the eyebrow. Member actions are purple and management actions are gold. Buttons in this preview are illustrative.",
  "Dashboard · Guilds · Raids · Character profiles · Settings",
  {
    Page: Object.keys(mastPages),
    Size: ["Default", "Compact", "Large"],
    Artwork: ["Horizon", "Plum gradient", "Plain"],
    Alignment: ["Left", "Centered"],
    Title: "",
    "Eyebrow text": "",
    "Show eyebrow": true,
    "Show description": false,
    Description: "",
    "Show icon": true,
    Actions: ["Page default", "None", "Member", "Officer", "Mixed"],
    "Top right": ["Auto", "Single button", "Action menu", "Icon menu", "None"],
    Access: ["Member", "Editor"],
    Overlay: ["Standard", "Dark", "Light"],
  },
  [
    ["Dashboard", { Page: "Dashboard" }],
    ["Guild · member", { Page: "Guild", Access: "Member" }],
    ["Guild · editor", { Page: "Guild", Access: "Editor", "Top right": "Action menu" }],
    ["Guild · single action", { Page: "Guild", Access: "Editor", "Top right": "Single button" }],
    ["Guild · icon menu", { Page: "Guild", Access: "Editor", "Top right": "Icon menu" }],
    ["Raid · editor", { Page: "Raid", Access: "Editor" }],
    ["Character", { Page: "Character", "Show description": true }],
    ["Compact settings", { Page: "Settings", Size: "Compact", Artwork: "Plain" }],
    [
      "Long title",
      { Page: "Raid", Title: "🌙 Barrow Deeps · Saturday late-night progression", Access: "Editor" },
    ],
  ],
]);
function masthead(c) {
  const [heading, kicker, summary] = mastPages[c.Page],
    guild = c.Page === "Guild",
    char = c.Page === "Character",
    raid = c.Page === "Raid",
    compact = c.Size === "Compact";
  const editor = c.Access === "Editor",
    selected = c.Actions;
  const btn = (Label, Icon, admin = false) =>
    render(0, {
      Label,
      Icon,
      Style: admin ? "Admin" : "Primary",
      Size: compact ? "Mini" : "Compact",
      Disabled: false,
    });
  const right =
    c["Top right"] === "Auto"
      ? editor && selected === "Page default" && (guild || raid)
        ? "Action menu"
        : "None"
      : c["Top right"];
  const admin = editor && (guild || raid);
  const corner =
    right === "None"
      ? ""
      : right === "Single button"
        ? btn(admin ? (raid ? "Edit Raid" : "Guild Settings") : "Account Settings", "Cog", admin)
        : actionMenu(admin ? c.Page : "Member", right === "Icon menu", true, compact ? "Mini" : "Compact");
  let actions = "";
  if (selected === "Page default") {
    if (guild)
      actions =
        btn("View Roster", "Arrow") +
        (editor && (!corner || right === "Single button")
          ? btn("Schedule a Raid", "Arrow", true) +
            btn("Raid Planner", "Arrow", true) +
            (!corner ? btn("Guild Settings", "Cog", true) : "")
          : "");
    if (raid && editor && (!corner || right === "Single button"))
      actions =
        (!corner ? btn("Edit Raid", "Cog", true) : "") +
        btn("Duplicate raid", "None", true) +
        btn("Raid Planner", "Arrow", true);
    if (char) actions = btn("Edit Character", "Pencil", editor);
  } else {
    if (["Member", "Mixed"].includes(selected)) actions += btn("View Roster", "Arrow");
    if (["Officer", "Mixed"].includes(selected) && !admin) actions += btn("Admin Controls", "Cog", true);
    if (["Officer", "Mixed"].includes(selected) && admin && !corner)
      actions += btn("Admin Controls", "Cog", true);
  }
  const icon =
    c["Show icon"] && (guild || char)
      ? framed({
          Type: guild ? "Guild" : "Class",
          Asset: guild ? "KDEN" : "Priest",
          Size: compact ? "Default" : c.Size === "Large" ? "Hero" : "Large",
          Skin: guild ? "Silver" : "Antique Gold",
          Shape: "Rounded",
          Shadow: true,
        })
      : "";
  const backdrop = c.Artwork === "Horizon" ? horizon : "";
  const bg =
    c.Artwork === "Plum gradient"
      ? "radial-gradient(ellipse at 90% 0%,#46295e,#21172f 52%,#16111d)"
      : "#191320";
  return (
    '<div class="mastFrame">' +
    (corner ? '<div class="mastCorner">' + corner + "</div>" : "") +
    '<div class="mastPreview ' +
    c.Size +
    (c.Alignment === "Centered" ? " centered" : "") +
    '" style="background:' +
    bg +
    ";--shadeStrength:" +
    { Standard: 0.6, Dark: 0.82, Light: 0.38 }[c.Overlay] +
    '">' +
    backdrop +
    '<div class="mastContent">' +
    (c["Show eyebrow"] ? '<div class="mastKicker">' + esc(c["Eyebrow text"] || kicker) + "</div>" : "") +
    '<div class="mastHeading">' +
    icon +
    "<h1>" +
    esc(c.Title || (raid && !c["Show icon"] ? heading.slice(3) : heading)) +
    "</h1></div>" +
    (c["Show description"] ? "<p>" + esc(c.Description || summary) + "</p>" : "") +
    (actions ? '<div class="mastActions">' + actions + "</div>" : "") +
    "</div></div></div>"
  );
}
const menuSets = {
  Guild: [
    ["Schedule a Raid", "Plus"],
    ["Raid Planner", "Arrow"],
    ["Guild Settings", "Cog"],
  ],
  Raid: [
    ["Edit Raid", "Pencil"],
    ["Duplicate raid", "Plus"],
    ["Raid Planner", "Arrow"],
  ],
  Member: [
    ["My Dashboard", "Arrow"],
    ["My Characters", "Arrow"],
    ["Account Settings", "Cog"],
  ],
};
catalogs.push([
  "Action Menu",
  "Foundations",
  "Open a compact list of related actions.",
  "Keep the most frequent member action visible. Group management actions under a labeled trigger. Try Tab, arrow keys and Escape. Selections only show a preview.",
  "Guild masthead · Raid masthead",
  {
    Menu: Object.keys(menuSets),
    Trigger: ["Label and icon", "Icon only"],
    Size: ["Compact", "Mini"],
    Icons: true,
  },
  [
    ["Guild controls", { Menu: "Guild" }],
    ["Raid controls", { Menu: "Raid" }],
    ["Member shortcuts", { Menu: "Member" }],
    ["Icon only", { Trigger: "Icon only" }],
  ],
]);
function actionMenu(menu, iconOnly = false, icons = true, size = "Compact") {
  const label = menu === "Member" ? "Shortcuts" : "Admin Controls";
  const toggle = render(0, {
    Label: iconOnly ? "" : label,
    Icon: "Cog",
    Style: menu === "Member" ? "Primary" : "Admin",
    Size: size,
  })
    .replace(
      "<button ",
      '<button aria-label="' + label + '" aria-expanded="false" aria-controls="actionList" ',
    )
    .replace(
      "</button>",
      (iconOnly ? "" : '<span class="menuArrow">' + glyph("Chevron", 13) + "</span>") + "</button>",
    );
  return (
    '<div class="actionMenu' +
    (iconOnly ? " onlyIcon" : "") +
    '">' +
    toggle +
    '<div id="actionList" hidden>' +
    menuSets[menu]
      .map(([text, icon]) => '<button type="button">' + (icons ? glyph(icon, 15) : "") + text + "</button>")
      .join("") +
    "</div></div>"
  );
}
function wireMenu(frame) {
  const doc = frame.contentDocument,
    root = doc.querySelector(".actionMenu");
  if (!root) return;
  const btn = root.querySelector("button"),
    list = root.querySelector("#actionList"),
    items = [...list.querySelectorAll("button")];
  const setOpen = (open, focus = false) => {
    list.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) {
      const delta = list.getBoundingClientRect().bottom + 14 - frame.clientHeight;
      if (delta > 0) frame.style.height = frame.clientHeight + delta * 2 + "px";
    } else if (focus) btn.focus();
  };
  btn.onclick = () => setOpen(list.hidden);
  doc.addEventListener("pointerdown", (e) => {
    if (!root.contains(e.target)) setOpen(false);
  });
  doc.addEventListener("focusin", (e) => {
    if (!root.contains(e.target)) setOpen(false);
  });
  frame.contentWindow.addEventListener("blur", () => setOpen(false));
  root.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !list.hidden) {
      e.preventDefault();
      setOpen(false, true);
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    setOpen(true);
    const i = items.indexOf(doc.activeElement);
    items[
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? items.length - 1
          : e.key === "ArrowDown"
            ? (i + 1) % items.length
            : i <= 0
              ? items.length - 1
              : i - 1
    ].focus();
  });
  for (const item of items)
    item.onclick = () => {
      setOpen(false, true);
      let note = doc.querySelector(".menuResult");
      if (!note) {
        note = doc.createElement("div");
        note.className = "menuResult";
        note.setAttribute("role", "status");
        doc.querySelector("#sample").append(note);
      }
      note.textContent = item.textContent + " · Preview only";
    };
}
const phaseCss = `
.mastFrame{position:relative}
.mastCorner{position:absolute;right:16px;top:16px;z-index:2}
.mastCorner+.mastPreview .mastContent{padding-right:205px}
.mastCorner+.centered .mastContent{padding:64px 22px 22px}
.menuExample{width:100%;display:flex;justify-content:flex-end;align-items:flex-start;min-height:204px;padding:10px}
.actionMenu{position:relative;width:max-content;max-width:100%}
#sample .actionMenu>.control,#sample .mastCorner>.control{font-size:13px}
#sample .control:has(.ink>span:empty){display:grid;place-items:center;padding:0;gap:0;width:var(--ht);height:var(--ht);min-width:0}
#sample .control .ink:has(>span:empty){display:none}
#sample .control:has(.ink>span:empty) svg{display:block;margin:0;transform:none}
.menuArrow{display:flex;transform:rotate(90deg)}
[aria-expanded=true] .menuArrow{transform:rotate(-90deg)}
#actionList:not([hidden]){position:absolute;display:grid;right:0;top:calc(100% + 6px);padding:5px;width:198px;background:linear-gradient(120deg,#281f34,#181320);border:1px solid #655174;border-radius:10px;box-shadow:0 10px 22px #090610ad;z-index:5}
#sample #actionList button{display:flex;align-items:center;text-align:left;justify-content:start;gap:10px;border:0;border-radius:6px;background:none;color:#efe6fa;font:500 13px/1.3 var(--font-body);min-height:38px;padding:8px 10px}
#sample #actionList button:hover,#sample #actionList button:focus-visible{background:#443058;color:white}
#actionList svg{color:#c5a5ec}
.menuResult{width:100%;color:#dfcbea;font-size:12px;text-align:center}
@container(max-width:620px){
.mastCorner{top:10px;right:10px}
.mastCorner+.mastPreview .mastContent{padding:56px 16px 18px}
.mastCorner:has(.onlyIcon)+.mastPreview .mastContent{padding-top:48px}
}

.mastFrame{container-type:inline-size;width:100%;min-width:0}
.mastPreview{position:relative;isolation:isolate;overflow:hidden;border:1px solid #493652;border-radius:15px;--headingSize:48px;--inset:36px;--height:192px}
.mastPreview.Large{--headingSize:56px;--inset:44px;--height:244px}
.mastPreview.Compact{--headingSize:34px;--inset:23px;--height:134px}
.mastPreview>svg,.mastPreview:before{position:absolute;inset:0;width:100%;height:100%;z-index:-2}
.mastPreview:before{content:"";background:linear-gradient(90deg,#150f20f5 0%,rgba(24,14,37,var(--shadeStrength)) 50%,#1208190a);z-index:-1}
.mastPreview.centered:before{background:rgba(15,8,25,var(--shadeStrength))}
.mastContent{min-height:var(--height);display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:10px;padding:var(--inset) calc(var(--inset) + 4px)}
.mastHeading,.mastActions{display:flex;gap:10px;align-items:center;max-width:100%}
.mastContent h1{font-size:clamp(26px,7cqw,var(--headingSize));line-height:1.12;margin:0;text-wrap:balance;overflow-wrap:anywhere;min-width:0;text-shadow:0 2px 10px #140d23aa}
.mastKicker{font:700 11px/1.5 var(--font-body);color:var(--gold);text-transform:uppercase;letter-spacing:.14em}
.mastContent p{color:#dfd5ed;font-size:14px;line-height:1.5;margin:0}
.mastActions{flex-wrap:wrap;gap:8px;margin-top:6px}
#sample .mastActions .control{font-size:13px}
.centered .mastContent{align-items:center;text-align:center}
.centered .mastActions{justify-content:center}
@container(max-width:520px){
.mastContent{padding:22px 16px;gap:8px;background:#120c1e40;min-height:150px}
.Compact .mastContent{padding:16px;min-height:110px}
.Large .mastContent{padding-block:30px}
.mastKicker{font-size:10px}
.mastHeading{gap:6px}
#sample .mastActions .control{font-size:12px}
}

.clockTiles{display:flex;flex-direction:column;gap:16px;max-width:100%;justify-self:center}.clockTiles.sideBySide{flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:center;gap:16px 24px}

#sample .timeGroup{display:flex;align-items:center;gap:10px;max-width:100%;min-width:0;justify-self:center}
#sample .timeGroup>.tileWrap2{flex:0 0 auto;width:max-content;justify-items:center}
#sample .timeGroup.minimal .date2{background:transparent;border-color:transparent}
#sample .timeGroup.minimal .today2{border-color:transparent}
#sample .timeSet{display:flex;flex-direction:column;gap:10px;min-width:0}
#sample .timeSet.across{flex-direction:row;flex-wrap:wrap;gap:12px}
#sample .timeSet .singleClock{justify-self:start}
#sample .timeSet .clockCopy{gap:2px}
#sample .timeSet .clockCopy.accent{padding-left:8px}
.agendaTicket .box2{container-type:inline-size}
.rtTop{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}
.rtTop>.pile2{flex:1 1 175px}
.rtBody{display:grid;gap:10px;grid-template-columns:minmax(0,1fr);align-content:center}
.rtTicket{display:grid;grid-template-columns:minmax(214px,31%) minmax(0,1fr);gap:18px}
.rtStub{display:flex;align-items:center;min-width:0;border-right:1px dashed #675475;padding-right:14px}
.agendaTicket .rtBody .name2{font-size:var(--ticketTitle)}
#sample .agendaTicket.controlMini .rtBody .control{font-size:12px}
.agendaTicket.controlCompact .rtBody .control{--ht:30px;--pad:5px 9px;--sz:12px;--buttonIcon:14px;--buttonLine:14px}
@container(max-width:510px){
.rtTicket{grid-template-columns:minmax(0,1fr);gap:12px}
.rtStub{border-right:none;border-bottom:1px dashed #675475;padding:0 0 12px}
}

.singleClock,.clockCopy,.singleClock time:not(.date2){display:flex;align-items:center;gap:var(--clock-gap);min-width:0}
.singleClock{justify-self:center;max-width:100%;font-variant-numeric:tabular-nums}
.singleClock .tileWrap2{flex:none}
.clockCopy{flex-direction:column;align-items:flex-start;gap:3px}
.clockCopy.accent{border-left:2px solid var(--clock-color);padding-left:var(--clock-gap)}
.clockCopy.horizontal{flex-direction:row;align-items:center;gap:4px var(--clock-gap);flex-wrap:wrap}
.singleClock .clockCopy time{flex-wrap:wrap;gap:1px .5em;color:#c3b8d0}
.singleClock .clockCopy strong{color:#f6efff;font-weight:500;white-space:nowrap}
.singleClock .clockCopy:not(.horizontal) time:has(span){align-items:flex-start}
.singleClock.largeClock .clockCopy:not(.horizontal) time{flex-direction:column;align-items:flex-start}

#sample .p2{width:100%;min-width:0;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;font-size:14px;color:#f4ebff;line-height:1.4;--ico:17px;--sz:13px}
.p2 .box2{border:1px solid #433451;background:linear-gradient(120deg,#1e1827,#15111c);border-radius:13px;padding:clamp(12px,3vw,22px);display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
#sample .p2 .panel{border:0;padding:0;background:none;margin:0}
.p2 .line2,.p2 .start2{display:flex;align-items:center;flex-wrap:wrap;gap:10px;justify-content:space-between;min-width:0}
.p2 .start2{justify-content:flex-start}
.p2 .pile2{display:grid;gap:6px;min-width:0;grid-template-columns:minmax(0,1fr)}
.p2 .soft2{color:#c1b5d0;font-size:13px}
.p2 .name2{font:600 21px/1.18 Georgia,serif;letter-spacing:-.025em}
.p2 .cap2{font-size:11px;letter-spacing:.12em;text-transform:uppercase;font-weight:700;color:#eac183}
.p2 .grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(109px,1fr));gap:14px}
.p2 .bar2{background:#382f43;height:5px;border-radius:8px;overflow:hidden}
.p2 .bar2 i{display:block;height:100%;background:#bc99e8}

.p2 .date2{padding:6px 0;color:#d9c6ec;gap:1px}
.p2 .date2 .name2{color:#f7efff}
.p2 .tileWrap2{display:grid;justify-items:center;align-content:start}.p2 .tileWrap2>.today2{font-size:11px;color:#d9c6ec;text-align:center;max-width:65px;margin-top:4px}.p2 .date2 .today2{border-top:1px solid #514060;padding:5px 0 0;margin-top:4px;width:100%;font-size:.85em}
.p2 .attendee2{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}

.p2 .attendee2{border-top:1px solid #42354d;padding-top:10px;font-size:var(--body2)}
#sample .attendee2 strong{font-size:var(--body2)!important}
@container(max-width:350px){

#sample .attendee2,#sample .attendee2 strong{font-size:12px!important}
#sample .attendee2 :is(.pair,.duo,.who.identity){gap:4px}
#sample .attendee2{gap:5px}

}

.p2 .date2{border:1px solid #564266;background:#2a2036;border-radius:9px;display:grid;place-items:center;align-content:center;flex:none;text-align:center}
.p2 .hist2{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr) minmax(0,1.4fr) 16px;gap:14px;align-items:center;padding:12px 4px;border-bottom:1px solid #3c3047;color:inherit;text-decoration:none}
.p2 a.hist2:hover,.p2 a.hist2:focus-visible{background:#302339}
@media(max-width:670px){.p2 .hist2{grid-template-columns:1fr 16px;gap:6px}.p2 .hist2>*{grid-column:1}.p2 .hist2>:last-child{grid-column:2;grid-row:1/4}.p2 .hist2.cap2{display:none}}

.relativeTicket .rtTicket{grid-template-columns:minmax(200px,25%) minmax(0,1fr);gap:16px}
.relativeTicket .rtStub{border-right:1px solid #473751;padding-right:12px}
.relativeTicket .clockCopy strong{font-size:16px;line-height:1.25}
.relativeTicket .clockCopy .cap2{font-size:10px!important;letter-spacing:.08em}
.relativeTicket .clockCopy time{flex-direction:column;align-items:start;gap:2px}
.relativeTicket .clockCopy time>span, .relativeDayText{font-size:12px;color:#cbbadb}
.relativeTicket .date2{padding-block:3px;gap:0}
.relativeTicket .date2 .today2{padding-top:3px;margin-top:2px;font-size:10px}
.relativeTicket .clockCopy strong{font-size:17px}
.relativeTicket .clockCopy{gap:3px}

@container(max-width:510px){
.relativeTicket .rtTicket{grid-template-columns:minmax(0,1fr);gap:12px}
.relativeTicket .rtStub{border-right:none;border-bottom:1px solid #473751;padding:0 0 12px}
}
`;
function phaseRender(i, c) {
  if (i === 22) return masthead(c);
  if (i === 23)
    return (
      '<div class="menuExample">' + actionMenu(c.Menu, c.Trigger === "Icon only", c.Icons, c.Size) + "</div>"
    );
  if (i === 21) return relativePreview(c.Scenario);

  const part = (id, opts) =>
    render(id, {
      ...Object.fromEntries(
        Object.entries(catalogs[id][5]).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
      ),
      ...opts,
    });
  const wrap = (cl, s, style = "") => '<div class="' + cl + '2" style="' + style + '">' + s + "</div>",
    line = (s) => wrap("line", s),
    start = (s) => wrap("start", s),
    pile = (s) => wrap("pile", s),
    soft = (s) => wrap("soft", s),
    cap = (s) => wrap("cap", s),
    box = panelSurface;
  const controlSize = i === 16 ? (c.Size === "Compact" ? "Mini" : "Compact") : c.Size || "Mini";
  const badge = (Status) => part(1, { Status, Icon: c.Icons !== false, Size: controlSize }),
    btn = (Label) => part(0, { Label, Size: controlSize, Icon: c.Icons === false ? "None" : "Arrow" }),
    status = (s) => (["Sign Up", "Confirm Spot"].includes(s) ? btn(s) : badge(s));
  const guild = () => part(6, { Realm: false, Size: "Compact" }),
    head = (Title, Count, Unit) =>
      part(3, { Title, Count: String(Count), Unit, Size: "Compact", "Show action": false });
  const r = Math.max(0, raids2.indexOf(c.Raid)),
    limit = [20, 10, 40][r],
    title = (n) =>
      (c.Emoji === false ? "" : ["🌺 ", "🌙 ", "🔥 "][n]) +
      esc(
        ((i !== 23 || n === r) && !c.Stack && c.Rows !== "Three" && c.Title) ||
          ["Malama da ʻāina", "Group 2", "Friday night"][n],
      ),
    instance = (n) => raids2[n] + " · " + [20, 10, 40][n] + "m",
    identity = (n) => {
      const heading = wrap("name", title(n)),
        metadata = start((c.Guild ? guild() : "") + soft(instance(n)));
      return pile(c["Metadata position"] === "Above" ? metadata + heading : heading + metadata);
    };
  const player = (j, sign = false) => {
    const [Class, Name, Specialization] = [
      ["Priest", "Occultist Zyshara", "Shadow Magic"],
      ["Druid", "Shoots Braddah", "Feral Combat (Bear)"],
      ["Druid", "Full Mooning", "Feral Combat (Cat)"],
      ["Mage", "Jordy Taylor", "Unknown"],
    ][j];
    const spec = (s) =>
      part(5, {
        Class,
        Specialization: s,
        Size: "Compact",
        Duty: sign ? "Tank" : "Off Tank",
        "Show full spec names": !!c["Show full spec names"],
      });
    if (i === 16)
      return wrap(
        "attendee",
        part(4, { Class, Name, Layout: "Inline", "Show guild": false, PUG: false }) + spec(Specialization),
      );
    return pile(
      part(4, { Class, Name: c.Name || Name, Layout: "Inline", "Show guild": false, PUG: !!c.PUG }) +
        start(
          spec(Specialization) +
            (sign && c["Second spec"] && j !== 3 ? spec(j ? "Restoration" : "Holy") : ""),
        ),
    );
  };
  const clock = (n, hist = false) => {
    const date = new Date(Date.UTC(2027, 0, (hist ? 10 : 17) + n, 3, 30));
    const fmt = (timeZone) =>
      date.toLocaleString("en-US", {
        timeZone,
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
      });
    return start(
      (hist ? ["America/Chicago", undefined] : [undefined])
        .map((z) =>
          wrap(
            "soft",
            cap(z ? "Server time" : "Your local time") + esc(fmt(z)),
            "border-left:2px solid " + (z ? "#9272ad" : "#dfb871") + ";padding-left:9px",
          ),
        )
        .join(""),
    );
  };
  let out = "";
  if (i === 11)
    out = panelSurface(
      (c.Header
        ? part(3, {
            Title: c.Title,
            Count: c.Empty ? "0" : "2",
            Unit: "leaders",
            Action: "Edit roles",
            "Action style": "Admin",
            "Action icon": "Cog",
            "Show action": c.Action,
            "Show count": c.Count,
            "Show divider": c.Divider,
          })
        : "") +
        (c.Empty
          ? soft("No leaders assigned yet.")
          : ["Uncle Hertz", "Forever Dranzer"]
              .map((Name, k) =>
                line(
                  part(4, {
                    Name,
                    Class: k ? "Hunter" : "Paladin",
                    Layout: "Inline",
                    "Show guild": false,
                    PUG: false,
                  }) + soft(k ? "Raid Leader" : "Officer"),
                ),
              )
              .join("")),
      "padding:" + { Default: 18, Compact: 12, Roomy: 24 }[c.Padding] + "px;" + panelFinish(c),
    );
  if (i === 12) out = identity(r);

  if (i === 20) out = singleClock(c);

  if (i === 19)
    out = wrap("start", calendarTile(new Date(c.Date + "T12:00:00"), c.Size, c), "justify-content:center");
  if (i === 13) out = c.Stage === "Upcoming" ? status(c.Signup) : badge(c.Attendance);
  if (i === 14)
    out = box(
      line(
        player(who2.indexOf(c.Player), c.View === "Signup") +
          badge(c.View === "Historical" ? c.Attendance : c.View === "Placed" ? "Placed" : "Signed Up"),
      ),
    );
  if (i === 15) {
    const empty = c.Fill === "Empty",
      filled = empty ? 0 : c.Fill === "Partial" ? limit * 0.7 : limit,
      t = empty ? 0 : 2,
      h = empty ? 0 : (r === 1 ? 2 : 4) + (c.Fill === "Extra healer" ? 1 : 0),
      d = filled - t - h;
    const roles = [
      ["Tanks", t],
      ["Healers", h],
      ...(c["Split DPS"]
        ? [
            ["Melee", Math.floor(d / 2)],
            ["Ranged", Math.ceil(d / 2)],
          ]
        : [["DPS", d]]),
    ];
    out = box(
      head("Composition", filled + " / " + limit, "placed") +
        wrap(
          "grid",
          roles
            .map(([k, v]) =>
              pile(
                line(soft(k) + "<strong>" + v + "</strong>") +
                  '<div class="bar2"><i style="width:' +
                  (v / limit) * 100 +
                  '%"></i></div>',
              ),
            )
            .join(""),
        ) +
        soft(
          limit -
            filled +
            " open spots" +
            (c.Recommendations ? " · Recommended 2 tanks, " + (r === 1 ? 2 : 4) + " healers" : ""),
        ),
    );
  }
  if (i === 16)
    out = (c.Stack ? [0, 1, 2] : [r])
      .map((n) => {
        const date = new Date();
        date.setHours(20, 30, 0, 0);
        date.setDate(date.getDate() + (date <= new Date() ? 1 : 0) + (c.Stack ? n : 0));
        const s = c.Stack ? ["Confirm Spot", "Signed Up", "Sign Up"][n] : c.Signup;
        const people = ["Sign Up", "Cancelled", "Signups closed"].includes(s)
          ? ""
          : player(0) + (s === "Signed Up" && c.Alt ? player(1) : "");
        return raidTicket(
          s === "Cancelled" ? { ...c, "Relative time": false } : c,
          date,
          identity(n),
          status(s),
          people,
        );
      })
      .join("");
  if (i === 17) {
    const k = alerts2.indexOf(c.Notice);
    out = panelSurface(
      line(
        start(
          glyph(["Clock", "Spark", "Close", "Close"][k], 18) +
            cap(k === 0 ? "Confirmation needed" : esc(c.Notice)),
        ) + (c.Action ? btn(["Confirm Spot", "View roster", "Review roster", "View raid"][k]) : ""),
      ) +
        identity(r) +
        soft(
          [
            "Your spot is ready. Confirm before the deadline to keep it.",
            "Your assignment changed to Group 2.",
            "A player declined. Review the bench for a replacement.",
            "The organizer cancelled this run due to low attendance.",
          ][k],
        ),
      "border-left:3px solid " + ["#ebba67", "#bf9deb", "#ed9494", "#ed9494"][k],
    );
  }
  if (i === 18)
    out = box(
      head("Raid History", c.Rows === "Empty" ? 0 : c.Rows === "One" ? 1 : 3, "runs") +
        (c.Rows === "Empty"
          ? soft("No past raids yet.")
          : '<div class="hist2 cap2"><span>Title</span><span>Raid</span><span>Start time</span><span></span></div>' +
            (c.Rows === "One" ? [r] : [2, 1, 0])
              .map(
                (n) =>
                  '<a class="hist2" href="#preview">' +
                  pile(
                    "<strong>" +
                      title(n) +
                      "</strong>" +
                      (c.Guild ? guild() : "") +
                      (c.Attendance ? start(badge(n === 1 ? "Late" : "Present")) : ""),
                  ) +
                  soft(instance(n)) +
                  clock(n, true) +
                  glyph("Arrow") +
                  "</a>",
              )
              .join("")),
    );
  return wrap("p", i === 13 ? start(out) : out);
}

let index = 0,
  settings = {},
  width = 0;
setInterval(() => {
  if (index === 7 || index === 16)
    document.querySelectorAll("iframe").forEach((f) => {
      if (f.contentDocument) updateCountdowns(f.contentDocument);
    });
}, 1000);
const slug = (t) => t.toLowerCase().replace(/[^a-z]+/g, "-"),
  groups = ["Foundations", "Character", "Raids"];
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape")
    $("frame").contentDocument?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
});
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
    wireStudy(f.contentDocument,id,c);
    f.contentDocument?.addEventListener("click", (e) => {
      if (e.target.closest("a")) e.preventDefault();
    });
    if (id === 7 || id >= 10 || [4, 5, 6, 9].includes(id)) {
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
    if (id === 22 || id === 23) wireMenu(f);
    if (id === 2) attachTip(f, c);
    for (const el of f.contentDocument.querySelectorAll("[data-note]"))
      attachTooltip(el, el.dataset.note, { toggle: true });
  };
  const body = render(index, c),
    q =
      index === 16
        ? c.Size === "Compact"
          ? 2
          : 1
        : index >= 11 && index !== 13
          ? 2
          : Math.max(0, scale.indexOf(index === 3 ? actionSize[c.Size] : c.Size));
  f.srcdoc =
    '<!doctype html><meta charset="utf-8"><style>' +
    css +
    extra +
    (index === 7 || index >= 11 ? phaseCss + blankCss + sceneStudyCSS : "") +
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
    (index >= 11
      ? 140
      : index === 10
        ? 510
        : index === 5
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
const emptyId=catalogs.length;
const layouts=['B · Inline','A · Minimal','C · Centered','D · Inset'];
const blankCases={
 'Upcoming raids':['Calendar','No upcoming raids','Sign up for a raid to see it here.','Browse raids'],
 'Guild signups':['Users','','No guild raids are open for signup.',''],
 'Other raids':['Calendar Plus','','No other raids are available right now.',''],
 'Characters':['User','No characters yet','Import your level 60 characters to get started.','Import characters'],
 'No results':['Search','No matching characters','Try another name or clear your filters.','Clear filters'],
 'Coming soon':['Hourglass','Loot history','Feature coming soon!',''],
 'Raid history':['Trophy','','This guild hasn’t completed any raids yet.','']
};
function blankPreset(layout){
 return {Alignment:layout===layouts[2]?'Center':'Left',Background:layout===layouts[3]?'Inset':'Transparent','Show icon':layout!==layouts[1],'Show title':layout!==layouts[1],'Icon treatment':layout===layouts[2]?'Framed':'Bare'}
}
function blankCopy(kind){
 const [Icon,Title,Description,Action]=blankCases[kind];return {Icon,Title,Description,Action,'Show action':!!Action};
}
const blankOptions={Layout:layouts,Example:Object.keys(blankCases),Size:['Default','Mini','Compact','Large'],Alignment:['Left','Center'],Background:['Transparent','Inset'],'Icon treatment':['Bare','Framed'],'Show icon':true,Icon:['Calendar','Calendar Plus','Users','User','Search','Trophy','Chest','Hourglass',...Object.keys(paths).filter(k=>!blankCases[k])].filter((k,i,a)=>a.indexOf(k)===i),'Show title':true,Title:blankCases['Upcoming raids'][1],Description:blankCases['Upcoming raids'][2],'Show action':true,Action:'Browse raids','Action style':['Text link','Primary','Secondary']};
catalogs.push(['Empty State','Foundations','Compare four directions using the same content. Try a different example or customize the copy.','Use a short description and give players an action only when there’s a useful next step. Keep a panel visible when it helps players discover a feature.','Dashboard · Guilds · Characters · Raid planner',blankOptions,[
 ...[layouts[1],layouts[0],layouts[2],layouts[3]].map(l=>[l,blankPreset(l)]),
 ...Object.keys(blankCases).slice(1).map(k=>[k,blankCopy(k)]),...['Mini','Compact','Default','Large'].map(Size=>[Size,{Size}])
]]);
Object.assign(catalogs[11][5],{Collapsible:true,'Start collapsed':false});
catalogs[11][6].push(['Collapsed',{Header:true,Collapsible:true,'Start collapsed':true}]);
const blankCss=`
.blankState{--accent:#e7be85;display:flex;align-items:center;gap:var(--gap);width:100%;padding:var(--spaceY) 0;min-width:0;overflow-wrap:anywhere;color:#c7bbd3;font:400 var(--copy)/1.5 var(--font-body)}
.blankState.insetBlank{padding:var(--spaceY) var(--gap);background:linear-gradient(120deg,#120e19,#17121edd);border-radius:10px;box-shadow:inset 0 0 0 1px #3e304b,inset 0 3px 10px #04020866}
.blankState.centerBlank{flex-direction:column;text-align:center;justify-content:center}
.blankState .blankIcon{display:grid;place-items:center;color:var(--accent);flex:none}
.blankIcon.ring{border-radius:50%;padding:9px;background:linear-gradient(#352645,#221930);box-shadow:inset 0 0 0 1px #665073}
.blankState .blankCopy{display:grid;gap:4px;min-width:0;justify-items:start}
.centerBlank .blankCopy{justify-items:center}
.blankState .blankTitle{font:600 calc(var(--copy) + 1px)/1.35 var(--font-body);color:#f4ebff}
.blankState .control{display:inline-flex;align-items:center;gap:5px;max-width:100%;font:600 var(--actionText)/1.3 var(--font-body);margin:4px 0 0;--buttonIcon:14px;--buttonLine:16px;--ht:26px;--pad:4px 8px}
#sample .blankState a.control{padding:0;min-height:20px}
.blankState button.control{padding:5px 10px;min-height:30px}
.blankState .control svg{flex:none}
.blankState .secondary{background:#2b2137;border-color:#705589}
#sample .p2.blankExample{width:min(100%,580px);container-type:inline-size}
#sample .blankExample>.box2{padding:16px}
#sample .blankExample .blankState{margin:0}
.foldable>[hidden]{display:none!important}
#sample .aboveRow .foldBtn,.aboveRow .foldBtn{flex:none;display:inline-grid;place-items:center;width:30px;height:30px;min-width:30px;padding:0;margin:0;line-height:1;border-radius:7px;color:#d8c4ed;background:#21182cd9;border:1px solid #574467}
.foldBtn svg{transform:rotate(90deg);transition:transform .15s}
.foldBtn[aria-expanded=false] svg{transform:none}
.aboveRow .foldBtn:is(:hover,:focus-visible){color:#ffe2a7!important;border-color:#c6a275!important}
.aboveRow .foldBtn:focus-visible{outline:2px solid #edc884;outline-offset:2px}
.foldable .aboveRow:has(.foldBtn){justify-content:flex-start;gap:8px}
.foldable .aboveRow .num{margin-right:auto}
.foldable .aboveRow .foldBtn:first-child{margin-left:auto!important}
.foldable.folded .ph{border-bottom-color:transparent!important}
.foldable.folded .headerArt{bottom:calc(-1 * var(--bleed,0px));border-radius:var(--corners,8px)}
@media(prefers-reduced-motion:reduce){.foldBtn svg{transition:none}}
`;
function emptyState(c){
 const [copy,ico,gap,space]=({Mini:[12,16,8,6],Compact:[13,19,10,10],Default:[14,24,14,16],Large:[16,32,18,24]})[c.Size];
 const action=c['Show action']&&c.Action?render(0,{Label:c.Action,Icon:'Arrow',Style:c['Action style'],Size:copy>14?'Compact':'Mini'}):'';
 const image=c['Show icon']?'<span class="blankIcon '+(c['Icon treatment']==='Framed'?'ring':'')+'">'+glyph(c.Icon,ico)+'</span>':'';
 return '<div class="blankState '+(c.Alignment==='Center'?'centerBlank ':'')+(c.Background==='Inset'?'insetBlank':'')+'" style="--copy:'+copy+'px;--gap:'+gap+'px;--spaceY:'+space+'px;--actionText:'+Math.max(12,copy-1)+'px">'+image+'<div class="blankCopy">'+(c['Show title']&&c.Title?'<strong class="blankTitle">'+esc(c.Title)+'</strong>':'')+'<span>'+esc(c.Description.trim()||blankCases[c.Example][2])+'</span>'+action+'</div></div>';
}
function makeFoldable(node,closed=false,changed=()=>{}){
 const doc=node.ownerDocument,header=node.querySelector(':scope > .panel'),ph=header?.querySelector('.ph');
 if(!ph)return;
 node.classList.add('foldable');
 if(!ph.querySelector('.aboveRow'))ph.insertAdjacentHTML('afterbegin','<div class="aboveRow"></div>');
 const button=doc.createElement('button');button.className='foldBtn';button.type='button';button.innerHTML=glyph('Chevron',16);
 const title=ph.querySelector('h2').textContent.trim();
 ph.querySelector('.aboveRow').append(button);
 const rows=Array.from(node.children).filter(n=>n!==header);
 const group=Array.from(doc.querySelectorAll('.foldable')).indexOf(node);
 rows.forEach((n,i)=>{if(!n.id)n.id='fold-body-'+group+'-'+i});
 button.setAttribute('aria-controls',rows.map(n=>n.id).join(' '));
 function set(value){
  closed=value;button.setAttribute('aria-expanded',String(!closed));button.setAttribute('aria-label',(closed?'Expand ':'Collapse ')+title);
  node.classList.toggle('folded',closed);rows.forEach(n=>n.hidden=closed);
 }
 set(closed);button.onclick=()=>{set(!closed);changed(closed)};
}
function wireStudy(doc,id,c){
 if(id===11&&c.Header&&c.Collapsible)makeFoldable(doc.querySelector('.box2'),c['Start collapsed']);
 if(id===emptyId)doc.querySelectorAll('.blankState a').forEach(a=>a.onclick=e=>e.preventDefault());
}


const backgroundId=catalogs.length;
const sceneExamples=[["Horizon",{Class:"Neutral"}]];
for(const [Class,specs] of Object.entries(sceneSpecs)){
  sceneExamples.push([Class+" · No spec",{Class,"Main spec":"None","Off spec":"None"}]);
  for(const main of specs)sceneExamples.push([Class+" · "+main,{Class,"Main spec":main,"Off spec":"None"}]);
  for(const [i,j] of [[0,1],[1,0],[0,2],[2,1]])sceneExamples.push([specs[i]+" / "+specs[j],{Class,"Main spec":specs[i],"Off spec":specs[j]}]);
}
catalogs.push(["Character Backgrounds","Character","Compare the current artwork in landscape rows and profile headers. Try reversing the specs or softening the transition.","Current uses the live blend. Soft and Wide only affect this preview. Feral forms share a tint and have distinct silhouettes. Other classes currently use Horizon.","Characters · Character profile",{
  Class:["Priest","Druid","Neutral"],"Main spec":sceneSpecs.Priest,"Off spec":["Holy","Discipline","None"],
  Format:["Landscape row","Profile header","Artwork only"],Blend:["Current","Soft","Wide"],"Reverse specs":false,"Show text":true
},sceneExamples]);
function sceneControls(defs){
  const specs=sceneSpecs[settings.Class];
  if(!specs){
    for(const key of ["Main spec","Off spec","Reverse specs","Blend"])delete defs[key];
    return;
  }
  if(settings["Main spec"]!=="None"&&!specs.includes(settings["Main spec"])){
    settings["Main spec"]=specs[0];settings["Off spec"]=specs[1];
  }
  defs["Main spec"]=[...specs,"None"];
  if(settings["Main spec"]==="None"){settings["Off spec"]="None";delete defs["Off spec"];delete defs["Reverse specs"];return;}
  defs["Off spec"]=["None",...specs.filter(s=>s!==settings["Main spec"])];
  if(!defs["Off spec"].includes(settings["Off spec"]))settings["Off spec"]="None";
}
function sceneStudy(c){
  const profile=c.Format==="Profile header",raw=c.Format==="Artwork only";
  let a=c["Main spec"],b=c["Off spec"];
  if(c["Reverse specs"]&&b!=="None")[a,b]=[b,a];
  const scene=specLandscape(c.Class,a,b,c.Blend);
  const name=c.Class==="Druid"?"Starpetal":c.Class==="Priest"?"Occultist Zyshara":"Winterglass";
  const portrait=render(4,{Class:c.Class==="Neutral"?"Mage":c.Class,Name:name,Layout:"Standard",Link:false,"Class icon":true,"Class color":true,Skin:"Gold",Tooltip:false});
  const neutral='<div class="land only" style="background-image:url(data:image/svg+xml;base64,'+btoa(horizon)+')"></div>';
  return '<div class="bgStudy '+(profile?'profileStudy':raw?'rawStudy':'rowStudy')+' '+c.Blend+'"><div class="sceneCanvas">'+(scene||neutral)+'</div>'+(c["Show text"]&&!raw?'<div class="sceneTitle"><small>&lt;KDEN&gt;</small>'+portrait+'</div>':'')+'</div>';
}
const sceneStudyCSS=`
#sample .bgStudy{width:100%;min-height:114px;border-radius:12px;overflow:hidden;background:#181320;position:relative;isolation:isolate;display:grid;align-items:center}
.bgStudy .sceneCanvas,.bgStudy .land,.bgStudy:after{position:absolute;inset:0}
.bgStudy .land{background-size:cover;background-position:68% 38%}
.bgStudy .first{right:30%}
.bgStudy .second{left:42%;mask-image:linear-gradient(90deg,transparent,#000 34%)}
.bgStudy:after{content:"";background:linear-gradient(90deg,#100b19ed,#130c1e95 42%,#150f231a 95%),linear-gradient(transparent 60%,#100c197a)}
.bgStudy .sceneTitle{z-index:1;padding:20px;display:grid;gap:7px;text-shadow:0 1px 5px #08050e}
#sample .profileStudy{min-height:300px}
.profileStudy .sceneCanvas{filter:saturate(.8) brightness(.87)}
.profileStudy .land{background-position:center}
.profileStudy .land:not(.second){opacity:.78}
.profileStudy .first{mask-image:linear-gradient(90deg,black 72%,transparent)}
.profileStudy:after{background:linear-gradient(90deg,#100c19fa 1%,#140f21d9 26%,#160e202f 58%,#100a1c0d),linear-gradient(0deg,#100c19a6,transparent 48%)}
#sample .rawStudy{min-height:230px}
.rawStudy:after{display:none}
.bgStudy.Soft .first,.bgStudy.Wide .first{mask-image:none;right:18%}
.bgStudy.Soft .second{left:30%;mask-image:linear-gradient(90deg,transparent,#000 60%)}
.bgStudy.Wide .second{left:14%;mask-image:linear-gradient(90deg,transparent,#000 77%)}
@media(max-width:650px){.profileStudy{--feral-ground:30%;--feral-width:30cqw}}
@media(max-width:550px){.profileStudy .first{right:25%;background-position:70% center}.profileStudy .second{left:30%;background-position:66% center}}
`;

for (const name of ["Navbar", "Footer"]) catalogs.push([name, "Foundations", "", "", "", {}, [], "Stub"]);
const statuses = {
  "empty-state": "Approved",
  navbar: "Stub",
  footer: "Stub",
  "relative-time": "Approved",
  masthead: "Approved",
  "action-menu": "Approved",
  "wow-icon-frame": "Approved",
  iconography: "Approved",
  buttons: "Approved",
  badges: "Approved",
  tooltips: "Approved",
  "panel-headers": "Approved",
  "character-identity": "Approved",
  "spec-role": "Approved",
  "guild-identity": "Approved",
  "raid-time": "Approved",
  panel: "Approved",
  "raid-agenda": "Approved",
  "calendar-tile": "Approved",
  time: "Approved",
};
function statusBadge(name) {
  const state = statuses[slug(name)] || "In Review";
  return '<span class="phase" data-state="' + state + '">' + state + "</span>";
}
function nav() {
  let options = "",
    markup = "";
  for (const group of groups) {
    let links = "";
    catalogs
      .map((entry, i) => ({ entry, i }))
      .sort((a, b) => (a.i === 16 ? 7.5 : a.i) - (b.i === 16 ? 7.5 : b.i))
      .forEach(({ entry: [name, g], i }) => {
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
  const hide = (...keys) => keys.forEach((key) => delete defs[key]);
  if (index === 11 && !settings.Header) hide("Title", "Count", "Divider", "Action", "Collapsible");
  if(index===11 && (!settings.Header || !settings.Collapsible)) hide("Start collapsed");
  if(index===backgroundId)sceneControls(defs);
  if(index===emptyId){
    if(!settings["Show icon"]) hide("Icon","Icon treatment");
    if(!settings["Show title"]) hide("Title");
    if(!settings["Show action"]) hide("Action","Action style");
  }
  if (index === 13) hide(settings.Stage === "Upcoming" ? "Attendance" : "Signup");
  if (index === 14) {
    if (settings.View !== "Historical") hide("Attendance");
    if (settings.View !== "Signup" || settings.Player === "Unknown spec") hide("Second spec");
  }
  if ([16, 19].includes(index) && settings.Shape === "Square") hide("Month", "Weekday");
  if (index === 22) {
    if (!settings["Show eyebrow"]) hide("Eyebrow text");
    if (!settings["Show description"]) hide("Description");
    if (!["Guild", "Character", "Raid"].includes(settings.Page)) hide("Show icon");
    if (!["Guild", "Character", "Raid"].includes(settings.Page)) hide("Access");
    if (settings.Artwork !== "Horizon") hide("Overlay");
  }
  if (index === 16 || index === 7) {
    if (settings.Display !== "Custom") hide("Custom zone");
    if (["Server only", "Custom"].includes(settings.Display)) hide("Timezone");
  }
  if (index === 7) {
    if (settings.Display !== mode[0] || settings.Calendar === "Off") hide("Tiles");
    if (settings.Calendar === "Off") hide("Treatment");
    else hide("Format");
  }
  if (index === 20) {
    if (settings.Calendar === "Off") hide("Treatment");
    else hide("Layout");
  }

  if (index === 20) {
    if (settings.Calendar === "Off") hide("Relative day");
    if (settings.Timezone !== "Custom") hide("Custom zone");
    if (!settings["Show label"]) hide("Label");
  }
  if (index === 16) {
    if (settings.Stack) hide("Signup", "Raid", "Title");
    if (!settings.Stack && settings.Signup !== "Signed Up") hide("Alt");
  }
  if (index === 18 && settings.Rows !== "One") hide("Raid", "Title");
  if (index === 18 && settings.Rows === "Empty") hide("Attendance", "Guild", "Emoji");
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
                .map(
                  (t) =>
                    "<option " +
                    (k === "Preset" && t === "Custom" ? "disabled " : "") +
                    (settings[k] === t ? "selected" : "") +
                    ">" +
                    esc(t) +
                    "</option>",
                )
                .join("") +
              "</select>"
            : '<input type="' +
              (k === "Date" ? "date" : "text") +
              '" maxlength="100" name="' +
              k +
              '" value="' +
              esc(settings[k]) +
              '">') +
          "</label>",
    )
    .join("");
  $("fields")
    .querySelectorAll("input,select")
    .forEach(
      (el) =>
        (el.oninput = () => {
          settings[el.name] = el.type === "checkbox" ? el.checked : el.value;
          if (index === 11) syncPanel(el.name);
          if(index===emptyId && el.name==="Layout") Object.assign(settings,blankPreset(settings.Layout));
          if(index===emptyId && el.name==="Example") Object.assign(settings,blankCopy(settings.Example));
          if (
            ((index === 7 || index >= 11) &&
              [
                "Header", "Class", "Main spec", "Collapsible", "Layout", "Example", "Show title", "Show icon", "Show action",
                "Stage",
                "View",
                "Player",
                "Stack",
                "Signup",
                "Rows",
                "Page",
                "Actions",
                "Artwork",
                "Show eyebrow",
                "Show description",
                "Shape",
                "Display",
                "Calendar",
                "Timezone",
                "Show label",
              ].includes(el.name)) ||
            (index === 9 && ["Type", "Overlay"].includes(el.name)) ||
            (index === 5 && ["Class", "Specialization"].includes(el.name))
          ) {
            controls();
            $("fields")
              .querySelector('[name="' + el.name + '"]')
              .focus();
          }
          mount($("frame"), settings);
          if (index === 7 || index >= 10 || [4, 5, 6, 9].includes(index)) refreshGallery();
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
  $("gallery").style.gridTemplateColumns = i === 3 || i === 8 || i >= 10 ? "1fr" : "";
  const [name, group, info, usage, used, defs, examples] = catalogs[i];
  const stub = catalogs[i][7] === "Stub";
  $("heading").closest("section").classList.toggle("isStub", stub);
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
  if (stub) return;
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
