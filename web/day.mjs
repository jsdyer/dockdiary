// This part is deliberately independent of the multi-megabyte rolling files.
const get = id => document.getElementById(id);
const days = JSON.parse(get('days').textContent);
const city = get('day-city'), from = get('day-from'), to = get('day-to'), metric = get('day-type');
const args = new URLSearchParams(location.search);
const entry = days.find(d => d.id === args.get('day')) ||
              days.find(d => d.network === args.get('network')) || days[0];
const date = value => new Intl.DateTimeFormat('en-CA',{
  month:'short',day:'numeric',year:'numeric',timeZone:'UTC'
}).format(new Date(value+'T00:00:00Z'));
for (const day of days) city.add(new Option(day.city + ' · ' + date(day.date),day.id));
let day;
function openDay(next, earlier, later) {
  day = next;
  city.value = day.id;
  const valid = day.checks[earlier] && day.checks[later] && earlier < later;
  for (const control of [from,to]) {
    control.replaceChildren(...day.checks.map((check,i) => new Option(check.time,i)));
  }
  from.value = valid ? earlier : day.from;
  to.value = valid ? later : day.to;
  render();
}
function node(tag,text) {
  const e = document.createElement(tag);
  e.textContent = text;
  return e;
}
function anchor(text,url) {
  const a = node('a',text);
  a.href = url;
  return a;
}
function render() {
  const a = Number(from.value), b = Number(to.value), index = Number(metric.value);
  // The early picker can advance past the other one. Keep a later check selected.
  from.lastElementChild.disabled = true;
  for (const option of to.options) option.disabled = Number(option.value) <= a;
  const checks = [day.checks[a],day.checks[b]];
  const cap = Math.max(1,...day.checks.flatMap(t => t.values.map(v => typeof v[index]==='number' ? v[index] : 0)));
  const title = index ? 'Return spaces' : 'Available bikes';
  get('replay-heading').textContent = title + ' at ' + day.location;
  get('day-bars').replaceChildren(...day.labels.map((name,i) => {
    const row = node('div','');
    row.className = 'paired';
    const data = checks.map(t => t.values[i][index]);
    row.append(node('strong',name));
    for (const [j,n] of data.entries()) {
      const cell = node('span','');
      cell.append(node('small',checks[j].time),node('b',String(n)));
      const bar = node('i','');
      bar.setAttribute('aria-hidden','true');
      bar.style.setProperty('--fill',(Number.isInteger(n)?100*n/cap:0)+'%');
      cell.append(bar);
      row.append(cell);
    }
    return row;
  }));
  get('day-evidence').replaceChildren(
    ...day.full.map((s,i) => {
      const query = new URLSearchParams({network:day.network,station:day.stationIds[i],need:index?'docks':'bikes'});
      return anchor(s+' · Latest diary →','?'+query+'#station-name');
    }),
    node('p','Bars start at zero and use the day’s highest usable reading for these two stations. Each time is a saved check in the city. Stations can report a little earlier. No trip counts or routes can be inferred.'),
    anchor('Saved station rows (JSON)','./days/'+day.id+'.json'),
    anchor('Original network file on GitHub','https://github.com/jsdyer/dockdiary/blob/'+day.revision+'/web/data/'+day.network+'.json')
  );
  get('day-share').href = '?' + new URLSearchParams({day:day.id,from:a,to:b,show:index?'spaces':'bikes'}) + '#replay';
  get('day-next').textContent = b===day.checks.length-1 ? 'Restart day ↺' : 'Next check →';
}
city.onchange = () => openDay(days.find(d => d.id===city.value));
from.onchange = () => {
  if (Number(to.value) <= Number(from.value)) to.value = Number(from.value)+1;
  render();
};
metric.onchange = to.onchange = render;
get('day-next').onclick = () => {
  if (to.selectedIndex===day.checks.length-1) {
    from.selectedIndex=0;
    to.selectedIndex=1;
  } else to.selectedIndex++;
  render();
};
metric.value = args.get('show')==='spaces' ? 1 : 0;
const selected = k => /^\d+$/.test(args.get(k)) ? Number(args.get(k)) : -1;
if (args.get('day')===entry.id) openDay(entry,selected('from'),selected('to'));
else openDay(entry);
get('day-fallback').hidden = true;
city.hidden = get('day-choices').hidden = get('day-more').hidden = false;
