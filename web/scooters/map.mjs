import {time, fresh, parking, vehicles, zones} from './model.mjs';

const $ = id => document.getElementById(id);
const el = (tag,text) => { const node=document.createElement(tag);node.textContent=text;return node; };
const city = $('city'), search = $('search'), kind = $('kind');
const chosen = new URLSearchParams(location.search).get('city');
if ([...city.options].some(o=>o.value===chosen)) city.value=chosen;
const centre = {halifax:[44.65,-63.58],calgary:[51.05,-114.07],edmonton:[53.54,-113.49],
  hamilton:[43.25,-79.87],leduc:[53.26,-113.55],ottawa:[45.42,-75.7],saskatoon:[52.13,-106.67],vaughan:[43.8,-79.54]};
const map = L.map('map',{zoomControl:false,scrollWheelZoom:false,preferCanvas:true}).setView(centre[city.value],12);
L.control.zoom({position:'bottomleft'}).addTo(map);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
  maxZoom:19,referrerPolicy:'origin',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).on('tileerror',()=>{$('tile-error').hidden=false;}).addTo(map);
map.attributionControl.addAttribution('<a href="https://bird.co/">Bird</a>');
const layers = L.featureGroup().addTo(map);
const feeds = {
  station_information:['Parking locations',d=>d.stations],
  station_status:['Parking counts',d=>d.stations],
  geofencing_zones:['Zones',d=>d.geofencing_zones.features],
  free_bike_status:['Vehicle listings',d=>d.bikes],
  vehicle_types:['Vehicle types',d=>d.vehicle_types]
};
const stamp = t => time(t) ? new Date(time(t)).toISOString().slice(0,19).replace('T',' ')+' UTC' : 'no update time';
let request=0, data={}, rows=[], matches=[], limit=12, base='', expiry;
function popup(r) {
  const box=el('div','');
  box.append(el('strong',r.name),document.createTextNode(r.detail));
  if (r.kind!=='zone') {
    const a=el('a','Open on OpenStreetMap');
    a.href='https://www.openstreetmap.org/?mlat='+r.lat+'&mlon='+r.lon+'#map=18/'+r.lat+'/'+r.lon;
    box.append(el('br',''),a);
  }
  return box;
}
function layerFor(r) {
  const layer=r.kind==='zone' ? L.geoJSON({type:'Feature',properties:{},geometry:r.geometry},{
    style:{color:r.colour,weight:2,fillOpacity:.09}
  }) : L.circleMarker([r.lat,r.lon],{radius:r.kind==='park'?5:8,color:'#fff',weight:1.3,
    fillColor:r.kind==='park'?'#1557ad':'#c74805',fillOpacity:.95});
  // Leave room for zoom controls and attribution on a narrow map.
  return layer.bindPopup(()=>popup(r),{
    maxWidth:Math.min(300,Math.max(130,map.getSize().x-80)),
    autoPanPaddingTopLeft:[8,10],autoPanPaddingBottomRight:[8,94]
  });
}
function fit() {
  const bounds=layers.getBounds();
  if (bounds.isValid()) map.fitBounds(bounds,{padding:[18,18],maxZoom:16,animate:false});
  else map.setView(centre[city.value],12,{animate:false});
}
function list() {
  $('results').replaceChildren();
  $('count').textContent=matches.length.toLocaleString('en-CA')+' matching entries';
  for (const r of matches.slice(0,limit)) {
    const b=el('button',r.name);b.append(el('small',r.detail));
    b.onclick=()=>{
      if (r.kind==='zone') map.fitBounds(r.layer.getBounds(),{maxZoom:17,animate:false});
      else map.setView([r.lat,r.lon],17,{animate:false});
      r.layer.openPopup();
      $('map').scrollIntoView({block:'nearest',behavior:'instant'});
      $('map').focus({preventScroll:true});
    };
    $('results').append(b);
  }
  $('more').hidden=matches.length<=limit;
}
function filter(zoom=true) {
  const q=search.value.trim().toLowerCase();
  matches=rows.filter(r=>(kind.value==='all'||kind.value===r.kind) && (r.name+' '+r.detail).toLowerCase().includes(q));
  layers.clearLayers();
  // Paint zones first so points remain selectable. List entries can open overlapping zones.
  for (const r of [...matches].sort((a,b)=>({zone:0,park:1,ride:2}[a.kind]-{zone:0,park:1,ride:2}[b.kind]))) {
    r.layer ||= layerFor(r);
    layers.addLayer(r.layer);
  }
  if (zoom) fit();
  limit=12;list();
}
function render(zoom) {
  const now=Date.now(), types=new Map((data.vehicle_types?.rows||[]).filter(t=>t?.vehicle_type_id).map(t=>[t.vehicle_type_id,t]));
  const z=zones(data.geofencing_zones), p=parking(data.station_information,data.station_status,types,now);
  const feed=data.free_bike_status, v=vehicles(feed,types,now);
  rows=[...v,...p,...z];
  let message=!feed?'Vehicle feed unavailable.':!feed.rows.length?'Bird lists no vehicles. Availability is unknown.':
    !fresh(feed.last_updated,now)?'Vehicle feed is old or undated. Availability is unknown.':
    v.length?v.length+' recent vehicle listings.':'No recent usable vehicle listings.';
  $('summary').textContent=(data.station_information?p.length+' parking points':'Parking feed unavailable')+' · '+
    (data.geofencing_zones?z.length+' zones':'Zone feed unavailable')+' · '+message;
  $('feeds').replaceChildren();
  for (const [key,[label]] of Object.entries(feeds)) {
    const f=data[key],li=el('li',''),a=el('a',label);a.href=base+key+'.json';
    li.append(a,document.createTextNode(f?' · '+f.rows.length+' records · '+stamp(f.last_updated):' · Could not read this feed'));
    $('feeds').append(li);
  }
  filter(zoom);
  // Retire old counts even in an open tab, without polling Bird or keeping a history.
  const deadlines=[data.station_status,feed].flatMap(f=>f?[f.last_updated,...f.rows.map(r=>r?.last_reported)]:[])
    .map(t=>time(t)+900001).filter(t=>t>now && t<=now+960001);
  if (deadlines.length) expiry=setTimeout(()=>render(false),Math.min(...deadlines)-now+20);
}
async function load() {
  const id=++request;
  clearTimeout(expiry);data={};rows=[];kind.value='all';search.value='';filter();
  base='https://mds.bird.co/gbfs/v2/public/'+city.value+'/';
  const url=new URL(location.href);url.searchParams.set('city',city.value);history.replaceState(null,'',url);
  $('raw').href=base+'gbfs.json';
  $('summary').textContent='Checking Bird’s '+city.selectedOptions[0].text+' feeds…';
  $('feeds').replaceChildren();$('checked').textContent='';$('refresh').disabled=true;
  const responses=await Promise.allSettled(Object.entries(feeds).map(async ([key,[,extract]])=>{
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),15000);
    try {
      const res=await fetch(base+key+'.json',{credentials:'omit',referrerPolicy:'no-referrer',signal:abort.signal,cache:'no-store'});
      if (!res.ok) throw Error('Feed unavailable');
      const json=await res.json(), rows=extract(json.data);
      if (!Array.isArray(rows)) throw Error('Unexpected feed');
      return [key,{rows,last_updated:json.last_updated}];
    } finally {clearTimeout(timer);}
  }));
  if (id!==request) return;
  data=Object.fromEntries(responses.filter(r=>r.status==='fulfilled').map(r=>r.value));
  $('checked').textContent='Checked in this browser '+stamp(Date.now()/1000)+'. Bird gives the following update times.';
  $('refresh').disabled=false;
  render(true);
}
city.onchange=load;$('refresh').onclick=load;
$('extent').onclick=()=>{kind.value='all';search.value='';filter();};
search.oninput=kind.onchange=()=>filter();
$('more').onclick=()=>{const start=limit;limit+=12;list();$('results').children[start]?.focus();};
load();
