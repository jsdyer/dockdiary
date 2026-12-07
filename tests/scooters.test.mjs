import test from 'node:test';
import assert from 'node:assert/strict';
import {vehicles,parking,zones,fresh} from '../web/scooters/model.mjs';
const now=1800000000000, t=now/1000, types=new Map([['s',{form_factor:'scooter'}],['e',{form_factor:'bicycle',propulsion_type:'electric_assist'}]]);
const item={lat:44.65,lon:-63.57,is_reserved:false,is_disabled:false,vehicle_type_id:'s'};
const feed=(rows,last_updated=t)=>({rows,last_updated});
test('show only located, enabled, unreserved, recent listings and distinguish bikes',()=>{
  const rows=vehicles(feed([item,{...item,vehicle_type_id:'e'},...[
    {lat:null},{lon:190},{is_reserved:true},{is_disabled:1},{is_disabled:null},{last_reported:t-901}
  ].map(fields=>({...item,...fields}))]),types,now);
  assert.deepEqual(rows.map(r=>r.name),['Scooter','E-bike']);
  for (const when of [0,t-901,t+120]) assert.deepEqual(vehicles(feed([item],when),types,now),[]);
  assert.ok(fresh(t-900,now));
});
test('a parking point survives missing or stale station status and preserves a real zero',()=>{
  const stations=feed([{...item,station_id:'p',is_virtual_station:true}]);
  const status={station_id:'p',last_reported:t,is_installed:true,is_renting:true,is_returning:false,num_docks_available:5,
    vehicle_types_available:[{vehicle_type_id:'s',count:0}]};
  const detail=parking(stations,feed([status]),types,now)[0].detail;
  assert.match(detail,/Scooter count 0/);assert.match(detail,/Returns paused/);assert.doesNotMatch(detail,/5/);
  for (const f of [null,feed([status],0),feed([{...status,last_reported:t-901}])])
    assert.match(parking(stations,f,types,now)[0].detail,/No recent station count/);
});
test('zone details separate start and end from through travel and unknown parking',()=>{
  const f={geometry:{type:'Polygon',coordinates:[[[0,0],[0,1],[1,1],[0,0]]]},properties:{rules:[{ride_allowed:false,ride_through_allowed:true}]}};
  const rows=zones(feed([null,f,{...f,geometry:{type:'Polygon',coordinates:[]}}]));
  assert.equal(rows.length,1);assert.match(rows[0].detail,/end no .*through yes .*required unspecified/);
});
