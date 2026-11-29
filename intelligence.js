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
    $id('intelSource').textContent='Snapshot 11 Nov 2026 · '+l.source;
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
    const matches=D.unique(valid.flatMap(r=>(r.data.events||[]).map(raw=>D.normalize(raw,'sports',l,r.at))));
    const now=Date.now(),today=D.dayMY(now);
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
  refresh.addEventListener('click',load);select.addEventListener('change',load);
  window.addEventListener('offline',()=>clear('Di luar talian. Skor memerlukan internet.'));
  window.addEventListener('pageshow',()=>{if(loaded&&!navigator.onLine)clear('Di luar talian.')});
  if(navigator.onLine&&!$id('homeLead').hidden)load();
})();
