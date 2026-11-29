/* plus+ Football Intelligence: original, limited-data tools. */
(() => {
  'use strict';
  const D=globalThis.PlusMatchData;
  const $id=id=>document.getElementById(id);
  const make=(tag,value,cls)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=String(value);if(cls)n.className=cls;return n};
  const rate=r=>r[3]/r[1];
  const gd=r=>r[2]/r[1];
  const rank=rows=>rows.filter(r=>r[1]>0).slice().sort((a,b)=>rate(b)-rate(a)||gd(b)-gd(a)||a[0].localeCompare(b[0]));
  const league=$id('intelLeague'),home=$id('intelHome'),away=$id('intelAway'),result=$id('intelComparison'),ranking=$id('intelRanking');
  function compare(){
    const rows=leagues[league.value].rows;
    const a=rows.find(r=>r[0]===home.value),b=rows.find(r=>r[0]===away.value);
    result.replaceChildren();
    if(!a||!b||a===b){result.append(make('p','Pilih dua kelab berbeza.'));return}
    const table=make('table',undefined,'standings-table');
    const head=make('thead'),hr=make('tr');
    for(const v of ['Metrik',a[0],b[0]])hr.append(make('th',v));head.append(hr);table.append(head);
    const body=make('tbody');
    for(const row of [['Perlawanan',a[1],b[1]],['Mata',a[3],b[3]],['Mata / perlawanan',rate(a).toFixed(2),rate(b).toFixed(2)],['Beza gol / perlawanan',gd(a).toFixed(2),gd(b).toFixed(2)]]){
      const tr=make('tr');row.forEach(v=>tr.append(make('td',v)));body.append(tr);
    }
    table.append(body);result.append(table);
    const delta=rate(a)-rate(b);
    result.append(make('strong',Math.abs(delta)<0.001?'Kedua-dua kelab mencatat purata mata sama.':(delta>0?a[0]:b[0])+' mendahului pada purata mata.'));
    result.append(make('p','Ini perbandingan rekod sejarah, bukan ramalan keputusan atau kebarangkalian menang. Data gol dijaringkan, kecederaan dan prestasi terkini tidak tersedia.','standings-note'));
  }
  function updateLeague(){
    const l=leagues[league.value];if(!l)return;
    const rows=rank(l.rows);ranking.replaceChildren();
    for(const [i,r] of rows.slice(0,5).entries()){
      const line=make('div',undefined,'intel-rank-row');const label=make('div',undefined,'intel-rank-label');
      label.append(make('span',String(i+1).padStart(2,'0')),make('strong',r[0]),make('b',rate(r).toFixed(2)));
      const bar=make('progress');bar.max=3;bar.value=Math.max(0,Math.min(3,rate(r)));bar.setAttribute('aria-label','Mata per perlawanan '+r[0]);line.append(label,bar);ranking.append(line);
    }
    for(const select of [home,away])select.replaceChildren(...rows.map(r=>{const o=make('option',r[0]);o.value=r[0];return o}));
    away.selectedIndex=rows.length>1?1:0;
    $id('intelSource').textContent=''+(l.updated?'Semakan '+l.updated+' · ':'Snapshot 29 Nov 2026 · ')+l.source;
    compare();
  }
  league.addEventListener('change',updateLeague);home.addEventListener('change',compare);away.addEventListener('change',compare);updateLeague();
  const strip=$id('scoreStrip'),status=$id('scoreStripStatus'),select=$id('stripLeague'),refresh=$id('stripRefresh');
  let request=0,expiry,loaded=false;
  function clear(message){request++;clearTimeout(expiry);strip.replaceChildren();status.textContent=message;refresh.disabled=false;}
  async function load(){
    clear('Menyemak sampel perlawanan…');const token=request,id=select.value,l=D.leagues[id];loaded=true;
    if(!navigator.onLine){clear('Di luar talian. Skor memerlukan internet.');return}
    if(!l?.sportsId){clear('Liputan Liga Super belum disahkan. Semak Match Centre untuk API manual.');return}
    refresh.disabled=true;
    const paths=['eventspastleague.php?id='+id,'eventsnextleague.php?id='+id];
    const responses=await Promise.allSettled(paths.map(sportsGet));
    if(token!==request||!navigator.onLine)return;
    refresh.disabled=false;
    const valid=responses.flatMap((r,i)=>r.status==='fulfilled'?[{data:r.value,at:sportsCache.get(paths[i])?.at||Date.now()}]:[]);
    let matches=D.unique(valid.flatMap(r=>(r.data.events||[]).map(raw=>D.normalize(raw,'sports',l,r.at))));
    const now=Date.now(),today=D.dayMY(now);
    if(id==='4792'&&!matches.some(m=>Math.abs(Date.parse(m.date)-Date.parse(today))<=86400000)) { const nearby=mslSnapshot.filter(r=>Math.abs(Date.parse(r[0])-Date.parse(today))<=86400000); if(nearby.length){renderMslStrip(nearby);return} }
    const recent=matches.filter(m=>m.date===today||m.date===D.shiftDay(today,-1)||m.date===D.shiftDay(today,1));
    const display=(recent.length?recent:matches).slice(0,8);
    status.textContent=!valid.length?'Sumber tidak dapat dicapai.':display.length?'Sampel TheSportsDB · bukan live masa nyata'+(valid.length<2?' · sebahagian data gagal':''):'Tiada rekod dalam sampel.';
    for(const m of display){
      const card=make('a',undefined,'strip-card');card.href='#skor';card.addEventListener('click',()=>{location.hash='skor';showView('skor');loadScores(id)});
      const group=D.groupFor(m,now);const scores=group==='finished'&&m.homeScore!==null&&m.awayScore!==null;
      card.append(make('small',m.date+' · '+(group==='finished'?'TAMAT':group==='upcoming'?D.timeMY(m.kickoff):'STATUS BELUM DISAHKAN')));
      for(const [name,score] of [[m.home,m.homeScore],[m.away,m.awayScore]]){const row=make('div');row.append(make('strong',name),make('b',scores?score:'—'));card.append(row)}
      strip.append(card);
    }
    if(valid.length)expiry=setTimeout(()=>clear('Sampel telah luput. Tekan semak semula.'),Math.max(1,sportsTTL-(Date.now()-Math.min(...valid.map(r=>r.at)))));
  }
  const mslSnapshot=[["2026-11-27","20:15","DPMM FC","Kelantan Red Warrior FC",5,0],["2026-11-28","16:45","Negeri Sembilan FC","Terengganu FC",1,2],["2026-11-28","17:00","Sabah FC","Selangor FC",2,4],["2026-11-29","21:00","Star City FC","Kuala Lumpur City FC",null,null],["2026-12-04","21:00","Kelantan Red Warrior FC","Negeri Sembilan FC",null,null],["2026-12-05","16:45","Penang FC","Star City FC",null,null],["2026-12-05","17:00","Sabah FC","Melaka FC",null,null],["2026-12-05","20:15","Selangor FC","DPMM FC",null,null],["2026-12-06","20:15","Johor Darul Ta'zim","Kuala Lumpur City FC",null,null]];
  function renderMslStrip(rows){
    status.textContent='Jadual MFL / keputusan disemak 29 Nov 2026 · bukan LIVE';
    for(const r of rows){const [date,time,a,b,x,y]=r;const card=make('a',undefined,'strip-card');card.href="https://files.malaysianfootballleague.com/wp-content/uploads/2026/11/JADUAL-PERLAWANAN-UNIFI-LIGA-SUPER-2026-2027-LS1-LS22-KEMASKINI-19112026.pdf";card.target='_blank';card.rel='noopener noreferrer';card.append(make('small',date+' · '+(x!==null?'TAMAT (snapshot)':time+' MYT · jadual')));for(const [name,score] of [[a,x],[b,y]]){const row=make('div');row.append(make('strong',name),make('b',score===null?'—':score));card.append(row)}strip.append(card)}
  }
  const tableIds={msl:'4792',epl:'4328',ucl:'4480'};
  const pendingTables=new Map();
  async function refreshTable(key){
    if(!navigator.onLine||!tableIds[key]||pendingTables.has(key))return;
    pendingTables.set(key,true);
    try{
      const data=await sportsGet('lookuptable.php?l='+tableIds[key]+'&s=2026-2027');
      const l=leagues[key],table=data.table;
      if(!Array.isArray(table)||table.length!==l.rows.length)return;
      const parsed=table.map(t=>[t.strTeam,Number(t.intPlayed),Number(t.intGoalDifference),Number(t.intPoints),Number(t.intRank)]);
      if(parsed.some((r,i)=>typeof r[0]!=='string'||!r[0].trim()||![r[1],r[2],r[3],r[4]].every(Number.isInteger)||r[1]<0||r[3]<0||r[4]<1||r[4]>table.length||String(table[i].idLeague||'')!==tableIds[key]||table[i].strSeason!=='2026-2027')||new Set(parsed.map(r=>r[4])).size!==table.length||new Set(parsed.map(r=>r[0])).size!==table.length)return;
      if(parsed.reduce((a,r)=>a+r[1],0)<l.rows.reduce((a,r)=>a+r[1],0))return;
      l.rows=parsed.sort((a,b)=>a[4]-b[4]).map(r=>r.slice(0,4));l.source='TheSportsDB · musim 2026/27';l.updated=D.dayMY();
      if(league.value===key)updateLeague();
      if(document.querySelector('[data-league][aria-pressed="true"]')?.dataset.league===key)showLeague(key);
    }catch{}finally{pendingTables.delete(key)}
  }
  league.addEventListener('change',()=>refreshTable(league.value));
  document.querySelectorAll('[data-league]').forEach(b=>b.addEventListener('click',()=>refreshTable(b.dataset.league)));
  refreshTable(league.value);
  refresh.addEventListener('click',load);select.addEventListener('change',load);
  window.addEventListener('offline',()=>clear('Di luar talian. Skor memerlukan internet.'));
  window.addEventListener('pageshow',()=>{if(loaded&&!navigator.onLine)clear('Di luar talian.')});
  if(navigator.onLine&&!$id('homeLead').hidden)load();
})();
