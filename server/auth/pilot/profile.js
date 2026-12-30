const $=s=>document.querySelector(s);
const {name,cls,media,color,bio,region,variants,current,edit,icons,mode,home,homeUrl,guild,raids}=JSON.parse($('#character-data').textContent);
const choices=variants.map(v=>v.label);
const variant=label=>variants.find(v=>v.label===label);
const unresolved=label=>Boolean(label && !variant(label));
const alt=cls==='Druid';
const role=edit?.key?'Admin':'Owner';
const canEdit=()=>Boolean(edit);
const glyph=spec=>Object.hasOwn(icons,spec)?icons[spec]:'';
function layer(spec,side){
 const [sky,ground,light]={
 Holy:['#44304e','#efa15a','#fff1c1'],Discipline:['#24234d','#779cc9','#ffdda0'],'Shadow Magic':['#211039','#9762c9','#e5adff'],
 Balance:['#161843','#4399bb','#bffaff'],Restoration:['#10283a','#4ca98e','#d8ffa5'],'Feral Combat':['#351b35','#d5693b','#ffdb89']
 }[spec];
 const x=side==='second'?586:side==='only'?495:550;
 const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
 const ridge=(y,amp)=>'M0 330 '+many(35,i=>'L'+i*24+' '+(y-amp*(Math.sin(i*8)+Math.cos(i*3.42))))+'V340H0Z';
 const spire=(a,b,w)=>'<g transform="translate('+a+' '+b+')"><path d="M0 -18V0L'+w+' 62H'+(w-4)+'V200H'+(4-w)+'V62H-'+w+'L0 0Z"/><path fill="'+light+'" d="M-2 81v-9l2-3 2 3v9Z"/></g>';
 const trees=(n,y,offset)=>many(n,i=>'<path transform="translate('+((i*53+offset)%810)+' '+(y+20*Math.sin(i*7))+') scale('+(0.55+0.35*Math.cos(i*13))+')" d="M0-112L-16-54H-10L-27-10H-16L-38 35H-4V65H4V35H38L16-10H27L10-54H16Z"/>');
 const grove=spec==='Restoration';
 const eclipse=spec==='Shadow Magic',moon=spec==='Balance';
 const city=spire(456,121,18)+spire(492,85,19)+spire(537,123,14)+spire(604,141,18)+spire(648,111,14)+'<path d="M430 250V193L519 163 600 196V249Z"/>';
 const tree='<path d="M500 245Q556 200 525 131L455 80 528 111 554 158 609 92 664 76 590 129Q548 204 613 245Z"/>'+many(12,i=>'<ellipse cx="'+(553+Math.sin(i*4)*107)+'" cy="'+(93+Math.cos(i*4)*30)+'" rx="55" ry="22"/>');
 const sigil=spec==='Discipline'?'<path d="M337 241A192 192 0 0 1 721 241" fill="none" stroke="'+light+'" stroke-width="3"/>':spec==='Feral Combat'?'<path fill="'+light+'" d="M527 39L490 145 508 117Z M553 40L519 160 540 117Z M580 49L552 131 568 110Z"/>':'';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 320" preserveAspectRatio="xMaxYMid slice"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${ground}"/></linearGradient><radialGradient id="h"><stop stop-color="${light}" stop-opacity=".7"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient></defs>
 <rect width="800" height="320" fill="url(#s)"/>
 ${many(100,i=>'<circle fill="'+light+'" cx="'+i*317%800+'" cy="'+i*i*77%220+'" r="'+(i%3===0?1.4:.7)+'" opacity=".66"/>')}
 <circle cx="${x}" cy="104" r="206" fill="url(#h)"/>
 <g transform="translate(${x} 104)"><circle r="56" fill="${light}"/>${eclipse||moon?'<circle r="54" cx="'+(moon?-16:0)+'" cy="'+(moon?-14:0)+'" fill="'+sky+'"/>':''}
 <g fill="none" stroke="${light}" opacity=".68"><circle r="62"/><circle r="67"/><path d="M-99 0H99M0-92V-49M0 49V92"/></g></g>
 <path d="${ridge(199,28)}" fill="${sky}" opacity=".56"/><path d="${ridge(221,17)}" fill="${sky}"/>
 ${sigil}<g fill="#201730">${trees(24,242,23)}${grove?tree:alt?'':city}</g>
 <g fill="#110e1e">${trees(39,304,42)}<path d="M0 260Q215 213 478 257T800 230V320H0Z"/></g></svg>`;
 return '<div class="land '+side+'" style="background-image:url(data:image/svg+xml;base64,'+btoa(svg)+')"></div>';
}
function paint(labels){
 let pair=[...new Set(labels.map(label=>variant(label)?.spec || label))];
 if(!['Priest','Druid'].includes(cls))pair=[];
 $('#scene').innerHTML=!pair[0]?'':layer(pair[0],pair[1]?'first':'only')+(pair[1]?layer(pair[1],'second'):'');
 $('#scene').classList.toggle('neutral',!pair[0]);
}
function badge(spec,i){
 return '<div class="specSlot">'+(unresolved(spec)?'<span class="missing" aria-hidden="true">!</span>':spec?glyph(spec):'<span class="missing" aria-hidden="true">＋</span>')+'<div><small>'+(i?'Off Spec':'Main Spec')+'</small><strong>'+(spec||'Not set')+(unresolved(spec)?' <em>Role needed</em>':'')+'</strong></div></div>';
}
function stamp(iso){

 const times=mode==='server'?['America/Chicago']:mode==='local'?[undefined]:['America/Chicago',undefined];
 return '<div class="clocks">'+times.map(zone=>'<div><small>'+(zone?'Server time':'Your local time')+'</small><time datetime="'+iso+'">'+new Date(iso).toLocaleString('en-US',{timeZone:zone,weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'})+'</time></div>').join('')+'</div>';
}

const historyRows=raids.filter(r=>r.past).sort((a,b)=>b.when.localeCompare(a.when));
const hosts=[...new Set(raids.map(r=>r.host))];
const recent=historyRows.filter(r=>Date.parse(r.when)>=Date.now()-30*86400000 && ['Present','Late'].includes(r.state));
const attended=recent.length;
const loot=[];
const badgeGuild=g=>g===home && guild?'<img class="crest" alt="" src="'+guild+'">':'<span class="crest">'+g.slice(0,1)+'</span>';
const hostLabel=g=>'<span class="hostLabel">'+badgeGuild(g)+'&lt;'+g+'&gt;</span>';
let tab='next',filter='',page=0;
const pageSize=5;
function summaries(){
 const totals=hosts.map(h=>[h,recent.filter(r=>r.host===h).length]).filter(([,n])=>n);
 return `<div class="brief">
 <section><small>Home guild</small>${home?`<a class="homeLink" href="${homeUrl}">${badgeGuild(home)}<div><h2>&lt;${home}&gt;</h2><span>Member</span></div><span>→</span></a>`:"<p>No linked guild</p>"}</section>
 <section><small>Raid attendance</small><div class="rate"><b>${attended}</b> raid${attended===1?"":"s"} attended</div>
 <div class="captionLine">${totals.length?"Across "+totals.length+" guild"+(totals.length===1?"":"s")+" · ":""}Last 30 days</div></section>
 <section><small>Raids attended by host</small><div class="hosts">${totals.map(([h,n])=>`<button type="button" data-host="${h}">${hostLabel(h)}<span>${n}<span class="unit"> raid${n===1?'':'s'}</span> ›</span></button>`).join('')}</div></section>
 </div>`;
}
function recordRow(r,items){
 const stateClass={Present:'ready',Confirmed:'ready',Late:'uncertain',Absent:'absent'}[r.state]||'waiting';
 const label=items?r.title:r.path?'<a href="'+r.path+'">'+r.title+'</a>':r.title;
 return `<li class="entry">
 <div class="entryTitle"><strong>${label}</strong><span>${r.instance}</span></div>
 ${hostLabel(r.host)}
 ${items?'<span class="slot">'+r.slot+'</span>':'<span class="tree">'+glyph(r.spec)+(r.spec||'—')+'</span>'}
 ${stamp(r.when)}${items?'':'<span class="raidStatus '+stateClass+'">'+r.state+'</span>'}</li>`;
}
function records(){
 const items=tab==='loot', pool=items?loot:tab==='history'?historyRows:raids.filter(r=>!r.past);
 const rows=pool.filter(r=>(!filter||filter===r.host)), pages=Math.ceil(rows.length/pageSize);
 $('#records').innerHTML=`<div class="recordTools"><div class="recordTabs">${[['next','Upcoming Raids'],['history','Raid History'],['loot','Loot History']].map(([k,t])=>'<button type="button" data-tab="'+k+'" aria-pressed="'+(tab===k)+'">'+t+'</button>').join('')}</div>
 <select aria-label="Filter by raid host" id="host"><option value="">All hosts</option>${hosts.map(h=>'<option '+(h===filter?'selected':'')+'>'+h+'</option>').join('')}</select></div>
 ${items?'<p class="sampleNote">Loot tracking is planned for later.</p>':''}
 <ul class="entries ${items?'items':''}">${rows.slice(page*pageSize,page*pageSize+pageSize).map(r=>recordRow(r,items)).join('')||'<li>No records for this host.</li>'}</ul>
 <div class="recordFooter"><span aria-live="polite">${rows.length?page*pageSize+1+'–'+Math.min((page+1)*pageSize,rows.length)+' of ':''}${rows.length} ${items?'items':rows.length===1?'raid':'raids'}</span>
 ${pages>1?'<div><button id="prev" '+(!page?'disabled':'')+'>← Previous</button> <button id="next" '+(page>=pages-1?'disabled':'')+'>Next →</button></div>':''}</div>`;
 $('#host').hidden=items || hosts.length<2;
 $('#host').onchange=e=>{filter=e.target.value;page=0;records();$('#host').focus()};
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;filter="";page=0;records();document.querySelector('[data-tab="'+tab+'"]').focus()});
 if($('#prev'))$('#prev').onclick=()=>{page--;records()};
 if($('#next'))$('#next').onclick=()=>{page++;records()};
 document.querySelectorAll('[data-host]').forEach(b=>b.onclick=()=>{filter=b.dataset.host;tab='history';page=0;records();$('#records').scrollIntoView({block:'nearest'})});
}
function render(){
 $('#sheet').innerHTML=`<div class="banner profileHero">
 <div id="scene"></div><div class="model"><img id="model" alt="${name}" ></div>
 <div class="intro"><small>WoW Forever · US ${region}</small>
 <h1 style="color:${color}">${name}</h1>
 <div class="bio"><img src="/class-icons/${cls.toLowerCase()}.jpg" alt="">${bio}</div>
 <div class="specs">${current.filter((spec,i)=>!i || spec).map(badge).join('')}</div>
 ${canEdit() && current.some(unresolved)?'<p class="roleNotice">Choose a role for '+current.filter(unresolved).join(' and ')+' in Edit Character.</p>':''}
 ${canEdit()?'<button id="edit" class="'+(role==='Admin'?'adminLink':'')+'"><span aria-hidden="true">⚙</span> Edit Character</button>':''}
 </div></div>
 ${summaries()}<section id="records"></section>
`;
 paint(current);records();
 const model=$('#model');
 model.onerror=()=>{model.onerror=()=>model.hidden=true;model.className='avatar';if(media.avatar)model.src=media.avatar;else model.hidden=true};
 if(media.model)model.src=media.model;else model.onerror();
 if(canEdit())$('#edit').onclick=openEditor;
}
function openEditor(){
 if(!canEdit())return;
 const modal=$('#editor');
 const draft=[...current];
 modal.innerHTML=`<small>${role==='Admin'?'Guild admin':'Character settings'}</small><h2 id="editHeading">Edit Character</h2><p>${name} · ${cls}</p>
 <div class="miniHero" id="sample"></div>
 <form><label>Main Spec<select id="primary"></select></label><label>Off Spec<select id="secondary"></select></label><p id="reason" role="status"></p>
 <div class="actions"><button type="button" id="cancel">Cancel</button><button type="submit" class="${role==='Admin'?'adminLink':''}">Save changes</button></div></form>`;
 function update(){
  for(const [i,el] of [$('#primary'),$('#secondary')].entries()){
    el.replaceChildren(new Option(i?'None':'Not set',''),...choices.filter(c=>!i||c!==draft[0]).map(c=>new Option(c,c)));
    if(unresolved(draft[i])){
      const pending=new Option(draft[i]+' — choose role',draft[i]);
      pending.disabled=true;
      el.add(pending);
    }
    el.value=draft[i];el.disabled=!!i&&!draft[0];
  }
  modal.querySelector('[type=submit]').disabled=draft.some(unresolved);
  $('#reason').textContent=draft.some(unresolved)?'Select a role for each unresolved spec before saving.':draft[0]?'Off Spec is optional. Existing raid signups stay unchanged.':'Choose a Main Spec to unlock Off Spec.';
  paint(draft);
  $('#sample').innerHTML=$('#scene').innerHTML;
  $('#sample').classList.toggle('neutral',!draft[0]);
 }
 $('#primary').onchange=e=>{draft[0]=e.target.value;if(!draft[0]||draft[0]===draft[1])draft[1]='';update()};
 $('#secondary').onchange=e=>{draft[1]=e.target.value;update()};
 $('#cancel').onclick=()=>modal.close();
 modal.onclose=()=>paint(current);
 modal.querySelector('form').onsubmit=async e=>{
  e.preventDefault();if(!canEdit()||draft.some(unresolved)||(!draft[0]&&draft[1]))return;
  const button=modal.querySelector('[type=submit]');
  button.disabled=true;
  try {
    const result=await fetch('/characters/specs',{method:'POST',redirect:'error',
      body:new URLSearchParams({...edit,mainSpec:variant(draft[0])?.spec || '',mainRole:variant(draft[0])?.role || '',
        offSpec:variant(draft[1])?.spec || '',offRole:variant(draft[1])?.role || ''})});
    if(result.ok){location.reload();return}
  } catch { /* Keep the draft open on failure. */ }
  button.disabled=false;
  $('#reason').textContent='Could not save. Refresh your session and guild roster, then try again.';
 };
 update();modal.showModal();
}
render();
if(location.hash==="#set-spec" && canEdit()){
  history.replaceState(null,"",location.pathname+location.search);
  openEditor();
}
