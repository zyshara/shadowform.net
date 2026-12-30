export function characterPrompt(linked,from="dashboard",preview=false,enabled=true) {
  const title=linked?"No characters yet":"Link your Battle.net account";
  const text=linked?"Refresh to check Battle.net for level 60 WoW Forever characters.":"Connect Battle.net to find your level 60 WoW Forever characters, match them to guilds and see which raids you can join.";
  const label=linked?"Refresh Characters":"Connect Battle.net";
  const action=linked?"/api/account/characters":"/api/account/link/battlenet";
  const control=`<button type="${preview?"button":"submit"}" ${enabled?"":"disabled"}>${label} <span aria-hidden="true">${linked?"↻":"→"}</span></button>`;
  return `<div class="characterPrompt">
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round"><path d="M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a8 5 0 0 1 16 0v2Z"/></svg>
    <strong>${title}</strong><p>${text}</p>
    ${preview?control+'<span>Preview only · Uses sample characters</span>':`<form method="post" action="${action}?from=${from}">${control}</form>`}
    ${enabled?"":"<span>Battle.net is currently unavailable.</span>"}
  </div>`;
}
export const characterPromptCss=`
.characterPrompt{display:grid;justify-items:center;text-align:center;gap:10px;margin:auto;max-width:465px;padding:20px 0;overflow-wrap:anywhere}
.characterPrompt>svg{box-sizing:content-box;padding:10px;border:1px solid #58446b;border-radius:50%;background:#332440;color:#edc68e}
.characterPrompt>strong{font:600 19px/1.3 var(--font-body);color:#f4ecff}
#sample .characterPrompt p,.characterPrompt p{font:400 14px/1.5 var(--font-body);color:#cbbdd8;margin:0}
.characterPrompt form{margin:0;padding:0}
#sample .characterPrompt button,.characterPrompt button{display:inline-flex;align-items:center;gap:7px;background:linear-gradient(#694987,#462d5f);border:1px solid #906faf;font:600 14px/1.35 var(--font-body);padding:9px 14px;min-height:38px;color:#fff;border-radius:7px;cursor:pointer;margin:4px 0 0;width:auto}
#sample .characterPrompt button:hover,.characterPrompt button:hover{border-color:#cb9df4;filter:brightness(1.13)}
.characterPrompt>span{font:400 12px/1.5 var(--font-body);color:#beafcc}
`;
