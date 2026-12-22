import test from 'node:test';
import assert from 'node:assert/strict';
import {nearby, offset, plot, needFrom, stationLink, elapsed} from '../web/nearby.mjs';

const time='2026-12-18T10:00:00Z';
const archive={stations:{}};
const capture={capturedAt:time,rows:[]};
function site(id,lat,bikes,docks,renting=true,returning=true,observed=time){
  archive.stations[id]={name:id,latitude:lat,longitude:0};
  capture.rows.push([id,bikes,docks,observed,renting,returning]);
}
site('origin',0,20,20);
site('far',0.02,12,0);
site('stale',0.001,100,100,true,true,'2026-12-18T07:00:00Z');
site('unmapped',null,2,2);
site('empty',0.002,0,11);
site('partial',0.003,null,2);
site('paused',0.004,10,3,false,true);
site('no returns',0.005,3,3,true,false);
site('solo',0.006,1,5);
site('mid',0.01,4,2);
site('outer',0.05,3,1);
const names=(metric,num)=>nearby(archive,capture,'origin',metric,num,60).map(x=>x.id);

test('distance and bearing follow saved coordinates, even across the date line',()=>{
  const zero={latitude:0,longitude:0};
  assert.equal(offset(zero,archive.stations.unmapped),null);
  assert.equal(offset(zero,zero).direction,'');
  assert.equal(offset(zero,archive.stations.solo).direction,'N');
  const across=offset({...zero,longitude:179.99},{...zero,longitude:-179.99});
  assert.ok(across.metres>2223&&across.metres<2225);
  assert.equal(across.direction,'E');
});
test('rental and return eligibility are independent and respect party size',()=>{
  assert.deepEqual(names('bikes',1),['no returns','solo','mid']);
  assert.deepEqual(names('bikes',2),['no returns','mid','far']);
  assert.deepEqual(names('bikes',5),['far']);
  assert.deepEqual(names('docks',2),['empty','partial','paused']);
  assert.deepEqual(names('docks',6),['empty']);
  assert.deepEqual(nearby(archive,capture,'unmapped','bikes',1,60),[]);
});
test('diagram places distances on one scale and separates crowded stations',()=>{
  const points=plot([{metres:105,angle:Math.PI/2},{metres:210,angle:Math.PI/2}]);
  assert.equal(points[0].x,137.5);
  assert.equal(points[1].x,175);
  const labels=plot(Array.from({length:3},()=>({metres:0,angle:0})));
  assert.ok(labels.every(p=>p.x===100&&p.y===100&&Math.hypot(p.cx-100,p.cy-100)>=24));
  for(let i=1;i<3;i++)for(let j=0;j<i;j++){
    assert.ok(Math.hypot(labels[i].cx-labels[j].cx,labels[i].cy-labels[j].cy)>=28);
  }
});
test('share link encodes station ID, group size and optional capture, dropping unrelated text',()=>{
  const base='https://coolcode.ca/dockdiary/app.mjs?q=discard';
  const url=new URL(stationLink(base,'mobibikes','A&B','docks',2,time));
  assert.equal(url.pathname,'/dockdiary/');
  assert.equal(url.hash,'#station-name');
  assert.equal(url.searchParams.get('station'),'A&B');
  assert.equal(url.searchParams.get('q'),null);
  assert.equal(url.searchParams.get('at'),time);
  assert.deepEqual(needFrom(url.searchParams),{need:'docks',count:2});
  assert.deepEqual(needFrom(new URLSearchParams('need=foo&count=-1')),{need:'bikes',count:1});
  assert.equal(new URL(stationLink(base,'mobi','a','bikes',1)).searchParams.get('at'),null);
});
test('age labels distinguish future dates from past observations',()=>{
  const now=Date.parse(time);
  assert.equal(elapsed(time,now),'just now');
  assert.equal(elapsed(time,now-120000),'future time');
  assert.equal(elapsed(time,now+45*60000),'45 min ago');
  assert.equal(elapsed(time,now+125*60000),'2 h 5 min ago');
  assert.equal(elapsed(time,now+25*3600000),'1 d 1 h ago');
});
