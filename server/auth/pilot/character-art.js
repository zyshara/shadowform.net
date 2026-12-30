export const sceneSpecs = {
  Priest:["Shadow Magic","Holy","Discipline"],
  Druid:["Feral Combat","Restoration","Balance"]
};

export function specLandscape(cls,main,off){
  const allowed=sceneSpecs[cls];
  if(!Array.isArray(allowed))return "";
  const normalize=s=>s==="Feral Combat (Bear)"||s==="Feral Combat (Cat)"?"Feral Combat":s;
  main=normalize(main);
  off=normalize(off);
  if(!allowed.includes(main))return "";
  const pair=off!==main && allowed.includes(off);
  return pair?layer(main,"first",cls==="Druid")+layer(off,"second",cls==="Druid"):layer(main,"only",cls==="Druid");
}
function layer(spec,side,alt){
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
