import {readings} from './model.mjs';

const rad = Math.PI / 180;
const earthRadius = 6371008.8;
const compass = ['N','NE','E','SE','S','SW','W','NW'];
export const located = site => Number.isFinite(site?.latitude) && Number.isFinite(site?.longitude);

// Great-circle distance and initial bearing from a station. Never a route length.
export function offset(a, b) {
  if (!located(a) || !located(b)) return null;
  const lat = a.latitude * rad, to = b.latitude * rad, lon = (b.longitude-a.longitude)*rad;
  const h = Math.sin((to-lat)/2)**2 + Math.cos(lat)*Math.cos(to)*Math.sin(lon/2)**2;
  const metres = 2 * earthRadius * Math.asin(Math.sqrt(Math.min(h, 1)));
  const angle = Math.atan2(Math.sin(lon)*Math.cos(to),
    Math.cos(lat)*Math.sin(to)-Math.sin(lat)*Math.cos(to)*Math.cos(lon));
  const direction = metres < 1 ? '' : compass[(Math.round(angle/(Math.PI/4))+8)%8];
  return {metres, angle, direction};
}

export function needFrom(params) {
  const count = Number(params.get('count'));
  return {
    need: params.get('need') === 'docks' ? 'docks' : 'bikes',
    count: Number.isInteger(count) && count>=1 && count<=6 ? count : 1
  };
}

export function nearby(archive, capture, id, need, count, stale) {
  const origin = archive.stations[id], choices = [];
  if (!located(origin)) return choices;
  for (const row of capture.rows) {
    if (row[0] === id) continue;
    const available = readings(row,capture.capturedAt,stale)[need==='docks'?1:0];
    if (!Number.isInteger(available) || available < count) continue;
    const site = archive.stations[row[0]];
    const delta = offset(origin,site);
    if (delta) choices.push({id:row[0],name:site.name,available,...delta});
  }
  return choices.sort((a,b)=>a.metres-b.metres || b.available-a.available || a.id.localeCompare(b.id)).slice(0,3);
}

// A 200 × 200 north-up compass with a common distance scale. A thin leader
// connects a crowded label to its true point, including co-located stations.
export function plot(choices) {
  const scale = 75 / Math.max(1,...choices.map(point=>point.metres));
  const marks = [];
  for (const point of choices) {
    const x = 100 + scale*point.metres*Math.sin(point.angle);
    const y = 100 - scale*point.metres*Math.cos(point.angle);
    let cx=x, cy=y;
    for (let i=0;i<81;i++) {
      const r = Math.ceil(i/16)*10;
      cx = x + r*Math.cos(i*Math.PI/8);
      cy = y + r*Math.sin(i*Math.PI/8);
      if (cx<14||cx>186||cy<14||cy>186 || Math.hypot(100-cx,100-cy)<24) continue;
      if (Math.hypot(100-cx,9-cy)<18) continue;
      if (marks.every(p=>Math.hypot(p.cx-cx,p.cy-cy)>=28)) break;
    }
    marks.push({x,y,cx,cy});
  }
  return marks;
}

export function stationLink(base, network, station, need, count, capturedAt) {
  const url = new URL('./',base);
  url.searchParams.set('network',network);
  url.searchParams.set('station',station);
  url.searchParams.set('need',need);
  url.searchParams.set('count',count);
  if (capturedAt) url.searchParams.set('at',capturedAt);
  url.hash='station-name';
  return url.href;
}

export function elapsed(at,now=Date.now()){
  const minutes=Math.floor((now-Date.parse(at))/60000);
  if(minutes<0)return 'future time';
  if(!minutes)return 'just now';
  if(minutes<60)return minutes+' min ago';
  const hours=Math.floor(minutes/60);
  if(hours<24)return hours+' h'+(minutes%60?' '+minutes%60+' min':'')+' ago';
  return Math.floor(hours/24)+' d'+(hours%24?' '+hours%24+' h':'')+' ago';
}
