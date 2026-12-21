// Berita kini disimpan dalam news-data.js (dimuatkan sebelum fail ini).
const sportsCache=new Map();const sportsTTL=120000;// Explicit, opt-in API-Football check: do not exhaust the free daily quota on page loads.
const apiDate=document.getElementById('apiMatchDate');
const apiCheck=document.getElementById('apiMatchCheck');
const apiResults=document.getElementById('apiMatchResults');
const todayMY=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
apiDate.value=todayMY;
let apiRequestVersion=0,apiBlockedUntil=0,apiCooldownTimer;
function apiCooldown(seconds){
 apiBlockedUntil=Date.now()+Math.max(60,Math.min(86400,seconds||60))*1000;
 apiCheck.disabled=true;apiCheck.textContent='TUNGGU '+Math.ceil((apiBlockedUntil-Date.now())/1000)+' SAAT';
 clearTimeout(apiCooldownTimer);apiCooldownTimer=setTimeout(()=>{apiCheck.disabled=!navigator.onLine;apiCheck.textContent='SEMAK TARIKH'},apiBlockedUntil-Date.now());
}
apiCheck.addEventListener('click',async()=>{
  if(!navigator.onLine){apiResults.replaceChildren(safeText('p','Di luar talian. Skor memerlukan sambungan internet.'));return}
  if(Date.now()<apiBlockedUntil)return;
  const requestVersion=++apiRequestVersion;
  const date=apiDate.value;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T00:00:00Z'))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date){apiResults.replaceChildren(safeText('p','Pilih tarikh yang sah.'));return}
  apiCooldown(60);
  apiResults.replaceChildren(safeText('p','Sedang menyemak data API-Football...'));
  try{
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    let res;
    try{res=await fetch('/api/football?endpoint=fixtures&date='+encodeURIComponent(date),{signal:controller.signal})}finally{clearTimeout(timeout)}
    const data=await res.json();
    if(requestVersion!==apiRequestVersion||!navigator.onLine)return;
    apiResults.replaceChildren();
    if(!res.ok){if(res.status===429){const retry=res.headers.get('Retry-After');const seconds=/^\d+$/.test(retry||'')?Number(retry):Math.ceil((Date.parse(retry)-Date.now())/1000);apiCooldown(Number.isFinite(seconds)?seconds:60)}apiResults.append(safeText('p',res.status===429?'Had semakan sementara dicapai. Cuba lagi kemudian.':res.status===422?'Tarikh atau data tidak dibenarkan dalam pelan percuma.':'Data tidak tersedia buat masa ini.'));return}
    if(!Array.isArray(data?.response)){apiResults.append(safeText('p','Respons API tidak sah. Tiada skor dipaparkan.'));return}
    const matches=data.response;
    matchCentre.acceptAPI(data,date);
    apiResults.append(safeText('p','Tarikh pertanyaan sumber UTC '+date+' · '+matches.length+' rekod API-Football. Match Centre menapis tarikh MYT; liputan sempadan hari mungkin tidak lengkap.'));
    if(!matches.length){apiResults.append(safeText('p','Tiada perlawanan dipulangkan oleh API. Ini tidak bermakna tiada perlawanan berlangsung.'));return}
    apiResults.append(safeText('p','Lihat kad Match Centre di atas untuk rekod sah mengikut liga dan tarikh MYT. Medan yang tidak lengkap tidak direka.'));
  }catch{apiResults.replaceChildren(safeText('p','Sambungan gagal atau tamat masa. Cuba lagi kemudian.'))}
  finally{if(requestVersion===apiRequestVersion)apiCheck.disabled=!navigator.onLine||Date.now()<apiBlockedUntil}
});
const sportsBase='https://www.thesportsdb.com/api/v1/json/123/';
const sportsPending=new Map();
let sportsEpoch=0;
async function sportsGet(path){
 if(!navigator.onLine)throw Error('Offline');
 const epoch=sportsEpoch;
 const cached=sportsCache.get(path);if(cached&&Date.now()-cached.at<sportsTTL)return cached.data;
 if(sportsPending.has(path))return sportsPending.get(path);
 const work=(async()=>{const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),9000);
 try{const res=await fetch(sportsBase+path,{signal:controller.signal,cache:'no-store'});if(!res.ok)throw Error('API unavailable');const data=await res.json();if(!data||typeof data!=='object')throw Error('Invalid data');if(/^events(?:next|past)league\.php/.test(path)&&!(data.events===null||Array.isArray(data.events)))throw Error('Invalid event collection');if(/^searchplayers\.php/.test(path)&&!(data.player===null||Array.isArray(data.player)))throw Error('Invalid player collection');if(!navigator.onLine||epoch!==sportsEpoch)throw Error('Offline');sportsCache.set(path,{at:Date.now(),data});return data}finally{clearTimeout(timer)}})();
 sportsPending.set(path,work);try{return await work}finally{if(sportsPending.get(path)===work)sportsPending.delete(path)}
}
function showLoading(box,message){const state=document.createElement('div');state.className='loading-state';state.setAttribute('role','status');state.append(safeText('p',message));for(let i=0;i<3;i++){const line=document.createElement('div');line.className='skeleton';line.setAttribute('aria-hidden','true');state.append(line)}box.replaceChildren(state);box.setAttribute('aria-busy','true')}
function showError(box,message,retry){const state=document.createElement('div');state.className='error-state';state.setAttribute('role','alert');state.append(safeText('strong','Sambungan tergendala'),safeText('p',message));const button=safeText('button','CUBA LAGI ↗');button.type='button';button.className='pill';button.addEventListener('click',retry);state.append(button);box.replaceChildren(state);box.setAttribute('aria-busy','false')}
let scoreRequest=0,fixtureRequest=0;
function safeText(tag,value){const e=document.createElement(tag);e.textContent=String(value??'—');return e}function loadScores(league){return matchCentre.loadLeague(league)}
const matchCentre=PlusMatchCentre.create({sportsGet,sportsCache,sportsTTL});
document.querySelectorAll('[data-score]').forEach(b=>b.addEventListener('click',()=>loadScores(b.dataset.score)));document.getElementById('playerSearch').addEventListener('click',async()=>{const q=document.getElementById('playerName').value.trim();const box=document.getElementById('playerResults');if(!q){box.replaceChildren(safeText('p','Masukkan nama pemain.'));return}box.replaceChildren(safeText('p','Sedang mencari...'));try{const d=await sportsGet('searchplayers.php?p='+encodeURIComponent(q));const players=(d.player||[]).slice(0,5);box.replaceChildren();if(!players.length){box.append(safeText('p','Tiada pemain ditemui dalam liputan percuma.'));return}players.forEach(p=>{const div=document.createElement('p');div.append(safeText('strong',p.strPlayer||'Pemain'),safeText('span',' · '+(p.strTeam||'Pasukan tidak tersedia')+' · '+(p.strPosition||'Posisi tidak tersedia')));box.append(div)})}catch(e){box.replaceChildren(safeText('p','Carian tidak tersedia sekarang.'))}});
const fixtureInfo={epl:{name:'Premier League',id:'4328',url:'https://www.premierleague.com/en/fixtures'},ucl:{name:'UEFA Champions League',id:'4480',url:'https://www.uefa.com/uefachampionsleague/fixtures-results/'},msl:{name:'Liga Super Malaysia',id:'4792',url:'https://www.malaysianfootballleague.com/'}};async function showFixtures(id){const token=++fixtureRequest;const f=fixtureInfo[id];if(!f)return;document.querySelectorAll('[data-fixture]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fixture===id)));const el=document.getElementById('fixturesContent');showLoading(el,'Sedang menyemak jadual…');const now=new Date(),day=(now.getDay()+6)%7,start=new Date(now.getFullYear(),now.getMonth(),now.getDate()-day),end=new Date(start);end.setDate(start.getDate()+7);const fmt=d=>d.toLocaleDateString('ms-MY',{day:'numeric',month:'short',year:'numeric'});const title=safeText('h3',f.name+' · '+fmt(start)+' – '+fmt(new Date(end.getTime()-86400000)));const link=document.createElement('a');link.href=f.url;link.target='_blank';link.rel='noopener noreferrer';link.className='pill';link.textContent='SEMAK SUMBER RASMI ↗';if(!f.id){el.setAttribute('aria-busy','false');el.replaceChildren(title,safeText('p','Liputan automatik Liga Super belum disahkan. Semak jadual rasmi; tiada perlawanan direka.'),link);return}try{const d=await sportsGet('eventsnextleague.php?id='+f.id);if(token!==fixtureRequest)return;el.setAttribute('aria-busy','false');const rows=(d.events||[]).filter(e=>e.dateEvent&&e.strHomeTeam&&e.strAwayTeam).filter(e=>{const date=new Date(e.dateEvent+'T12:00:00');return date>=start&&date<end});el.replaceChildren(title);if(!rows.length&&id==='msl'){renderMalaysiaFixtures(el,start,end,title,link);return}if(!rows.length){el.append(safeText('p','Tiada perlawanan minggu ini dalam sampel API. Liputan percuma sangat terhad; sila semak jadual rasmi untuk senarai penuh.'))}else{const table=document.createElement('table');table.className='standings-table';rows.forEach(e=>{const tr=document.createElement('tr');tr.append(safeText('td',e.dateEvent),safeText('td',e.strHomeTeam+' vs '+e.strAwayTeam),safeText('td',e.strTime?e.strTime.slice(0,5)+' UTC':'Masa belum tersedia'));table.append(tr)});el.append(table)}el.append(link,safeText('p','Data terhad: API percuma boleh memulangkan hanya satu perlawanan. Waktu sumber UTC, tertakluk kepada perubahan.'))}catch(e){if(token===fixtureRequest){if(id==='msl'&&navigator.onLine){renderMalaysiaFixtures(el,start,end,title,link);return}showError(el,'Jadual tidak dapat dimuatkan. Anda juga boleh menyemak sumber rasmi.',()=>showFixtures(id));el.append(link)}}}function renderMalaysiaFixtures(el,start,end,title,link){const D=PlusMatchData;const from=D.dayMY(start.getTime()),to=D.dayMY(end.getTime());const rows=D.malaysiaMatches().filter(m=>m.date>=from&&m.date<to);el.setAttribute('aria-busy','false');el.replaceChildren(title,safeText('p','Jadual MFL / keputusan snapshot 29 Nov 2026. Bukan LIVE; jadual mungkin berubah.'));if(!rows.length)el.append(safeText('p','Tiada rekod untuk minggu ini dalam snapshot.'));else{const table=document.createElement('table');table.className='standings-table';for(const m of rows){const tr=document.createElement('tr');tr.append(safeText('td',m.date),safeText('td',m.home+' vs '+m.away),safeText('td',m.group==='finished'?m.homeScore+' – '+m.awayScore:D.timeMY(m.kickoff)));table.append(tr)}el.append(table)}link.href=D.malaysiaScheduleURL;el.append(link)}
document.querySelectorAll('[data-fixture]').forEach(b=>b.addEventListener('click',()=>showFixtures(b.dataset.fixture)));
const leagues={"epl":{"name":"Premier League (EPL)","url":"https://scoremondo.com/en/competition/england-premier-league-538/standings","source":"ScoreMondo (29 Nov 2026)","rows":[["Arsenal",11,10,28],["Brighton",11,17,22],["Manchester City",11,8,22],["Liverpool",11,8,21],["Brentford",12,13,20],["Leeds United",12,8,20],["Bournemouth",11,4,18],["Chelsea",12,-1,16],["Everton",11,-2,16],["Tottenham",11,1,15],["Aston Villa",12,-3,15],["Hull City",11,2,14],["Newcastle",11,-3,13],["Nottingham Forest",12,-5,12],["Ipswich Town",12,-7,12],["Coventry City",12,-11,12],["Fulham",11,-2,11],["Sunderland",11,-9,9],["Manchester United",12,-13,8],["Crystal Palace",11,-15,7]]},"ucl":{"name":"UEFA Champions League (UCL)","url":"https://scoremondo.com/en/competition/europe-uefa-champions-league-566/standings","source":"ScoreMondo (29 Nov 2026)","rows":[["Real Madrid",5,10,15],["PSG",5,15,13],["Como",5,14,12],["Barcelona",5,11,12],["Liverpool",5,7,12],["Real Betis",5,4,12],["Arsenal",5,5,11],["Manchester City",5,5,10],["Sporting CP",5,4,10],["Borussia Dortmund",5,2,10],["Aston Villa",5,5,9],["Inter Milan",5,4,9],["Club Brugge",5,1,9],["Galatasaray",5,0,9],["Bayern Munich",5,6,8],["Fenerbahce",5,-4,8],["Stuttgart",5,1,7],["Atletico Madrid",5,1,7],["Manchester United",5,0,7],["Bodo/Glimt",5,-4,7],["LASK Linz",5,0,6],["Porto",5,0,6],["RB Leipzig",5,-4,6],["Villarreal",5,-5,6],["AS Roma",5,2,5],["Shakhtar Donetsk",5,-1,4],["Viking",5,-3,4],["Napoli",5,-5,4],["Lille",5,-5,4],["PSV",5,-5,4],["AEK Athens",5,-7,3],["Feyenoord",5,-8,3],["Sabah FK",5,-9,3],["Lens",5,-14,3],["Slavia Prague",5,-5,1],["Slovan Bratislava",5,-18,0]]},"msl":{"name":"Liga Super Malaysia","url":"https://zeanball.online/en/table/malaysia-super-league/","source":"ScoreZone 27 Nov + keputusan 27–28 Nov (disemak 29 Nov 2026)","rows":[["Selangor",7,15,21],["Johor Darul Ta'zim",6,28,18],["Brunei DPMM",8,7,18],["Kuching City",7,12,15],["Sabah",8,0,10],["Melaka FC",7,-2,10],["Terengganu",8,-5,8],["Penang",7,-4,7],["Star City",7,-7,6],["Kuala Lumpur City",7,-11,6],["Negeri Sembilan",8,-6,5],["Kelantan Red Warrior",8,-27,3]]}};
function showLeague(id){const l=leagues[id];if(!l)return;document.querySelectorAll('[data-league]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.league===id)));const box=document.getElementById('standingsContent');box.replaceChildren();const h=document.createElement('h3');h.textContent=l.name;box.append(h);const note=document.createElement('p');note.className='standings-note';note.textContent='Kedudukan musim 2026/27 — '+(l.updated?'Data pembekal diperiksa '+l.updated:'snapshot disemak 29 Nov 2026')+'. Bukan data langsung; untuk kedudukan terkini, buka sumber.';box.append(note);const wrap=document.createElement('div');wrap.style.overflowX='auto';const table=document.createElement('table');table.className='standings-table';const head=document.createElement('thead');const hr=document.createElement('tr');['#','Kelab','P','GD','Mata'].forEach(x=>{const th=document.createElement('th');th.textContent=x;hr.append(th)});head.append(hr);table.append(head);const body=document.createElement('tbody');l.rows.forEach((r,i)=>{const tr=document.createElement('tr');[i+1,r[0],r[1],r[2]>0?'+'+r[2]:r[2],r[3]].forEach(v=>{const td=document.createElement('td');td.textContent=String(v);tr.append(td)});body.append(tr)});table.append(body);wrap.append(table);box.append(wrap);const a=document.createElement('a');a.className='pill';a.href=l.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='LIHAT KEDUDUKAN TERKINI ↗';box.append(a);const small=document.createElement('p');small.className='standings-note';small.textContent='Sumber: '+l.source;box.append(small)}
document.querySelectorAll('[data-league]').forEach(b=>b.addEventListener('click',()=>showLeague(b.dataset.league)));
const menuToggle=document.getElementById('menuToggle'),quickMenu=document.getElementById('quickMenu');function closeQuickMenu(){quickMenu.hidden=true;menuToggle.setAttribute('aria-expanded','false')}menuToggle.addEventListener('click',()=>{const opening=quickMenu.hidden;quickMenu.hidden=!opening;menuToggle.setAttribute('aria-expanded',String(opening))});quickMenu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>closeQuickMenu()));document.addEventListener('click',e=>{if(!e.target.closest('.quick-nav'))closeQuickMenu()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeQuickMenu()});
const categories=['Semua','Malaysia','EPL','UCL','Antarabangsa'];
let active='Semua';
const $=id=>document.getElementById(id);
const MONTHS={jan:0,feb:1,mac:2,apr:3,mei:4,jun:5,jul:6,ogo:7,ogos:7,sep:8,okt:9,nov:10,dis:11};
function newsDay(d){const m=/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(String(d||'').trim());if(!m)return null;const mo=MONTHS[m[2].toLowerCase()];return mo===undefined?null:Date.UTC(+m[3],mo,+m[1])}
function isFresh(n){const day=newsDay(n.date);if(day===null)return false;const now=new Date(Date.now()+8*3600000);const today=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate());return today-day<=86400000&&today>=day}
const articleURL=id=>location.origin+location.pathname+'#berita-'+id;
const catSlug=c=>({'Malaysia':'malaysia','EPL':'epl','UCL':'ucl','Antarabangsa':'intl'})[c]||'other';
function artFor(n,priority=false,context='card'){
 const art=document.createElement('div');art.className='art '+n.theme+' cat-'+catSlug(n.category);
 const logo=safeText('span','plus+');logo.className='art-logo';
 const cover=safeText('strong',n.cover.replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]+>/g,'').replace(/(\d)\s*[–-]\s*(\d)/g,'$1\u2060–\u2060$2'));art.append(logo,cover);
 const image=n.image||(n.id===1?'https://commons.wikimedia.org/wiki/Special:FilePath/Malaysia_fans_waving_flag.jpg':'');
 if(image){const img=document.createElement('img');img.alt=n.photo?.alt||n.title;img.width=n.photo?.width||1080;img.height=n.photo?.height||1080;img.loading=priority?'eager':'lazy';img.decoding='async';if(priority)img.fetchPriority='high';
  if(n.photo){art.classList.add('photo-art');img.srcset=n.photo.srcset;img.sizes=context==='modal'?'(min-width:730px) 660px, 100vw':'(min-width:1000px) 400px, (min-width:641px) 50vw, 100vw';img.style.objectFit=n.photo.fit;img.style.objectPosition=n.photo.position;}
  img.onload=()=>{logo.hidden=true;cover.hidden=true;art.classList.remove('image-failed')};
  img.onerror=()=>{img.remove();logo.hidden=false;cover.hidden=false;art.classList.add('image-failed')};
  if(n.id===1)art.classList.add('has-photo');img.src=image;art.append(img)}
 return art;
}
function photoCredit(n){
 const credit=document.createElement('figcaption');credit.className='photo-credit';
 credit.append(safeText('span',n.photo.caption+' '));
 const source=safeText('a',n.photo.author+(n.photo.sourceUrl.startsWith('https://commons.wikimedia.org/')?' / Wikimedia Commons':''));source.href=n.photo.sourceUrl;source.target='_blank';source.rel='noopener noreferrer';
 const license=safeText('a',n.photo.license);license.href=n.photo.licenseUrl;license.target='_blank';license.rel='noopener noreferrer';
 credit.append(source,document.createTextNode(' · '),license,document.createTextNode(' · WebP/saiz diubah; bingkai paparan mungkin dipotong.'));
 return credit;
}
function storyFor(n,featured=false){
 const card=document.createElement('article');card.className=(featured?'featured-story':'story')+' cat-'+catSlug(n.category);card.dataset.article=String(n.id);
 card.addEventListener('click',e=>{if(!e.target.closest('a,button'))openArticle(n.id)});
 if(n.photo){const figure=document.createElement('figure');figure.className='story-photo';figure.append(artFor(n,featured),photoCredit(n));card.append(figure)}else card.append(artFor(n,featured));
 const body=document.createElement('div');body.className='body';const cat=safeText('span',n.category);cat.className='cat';
 const title=safeText('h2',n.title),summary=safeText('p',n.summary);const meta=document.createElement('div');meta.className='meta';
 const button=safeText('button','BACA →');button.type='button';button.className='pill';button.dataset.id=String(n.id);button.setAttribute('aria-label','Baca: '+n.title);button.addEventListener('click',()=>openArticle(n.id));
 const date=safeText('span',n.date);if(isFresh(n)){const badge=safeText('b','BARU');badge.className='fresh-badge';date.prepend(badge,' ')}
 meta.append(date,button);const source=safeText('div','Sumber: '+(n.source||'Bernama · RTM'));source.className='source';body.append(cat,title,summary,meta,source);
 if(n.id===1){const credit=safeText('div','Gambar hiasan penyokong Malaysia (2017) · ');credit.className='photo-credit';const link=safeText('a','Qaedi Shamsuddin / CC BY 2.0');link.href='https://commons.wikimedia.org/wiki/File:Malaysia_fans_waving_flag.jpg';link.target='_blank';link.rel='noopener noreferrer';credit.append(link);body.append(credit)}
 card.append(body);return card;
}
function renderFilters(){
 $('filters').replaceChildren(...categories.map(c=>{const b=safeText('button',c);b.type='button';b.className='filter'+(c===active?' active':'');b.dataset.cat=c;b.setAttribute('aria-pressed',String(c===active));b.addEventListener('click',()=>chooseCategory(c));return b}));
 document.querySelectorAll('[data-nav]').forEach(a=>a.setAttribute('aria-current',String(a.dataset.nav===active)));
}
const PAGE_SIZE=10;let shown=PAGE_SIZE,featuredId=null;
function renderArticles(){
 const q=$('search').value.toLocaleLowerCase('ms');const onHome=active==='Semua'&&!q;const list=news.filter(n=>n.verified&&!(onHome&&n.id===featuredId)&&(active==='Semua'||n.category===active)&&[n.title,n.summary,n.category].join(' ').toLocaleLowerCase('ms').includes(q));
 $('articles').replaceChildren(...list.slice(0,shown).map(n=>storyFor(n)));$('empty').hidden=list.length>0;$('storyCount').textContent=(list.length+(onHome&&featuredId!==null?1:0))+' BERITA';
 const more=$('loadMore');more.hidden=list.length<=shown;more.textContent='Muat lagi berita ('+(list.length-shown)+')';
 $('homeLead').hidden=active!=='Semua'||q.length>0;
}
function chooseCategory(category){active=category;shown=PAGE_SIZE;renderFilters();renderArticles();if(location.hash!=='#berita')location.hash='berita';showView('berita');}
const views=['berita','skor','perlawanan','kedudukan','statistik','tentang'];
const loadedViews=new Set();
function showView(id){
 if(!views.includes(id))id='berita';
 views.forEach(view=>$(view).hidden=view!==id);
 $('homeLead').hidden=id!=='berita'||active!=='Semua'||$('search').value.length>0;
 document.querySelectorAll('[data-view]').forEach(a=>{if(a.dataset.view===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(!loadedViews.has(id)){loadedViews.add(id);if(id==='skor')loadScores('4792');if(id==='perlawanan')showFixtures('msl');}
 window.scrollTo({top:0,behavior:'auto'});
}
function renderLead(){
 const published=news.filter(n=>n.verified);const latest=published[0];const featured=published.slice(0,5).find(n=>n.image)||latest;featuredId=featured.id;
 $('featuredStory').replaceChildren(storyFor(featured,true));
 $('editionDate').textContent='KEMAS KINI · '+latest.date.toUpperCase();
 $('breakingStory').textContent=latest.title+' · '+latest.date;
 $('breakingStory').addEventListener('click',()=>openArticle(latest.id));
 $('headlineBriefs').replaceChildren(...published.slice(0,3).map((n,i)=>{const row=document.createElement('div');row.className='brief-item';const index=safeText('span',String(i+1).padStart(2,'0'));index.className='brief-index';const b=safeText('button',n.title);b.type='button';b.append(safeText('small',n.category+' · '+n.date));b.addEventListener('click',()=>openArticle(n.id));row.append(index,b);return row}));
}
let articleTrigger;
function openArticle(id,fromHistory=false){
 const n=news.find(x=>x.id===id);if(!n)return;if(!$('modal').classList.contains('open'))articleTrigger=document.activeElement;
 if(!fromHistory&&location.hash!=='#berita-'+id)history.pushState({article:id,depth:(history.state?.article?history.state.depth:0)+1},'','#berita-'+id);
 document.title=n.title+' | plus+ Football';$('shareStatus').textContent='';
 $('shareArticle').onclick=()=>shareArticle(n);$('whatsappArticle').href='https://wa.me/?text='+encodeURIComponent(n.title+' '+articleURL(n.id));
 $('modalCat').textContent=n.category;$('modalTitle').textContent=n.title;$('modalMeta').textContent=n.date;$('articleNotice').hidden=!!n.verified;
 const media=$('modalMedia');media.replaceChildren();media.hidden=true;
 if(n.image){const figure=document.createElement('figure');figure.className='modal-photo';figure.append(artFor(n,false,'modal'));if(n.photo)figure.append(photoCredit(n));media.append(figure);media.hidden=false;}
 $('modalText').replaceChildren(...n.content.map(text=>{const p=document.createElement('p');const match=text.match(/^(.*?): (https:\/\/\S+)$/);if(match){const a=safeText('a',match[1]+' ↗');a.href=match[2];a.target='_blank';a.rel='noopener noreferrer';p.append(a)}else p.textContent=text;return p}));
 renderRelated(n);$('modal').scrollTop=0;
 $('modal').classList.add('open');document.body.style.overflow='hidden';$('main').inert=true;document.querySelector('.top').inert=true;$('close').focus();
}
const BASE_TITLE=document.title;
async function shareArticle(n){
 const url=articleURL(n.id);
 try{if(navigator.share){await navigator.share({title:n.title,text:n.summary,url});return}
  await navigator.clipboard.writeText(url);$('shareStatus').textContent='Pautan disalin ✓';}
 catch(e){if(e?.name!=='AbortError')$('shareStatus').textContent='Salin pautan: '+url}
}
function renderRelated(n){
 const pool=news.filter(x=>x.verified&&x.id!==n.id);
 const picks=[...pool.filter(x=>x.category===n.category),...pool.filter(x=>x.category!==n.category)].slice(0,3);
 $('relatedList').replaceChildren(...picks.map(x=>{const b=document.createElement('button');b.type='button';b.className='related-item cat-'+catSlug(x.category);b.append(safeText('small',x.category+' · '+x.date),safeText('strong',x.title));b.addEventListener('click',()=>openArticle(x.id));return b}));
 $('modalRelated').hidden=!picks.length;
}
function requestClose(){
 if(history.state?.article)history.go(-history.state.depth);
 else{history.replaceState(null,'','#berita');closeArticle()}
}
function closeArticle(){
 if(!$('modal').classList.contains('open'))return;document.title=BASE_TITLE;
 $('modal').classList.remove('open');document.body.style.overflow='';$('main').inert=false;document.querySelector('.top').inert=false;if(articleTrigger?.isConnected)articleTrigger.focus();
}
$('close').onclick=requestClose;
$('modal').addEventListener('click',e=>{if(e.target===$('modal'))requestClose()});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('modal').classList.contains('open'))requestClose();
 if(e.key==='Tab'&&$('modal').classList.contains('open')){
  const items=[...$('modal').querySelectorAll('button,a[href]')];const first=items[0],last=items.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
 }
});
$('search').addEventListener('input',()=>{shown=PAGE_SIZE;renderArticles()});
$('loadMore').addEventListener('click',()=>{const first=shown;shown+=PAGE_SIZE;renderArticles();$('articles').children[first]?.querySelector('button')?.focus({preventScroll:true})});
document.querySelectorAll('[data-nav]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();chooseCategory(a.dataset.nav)}));
document.querySelectorAll('a[href^="#"]').forEach(a=>{if(a.dataset.nav||a.classList.contains('skip-link'))return;a.addEventListener('click',e=>{const id=a.hash.slice(1);if(!views.includes(id))return;e.preventDefault();if(location.hash!==a.hash)location.hash=id;showView(id);closeQuickMenu()})});
const visibleView=()=>views.find(v=>!$(v).hidden);
function route(){
 const hash=location.hash.slice(1),m=/^berita-(\d+)$/.exec(hash);
 if(m){if(visibleView()!=='berita')showView('berita');openArticle(Number(m[1]),true);return}
 if($('modal').classList.contains('open')){closeArticle();if((views.includes(hash)?hash:'berita')===visibleView())return}
 showView(hash);
}
window.addEventListener('hashchange',route);
$('year').textContent=new Date().getFullYear();renderLead();renderFilters();renderArticles();showLeague('msl');showView(location.hash.slice(1));{const m=/^#berita-(\d+)$/.exec(location.hash);if(m&&news.some(n=>n.id===Number(m[1]))){history.replaceState(null,'','#berita');openArticle(Number(m[1]))}}

// Match data is never presented from the service-worker offline cache. Also
// invalidate the page's short-lived memory cache and in-flight render tokens.
function footballDisconnected(){
 sportsEpoch++;sportsCache.clear();sportsPending.clear();scoreRequest++;fixtureRequest++;apiRequestVersion++;matchCentre.invalidate('Di luar talian. Data perlawanan memerlukan internet.');
 apiCheck.disabled=true;
 for(const id of ['scoreContent','fixturesContent','playerResults']){
  const box=$(id);box.replaceChildren(safeText('p','Di luar talian. Data perlawanan dan carian pemain memerlukan internet.'));
  box.setAttribute('aria-busy','false');box.classList.add('offline-data');
 }
 apiResults.replaceChildren(safeText('p','Di luar talian. Tiada skor tersimpan dipaparkan.'));
}
window.addEventListener('offline',footballDisconnected);
window.addEventListener('online',()=>{
 sportsEpoch++;sportsPending.clear();sportsCache.clear();apiCheck.disabled=Date.now()<apiBlockedUntil;
 const scoreLeague=document.querySelector('[data-score][aria-pressed="true"]')?.dataset.score||'4328';
 const fixtureLeague=document.querySelector('[data-fixture][aria-pressed="true"]')?.dataset.fixture||'epl';
 showError($('scoreContent'),'Sambungan pulih. Semak semula untuk mendapatkan data baharu.',()=>loadScores(scoreLeague));
 showError($('fixturesContent'),'Sambungan pulih. Semak semula jadual daripada pembekal.',()=>showFixtures(fixtureLeague));
 $('playerResults').replaceChildren(safeText('p','Sambungan pulih. Jalankan carian pemain semula.'));
 apiResults.replaceChildren();
});
if(!navigator.onLine)footballDisconnected();
// iOS can suspend tabs without delivering an offline event. Recheck on return
// and remove expired score/fixture panels rather than implying they are live.
function checkFootballFreshness(){
 if(!navigator.onLine){footballDisconnected();return}
 const scoreLeague=document.querySelector('[data-score][aria-pressed="true"]')?.dataset.score||'4328';
 const scoreAt=Math.min(sportsCache.get('eventsnextleague.php?id='+scoreLeague)?.at||Infinity,sportsCache.get('eventspastleague.php?id='+scoreLeague)?.at||Infinity);
 if(Date.now()-scoreAt>=sportsTTL){scoreRequest++;matchCentre.invalidate('Paparan perlawanan ini telah luput. Semak semula untuk data baharu.')}
 const fixtureLeague=document.querySelector('[data-fixture][aria-pressed="true"]')?.dataset.fixture||'epl';
 const fixtureId=fixtureInfo[fixtureLeague]?.id;
 const fixtureAt=fixtureId?sportsCache.get('eventsnextleague.php?id='+fixtureId)?.at:undefined;
 if(fixtureAt&&Date.now()-fixtureAt>=sportsTTL){fixtureRequest++;showError($('fixturesContent'),'Paparan jadual ini telah luput. Semak semula untuk data baharu.',()=>showFixtures(fixtureLeague))}
}
window.addEventListener('pageshow',checkFootballFreshness);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkFootballFreshness()});
