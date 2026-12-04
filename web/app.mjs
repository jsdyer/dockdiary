import {networkList,readings,DAYS,SCHEMA,validateArchive,normalizeLive,mergeArchives,stats,status,matchingRows,heatmap,stationSeries,csv,timezone} from './model.mjs';
const $=id=>document.getElementById(id),archives=new Map();let config={},directory=[],index={},current=null,capture=null,station=null,token=0,lastFetch=0,busy=false;
const node=(tag,text,classes)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=String(text);if(classes)el.className=classes;return el;};
const say=text=>{$('status').textContent=text;};
const date=(value,zone)=>new Intl.DateTimeFormat('en-CA',{timeZone:timezone(zone||current?.network.timezone||'UTC'),dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
async function json(url){const response=await fetch(url,{signal:AbortSignal.timeout((config.requestTimeoutSeconds||35)*1000),headers:{Accept:'application/json'}});if(!response.ok)throw Error(response.status===429?'CityBikes rate limit reached. Wait before trying again.':`The source returned HTTP ${response.status}.`);return response.json();}
function networkOptions(){
 const selected=$('network').value||current?.network.id||config.defaultNetwork;
 const saved=new Set(index.networks.map(n=>n.id));
 const list=networkList(directory,$('network-search').value,$('scope').value,saved);
 $('network').replaceChildren(new Option('Choose a network',''));
 for(const n of list){
   const label=config.trackedNetworks.find(item=>item.id===n.id)?.label||n.city+' · '+n.name+' ('+n.country+')';
   $('network').append(new Option(label+(saved.has(n.id)?' · saved history':' · manual lookup'),n.id));
 }
 $('network').value=list.some(n=>n.id===selected)?selected:'';
 $('directory-note').textContent=list.length.toLocaleString()+' networks shown. Saved histories open immediately. For a manual lookup, select a network and fetch availability. Directory checked '+date(index.directoryAt||index.capturedAt,'UTC')+' UTC.';
}
function timezoneOptions(zone){const values=new Set(['UTC','America/Vancouver','America/Halifax',...(Intl.supportedValuesOf?Intl.supportedValuesOf('timeZone'):[]),zone]);const selected=timezone(zone);$('timezone').replaceChildren();for(const value of [...values].sort()){const option=node('option',value.replaceAll('_',' '));option.value=value;$('timezone').append(option);}$('timezone').value=selected;}
function captureOptions(){const old=capture?.capturedAt;$('capture').replaceChildren();for(const c of [...current.captures].reverse()){const option=node('option',`${date(c.capturedAt)} · ${c.rows.length} stations`);option.value=c.capturedAt;$('capture').append(option);}$('capture').value=current.captures.some(c=>c.capturedAt===old)?old:current.captures.at(-1).capturedAt;capture=current.captures.find(c=>c.capturedAt===$('capture').value);}
function show(archive){if(current?.network.id!==archive.network.id){$('station-search').value='';$('availability').value='all';$('sort').value='name';}current=archive;capture=archive.captures.at(-1);station=null;captureOptions();timezoneOptions(current.network.timezone);$('network-title').textContent=current.network.name;$('location').textContent=`${current.network.city||current.network.id} / ${current.network.country||'Country not supplied'}`;$('network-source').href=`https://citybik.es/map/${current.network.id}`;for(const id of ['save','csv'])$(id).disabled=false;render();}
function render(){if(!capture)return;const s=stats(capture,config.staleMinutes);$('station-count').textContent=s.total.toLocaleString();$('bike-count').textContent=s.bikeKnown?s.bikes.toLocaleString():'—';$('empty-count').textContent=s.bikeKnown?s.empty.toLocaleString():'—';$('full-count').textContent=s.dockKnown?s.full.toLocaleString():'—';$('bike-coverage').textContent=`${s.bikeKnown} usable station readings`;
 $('capture-info').textContent=`Captured ${date(capture.capturedAt)} · ${current.network.timezone} · ${current.captures.length} retained capture${current.captures.length===1?'':'s'}`;
 const age=(Date.now()-Date.parse(capture.capturedAt))/3600000;const old=age>2?`This capture is ${Math.floor(age)} hours old. Fetch current availability for a newer reading. `:'';
 $('freshness').textContent=`${old}${s.stale} readings were older than ${config.staleMinutes} minutes at capture; ${s.paused} stations reported a rental or return pause. Counts exclude stale readings and the relevant paused service. Availability may change before you arrive.`;
 renderStations();}
const pageSize=6;
let first=0;
function renderStations(move=0){
 if(!current)return;
 const rows=matchingRows(current,capture,$('station-search').value,$('availability').value,config.staleMinutes,$('sort').value);
 const selected=rows.findIndex(r=>r[0]===station);
 const last=Math.floor(Math.max(0,rows.length-1)/pageSize)*pageSize;
 first=move?Math.min(last,Math.max(0,first+move*pageSize)):Math.floor(Math.max(0,selected)/pageSize)*pageSize;
 if(move||selected<0)station=rows[first]?.[0]??null;
 $('match-count').textContent=rows.length?(first+1)+'–'+Math.min(rows.length,first+pageSize)+' of '+rows.length.toLocaleString()+' matching stations':'No matching stations';
 $('prev').disabled=!first;
 $('next').disabled=first>=last;
 $('station-pages').hidden=rows.length<=pageSize;
 const fragment=document.createDocumentFragment();
 for(const row of rows.slice(first,first+pageSize)){
   const button=node('button',undefined,'station-result');
   button.type='button';
   button.setAttribute('aria-pressed',String(row[0]===station));
   button.dataset.station=row[0];
   button.append(node('strong',current.stations[row[0]].name));
   const values=readings(row,capture.capturedAt,config.staleMinutes);
   const text=(v,unit)=>typeof v==='number'?v+' '+unit:unit+' · '+v;
   button.append(node('span',text(values[0],'bikes')+'   /   '+text(values[1],'spaces')));
   button.addEventListener('click',()=>{
     station=row[0];
     for(const b of $('stations').children)b.setAttribute('aria-pressed',String(b.dataset.station===station));
     renderStation();
     if(matchMedia('(max-width:850px)').matches)$('station-name').focus();
   });
   fragment.append(button);
 }
 if(!rows.length)fragment.append(node('p','No matching stations. Try a different name or availability filter.','notice'));
 $('stations').replaceChildren(fragment);
 renderStation();
}
$('prev').onclick=()=>renderStations(-1);
$('next').onclick=()=>renderStations(1);
function restartList(){station=null;renderStations();}
function renderStation(){const row=capture?.rows.find(r=>r[0]===station);if(!row){$('station-name').textContent='No station selected';for(const id of ['station-time','station-status','station-coordinates','observations','dock-meter'])$(id).replaceChildren();$('selected-bikes').textContent='—';$('selected-docks').textContent='—';$('map-link').hidden=true;renderHistory();return;}
 const meta=current.stations[station];$('station-name').textContent=meta.name;$('station-time').textContent=`Source observation ${date(row[3])} · ${current.network.timezone}`;const usable=readings(row,capture.capturedAt,config.staleMinutes);$('selected-bikes').textContent=typeof usable[0]==='number'?usable[0]:'—';$('selected-docks').textContent=typeof usable[1]==='number'?usable[1]:'—';$('station-status').textContent=status(row,capture.capturedAt,config.staleMinutes);$('station-coordinates').textContent=meta.latitude!==null&&meta.longitude!==null?`${meta.latitude.toFixed(5)}, ${meta.longitude.toFixed(5)}`:'Coordinates not reported';$('map-link').hidden=meta.latitude===null||meta.longitude===null;if(!$('map-link').hidden)$('map-link').href=`https://www.openstreetmap.org/?mlat=${meta.latitude}&mlon=${meta.longitude}#map=17/${meta.latitude}/${meta.longitude}`;
 $('dock-meter').replaceChildren();if(usable.every(Number.isFinite)&&row[1]+row[2]>0){for(const [cls,n] of [['bikes',row[1]],['spaces',row[2]]]){const bar=node('span',undefined,cls);bar.style.width=`${n/(row[1]+row[2])*100}%`;$('dock-meter').append(bar);}}renderHistory();}
function renderHistory(){if(!current)return;const history={...current,captures:current.captures.filter(c=>Date.parse(c.capturedAt)<=Date.parse(capture.capturedAt))},metric=$('metric').value,zone=$('timezone').value||current.network.timezone;const result=heatmap(history,station,metric,zone,config.staleMinutes),minimum=config.minimumSamplesPerCell||3;$('min-samples').textContent=minimum;
 $('history-note').textContent=!station?'Choose a station to inspect its history.':result.samples<minimum?`History is just starting: ${result.samples} usable, distinct observation${result.samples===1?'':'s'} for this station. At least ${minimum} samples per weekday/hour cell are needed before a pattern is more than an early hint. Empty cells have no observations.`:`${result.samples} usable, distinct station observations across ${result.observedCells} weekday/hour cells. ${result.excluded} missing, paused or stale readings excluded. This shows sampled availability, not the share of time unavailable. History ends at the selected capture.`;
 const all=$('hours').value==='all',start=all?0:Number($('hours').value),end=start+(all?24:6);$('heatmap').classList.toggle('all-hours',all);
 const head=node('thead'),hr=node('tr');hr.append(node('th','Day'));for(let hour=start;hour<end;hour++){const th=node('th',String(hour).padStart(2,'0'));th.scope='col';hr.append(th);}head.append(hr);const body=node('tbody');for(let day=0;day<7;day++){const tr=node('tr'),th=node('th',DAYS[day]);th.scope='row';tr.append(th);for(let hour=start;hour<end;hour++){const cell=result.cells[day*24+hour],td=node('td'),rate=cell.samples?Math.round(cell.zero/cell.samples*100):null,button=node('button',rate===null?'—':`${rate}${cell.samples<minimum?'*':''}`);button.type='button';const label=`${DAYS[day]} ${String(hour).padStart(2,'0')}:00, ${zone}: ${cell.samples?`${cell.zero} of ${cell.samples} observations had ${metric==='bikes'?'no bikes':'no return spaces'} (${rate}%). Mean ${Math.round(cell.total/cell.samples*10)/10}.`:'No observations.'}`;button.title=label;button.setAttribute('aria-label',label);if(rate!==null){button.className='has-data'+(rate===0?' zero':'');button.style.setProperty('--cell',rate===0?'#c8dded':`hsl(208 69% ${40-Math.round(rate*.15)}%)`);}button.addEventListener('click',()=>{$('heatmap').querySelector('[aria-pressed=true]')?.removeAttribute('aria-pressed');button.setAttribute('aria-pressed','true');$('cell-note').textContent=label;});td.append(button);tr.append(td);}body.append(tr);}$('heatmap').replaceChildren(head,body);$('cell-note').textContent='Select an hour to inspect its sample count.';
 const fragment=document.createDocumentFragment();for(const item of stationSeries(history,station).reverse().slice(0,300)){const tr=node('tr');for(const value of [date(item.row[3],zone),item.row[1]??'—',item.row[2]??'—',status(item.row,item.capturedAt,config.staleMinutes)])tr.append(node('td',value));fragment.append(tr);}$('observations').replaceChildren(fragment);
}
async function choose(){const id=$('network').value;if(!id)return;const request=++token;if(archives.has(id)){show(archives.get(id));say('Showing retained observations. Use Fetch current availability for a newer reading.');return;}const saved=index.networks.find(n=>n.id===id);if(saved){say('Loading the retained diary…');try{const data=validateArchive(await json(`./data/${saved.file}`));if(request!==token)return;archives.set(id,data);show(data);say('');}catch(e){if(request===token)say(`${e.message} Your previous view is unchanged.`);}}else say('This network is not in the shared hourly diary. Choose Fetch current availability to inspect it; save the JSON to keep your capture. The previous network remains visible until loading succeeds.');}
function download(content,type,name){const url=URL.createObjectURL(new Blob([content],{type})),a=node('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('scope').onchange=()=>{$('network-search').value='';networkOptions();};$('hours').onchange=renderHistory;$('sort').onchange=restartList;$('network-search').addEventListener('input',networkOptions);$('network').addEventListener('change',choose);$('station-search').addEventListener('input',restartList);$('availability').addEventListener('change',restartList);$('metric').addEventListener('change',renderHistory);$('timezone').addEventListener('change',renderHistory);$('capture').addEventListener('change',()=>{capture=current.captures.find(c=>c.capturedAt===$('capture').value);render();});
$('refresh').addEventListener('click',async()=>{const id=$('network').value;if(!id){say('Select a network first.');return;}if(busy)return;const wait=(config.liveCooldownSeconds||30)*1000-(Date.now()-lastFetch);if(wait>0){say(`Wait ${Math.ceil(wait/1000)} seconds before another CityBikes request.`);return;}lastFetch=Date.now();busy=true;$('refresh').disabled=true;const request=++token;say('Requesting current station availability from CityBikes…');try{const raw=await json(`https://api.citybik.es/v2/networks/${encodeURIComponent(id)}`),zone=config.trackedNetworks.find(n=>n.id===id)?.timezone||archives.get(id)?.network.timezone||(['avelo-quebec','acces-velo-saguenay'].includes(id)?'America/Toronto':'UTC');const receipt=normalizeLive(raw,zone);if(receipt.network.id!==id)throw Error('The source returned a different network.');const merged=mergeArchives(archives.get(id),receipt,config.maxCapturesPerNetwork);archives.set(id,merged);if(request!==token)return;show(merged);say('Current response added to this tab. Save diary JSON to retain it. Other visitors will not see your local capture.');}catch(e){if(request===token)say(`${e.message} Your previous results are unchanged.`);}finally{busy=false;$('refresh').disabled=false;}});
$('save').addEventListener('click',()=>{if(current)download(JSON.stringify(current),'application/json',`dockdiary-${current.network.id}.json`);});$('csv').addEventListener('click',()=>{if(current&&capture)download(csv(current,capture),'text/csv;charset=utf-8',`dockdiary-${current.network.id}-${capture.capturedAt.slice(0,10)}.csv`);});
$('import').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>30000000)throw Error('Keep diary imports below 30 MB.');const incoming=validateArchive(JSON.parse(await file.text())),merged=mergeArchives(archives.get(incoming.network.id),incoming,2160);archives.set(merged.network.id,merged);if(!directory.some(n=>n.id===merged.network.id))directory.push(merged.network);if(merged.network.country!=='CA')$('scope').value='world';$('network-search').value='';networkOptions();$('network').value=merged.network.id;++token;show(merged);say('Imported locally. Save the diary before closing this tab.');}catch(err){say(`${err.message} Existing diaries are unchanged.`);}finally{e.target.value='';}});
try {
  config = await json('./config.json');
  const [listing, saved] = await Promise.all([json('./data/networks.json'), json('./data/index.json')]);
  directory = listing.networks;
  index = saved;
  index.directoryAt = listing.capturedAt;
  networkOptions();
  const query = new URLSearchParams(location.search);
  const requested = query.get('network');
  $('network').value = index.networks.some(n => n.id === requested) ? requested : config.defaultNetwork;
  $('schedule-note').textContent = `The shared diary targets hourly captures in ${config.trackedNetworks.length} networks. Each city guide shows its actual retained window. Direct lookups and imported diaries stay in this tab until downloaded.`;
  await choose();
  const savedStation = query.get('station');
  if (savedStation && current?.network.id === requested) {
    if (capture.rows.some(row => row[0] === savedStation)) {
      station = savedStation;
      renderStations();
      if(location.hash==='#station-name') {$('station-name').focus();$('station-name').scrollIntoView({block:'start'});}
    } else {
      say('This station is missing from the latest capture. Select an earlier capture or search for another station.');
    }
  }
} catch (error) {
  say(`Saved data could not load: ${error.message} Reload to try again.`);
}
