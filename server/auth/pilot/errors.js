import { readFileSync } from "node:fs";

const css = readFileSync(new URL("./errors.css", import.meta.url), "utf8");
const pages = {
  403: ["Restricted access", "Permission denied", "You don’t have access to this page. If you’re expecting to see it, check your linked characters or ask a guild officer for access.", "/characters", "My Characters"],
  404: ["Missing page", "Page not found", "We couldn’t find this page. The link may be out of date, or the raid may have been removed.", "/guilds", "My Guilds"],
  500: ["Server error", "Something went wrong", "The server couldn’t finish your request. If you were saving changes, check the raid before submitting them again.", "", "↻ Try again"],
};

// Render without session, CMS, JavaScript or a second request for the illustration.
const landscapes = Object.fromEntries(Object.keys(pages).map(code => [code, landscape(code)]));

export function pageRequest(req) {
  return !req.path.startsWith("/api/") && req.accepts("html") &&
    (!req.get("sec-fetch-dest") || req.get("sec-fetch-dest") === "document");
}

export function sendError(req, res, code) {
  if (!pageRequest(req)) return res.sendStatus(code);
  const [label, title, copy, href, link] = pages[code];
  const retry = code !== 500 || req.method === "GET";
  return res.status(code).type("html").send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${code} · ${title} · Shadowform</title><style>${css}</style></head>
<body><header><b aria-hidden="true">✦</b> Zyshara’s Zealous Raid Planner</header>
<main><article class="scene" data-code="${code}">${landscapes[code]}
<div class="copy"><div class="kicker">Error ${code} · ${label}</div>
<h1>${title}</h1><p>${copy}</p>
<div class="actions"><a class="primary" href="/dashboard">My Dashboard →</a>
${retry ? `<a class="secondary" href="${href}">${link}</a>` : ""}</div></div></article></main>
<footer>Shadowform　·　Guild beta</footer></body></html>`);
}

function landscape(code){
 const gate=code==="403", storm=code==="500", focus=gate?855:storm?560:232;
 let seed=Number(code);
 const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
 const sky=gate?"#aa6b87":storm?"#69428c":"#39718d";
 const light=gate?"#ffd19c":storm?"#ebaeff":"#b7efff";
 const ridge=(y,fill)=>'<path fill="'+fill+'" d="M-20 420 '+repeat(50,i=>'L'+(i*24-20)+' '+(y-rand()*56+(storm?70*Math.sin(i/49*Math.PI):0)))+'V420Z"/>';
 const trees=(x,y,n,h)=>repeat(n,i=>{
 const size=h*(.3+.7*rand());
 return '<path transform="translate('+(x+i*9)+' '+(y+rand()*24)+') scale('+size/100+')" d="M0-100l-10 40 5-3-11 30 7-4-15 37h48L9-37l7 4L5-63l5 3Z"/>';
 });
 const spire=(x,y,s)=>'<g transform="translate('+x+' '+y+') scale('+s+')"><path d="M-21 200V0h-6L-6-50 0-91 6-50 27 0h-6v200Z"/><path fill="'+light+'" d="M-4 38V19l4-8 4 8v19Z"/><path stroke="#c39782" d="M0-75v-26m-5 8H5"/></g>';
 return `<svg class="land" viewBox="0 0 1120 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#100e24"/><stop offset=".64" stop-color="${sky}"/><stop offset="1" stop-color="#281b3c"/></linearGradient>
 <radialGradient id="glow"><stop stop-color="${light}" stop-opacity=".8"/><stop offset="1" stop-color="${sky}" stop-opacity="0"/></radialGradient>
 <linearGradient id="sea" x2="0" y2="1"><stop stop-color="#53889e"/><stop offset="1" stop-color="#101329"/></linearGradient>
 </defs><rect width="1120" height="400" fill="url(#sky)"/>
 <circle cx="${focus}" cy="133" r="245" fill="url(#glow)"/>
 ${repeat(170,()=>'<circle fill="white" cx="'+rand()*1120+'" cy="'+rand()*210+'" r="'+(.3+rand())+'" opacity="'+rand()+'"/>')}
 ${gate?`<g transform="translate(855 143)"><circle r="94" fill="#ffd7ac"/><g stroke="#ffdda2" fill="none" opacity=".7"><circle r="102"/><circle r="109"/><path d="M-145 0H145M0-145v275"/></g></g>
 ${ridge(235,"#784765")}${ridge(268,"#4a3055")}
 <g fill="#271b37">${spire(743,205,.65)}${spire(966,202,.68)}
 <path fill-rule="evenodd" d="M780 340V151Q793 101 855 66Q917 101 930 151V340ZM816 341V181Q816 145 855 120Q894 145 894 181V341Z"/>
 ${spire(785,175,1.08)}${spire(925,175,1.08)}
 <path stroke="#271b37" stroke-width="5" d="${repeat(9,i=>'M'+(819+i*9)+' 270V'+(160-Math.sin(i*Math.PI/8)*35))}M815 187h80M815 233h80"/>
 <path stroke="#dfb58a" fill="none" d="M805 255v-82Q805 137 855 106Q905 137 905 173V255M855 82l6 9-6 9-6-9Z"/></g>
 <g fill="#161222"><path d="M0 260L755 245H956L1120 214V400H0Z"/>${trees(525,303,29,98)}${trees(962,285,20,146)}</g>
 ${repeat(11,i=>'<path stroke="#a76980" opacity="'+(.65-i*.05)+'" stroke-width="3" d="M'+(805-i*10)+' '+(251+i*9+i*i*.5)+'h'+(100+i*20)+'"/>')}`
 :storm?`<circle cx="560" cy="71" r="66" fill="url(#glow)"/><circle cx="560" cy="71" r="38" fill="#171024" stroke="#ffdfa2" stroke-width="3"/><circle cx="560" cy="71" r="47" stroke="#eebba6" stroke-opacity=".55" fill="none"/>
 ${ridge(206,"#47315e")}${ridge(258,"#301f46")}
 ${[0,1].map(i=>'<g transform="'+(i?'translate(1120 0) scale(-1 1)':'')+'"><path fill="none" stroke="#eedafa" stroke-width="2" d="M'+(i?182:240)+' 0L190 62 209 58 147 140 181 122 120 228M155 130l-43 12-44 44"/><g fill="#1b132c"><path d="M0 150L90 193 153 187 169 242 207 272 200 308 354 400H0Z"/>'+spire(75,148,.84)+spire(134,173,.46)+'</g><g fill="#100e1c">'+trees(0,306,18,86)+'<path d="M0 248L179 338 410 400H0Z"/></g></g>').join("")}`
 :`<path fill="#d9f6ff" d="M336 55a46 46 0 1 0 52 66 51 51 0 0 1-52-66Z"/>
 ${ridge(244,"#365374")}${ridge(279,"#213350")}
 <path fill="url(#sea)" d="M0 257h1120v143H0z"/>
 ${repeat(100,i=>'<path stroke="#a1d8e8" opacity="'+rand()*.55+'" d="M'+(320+(rand()-.5)*(80+i*3))+' '+(259+i*1.4)+'h'+rand()*37+'"/>')}
 <path fill="#ffdb98" opacity=".16" d="M205 144L583 91V206Z"/>
 <path fill="#1b182f" d="M0 223l57 22 41-17 77 9 15-93h26l14 95 32 8 24 31-162 10L0 275Z"/>
 <path fill="#100e20" d="M184 155h39v-6h-4v-22h6l-19-14-3-26-3 26-19 14h6v22h-3Z"/>
 <path fill="#ffe4a6" d="M191 130h24v16h-24ZM199 172h6v12h-6Zm0 30h6v12h-6Z"/>
 <circle cx="203" cy="138" r="40" fill="url(#glow)"/>
 <path stroke="#17132b" fill="none" stroke-width="2" d="M272 117q7-4 12 3 6-9 13-7m-41-14q5-3 9 2 5-7 10-5"/>
 <g fill="#100f21">${trees(-15,321,13,152)}<path d="M0 271l138 51 70 12 28 38 140 28H0ZM1120 217L614 272 519 333 414 366 368 400H1120Z"/></g>`}
 </svg>`;
}
