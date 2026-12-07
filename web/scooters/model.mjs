// Bird GBFS v2. Keep parking capacity and free vehicles separate.
export const time = n => Number.isFinite(n) && n > 0 && n < 1e11 ? n * 1000 : null;
export const fresh = (n, now) => time(n) !== null && now - time(n) <= 900000 && time(n) <= now + 60000;
const point = r => Number.isFinite(r?.lat) && Number.isFinite(r?.lon) && Math.abs(r.lat)<=90 && Math.abs(r.lon)<=180;
const count = n => Number.isSafeInteger(n) && n >= 0;
const yes = x => x === true || x === 1;
const no = x => x === false || x === 0;
const answer = x => yes(x) ? 'yes' : no(x) ? 'no' : 'unspecified';
export function typeName(type) {
  const shape = type?.form_factor;
  if (['scooter','scooter_standing','scooter_seated'].includes(shape)) return 'Scooter';
  if (shape === 'bicycle') return type.propulsion_type === 'electric_assist' ? 'E-bike' : 'Bicycle';
  return 'Vehicle';
}
export function vehicles(feed, types, now) {
  if (!fresh(feed?.last_updated,now)) return [];
  return feed.rows.filter(r => point(r) && no(r.is_reserved) && no(r.is_disabled) &&
    (r.last_reported == null || fresh(r.last_reported,now))).map(r => ({
    kind:'ride', lat:r.lat, lon:r.lon, name:typeName(types.get(r.vehicle_type_id)),
    detail:'Listed by Bird' + (count(r.current_range_meters) ? ' · Estimated range '+(r.current_range_meters/1000).toFixed(1)+' km' : '')
  }));
}
export function parking(stations, status, types, now) {
  const byId = new Map((status?.rows || []).filter(r=>r?.station_id).map(r=>[r.station_id,r]));
  return (stations?.rows || []).filter(point).map(r => {
    const s = byId.get(r.station_id);
    const details = [r.is_virtual_station ? 'Virtual parking' : 'Parking'];
    if (s && fresh(status.last_updated,now) && fresh(s.last_reported,now) && yes(s.is_installed)) {
      const parts = Array.isArray(s.vehicle_types_available) ? s.vehicle_types_available.filter(t=>count(t?.count)) : [];
      if (yes(s.is_renting)) {
        if (parts.length) for (const t of parts) details.push(typeName(types.get(t.vehicle_type_id))+' count '+t.count);
        else if (count(s.num_bikes_available)) details.push('Vehicles listed '+s.num_bikes_available);
      } else if (no(s.is_renting)) details.push('Rentals paused');
      if (yes(s.is_returning) && count(s.num_docks_available)) details.push('Return spaces reported '+s.num_docks_available);
      else if (no(s.is_returning)) details.push('Returns paused');
    } else details.push('No recent station count');
    return {kind:'park',lat:r.lat,lon:r.lon,name:String(r.name || r.address || 'Parking area'),detail:details.join(' · ')};
  });
}
export function zones(feed) {
  const result = [];
  for (const f of feed?.rows || []) {
    const g = f?.geometry, rules = f?.properties?.rules;
    if (!['Polygon','MultiPolygon'].includes(g?.type) || !Array.isArray(rules) || !rules.length || !rules.every(r=>r && typeof r==='object')) continue;
    const polygons = g.type==='Polygon' ? [g.coordinates] : g.coordinates;
    if (!Array.isArray(polygons) || !polygons.length || !polygons.every(p=>Array.isArray(p) && p.length &&
      p.every(r=>Array.isArray(r) && r.length>=4 && r.every(c=>Array.isArray(c) && point({lat:c[1],lon:c[0]}))))) continue;
    const rule = rules.length===1 ? rules[0] : {};
    const colour = yes(rule.ride_allowed) ? '#168572' : no(rule.ride_allowed) ? '#ad3a56' : '#6f53a6';
    const detail = rules.map(r => 'Start / end '+answer(r.ride_allowed)+' · Ride through '+answer(r.ride_through_allowed)+
      ' · Station parking required '+answer(r.station_parking)).join(' / ');
    result.push({kind:'zone',name:String(f.properties.name || 'Zone '+(result.length+1)),colour,geometry:g,detail});
  }
  return result;
}
