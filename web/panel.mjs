import {nearby,located,plot,stationLink} from './nearby.mjs';
import {readings} from './model.mjs';
const $=id=>document.getElementById(id);
const labels=['A','B','C'];
const el=(tag,text,cls)=>{
  const item=document.createElement(tag);
  if(text!=null)item.textContent=text;
  if(cls)item.className=cls;
  return item;
};
function distance(item){
  const metres=item.metres;
  const amount=metres<1?'Same location':metres<1000?Math.round(metres)+' m':(metres/1000).toLocaleString('en-CA',{maximumFractionDigits:1})+' km';
  return amount+(item.direction?' '+item.direction:'');
}
function svg(tag,attributes,text){
  const item=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attributes))item.setAttribute(k,v);
  if(text)item.textContent=text;
  return item;
}
function drawCompass(choices,open) {
  $('marks').replaceChildren();
  plot(choices).forEach(({x,y,cx,cy},i)=>{
    const g=svg('g',{class:'point'});
    g.append(svg('path',{d:'M100 100 L'+x+' '+y+' L'+cx+' '+cy}),
      svg('circle',{r:3,cx:x,cy:y}),svg('circle',{r:13,cx,cy}),
      svg('text',{x:cx,y:cy+4.6},labels[i]),svg('title',{},choices[i].name));
    g.addEventListener('click',()=>open(choices[i].id));
    $('marks').append(g);
  });
}

// Controls are shared between renders, so a rider keeps the same group size
// when changing station, network or archived date.
export function alternatives(archive,capture,row,stale,open) {
  $('nearby').hidden=!row;
  if(!row)return;
  const count=Number($('party').value);
  const need=$('pick-return').getAttribute('aria-pressed')==='true'?'docks':'bikes';
  const metric=need==='bikes'?'bike':'space';
  const phrase=value=>value+' '+metric+(value===1?'':'s');
  const choices=nearby(archive,capture,row[0],need,count,stale);
  const here=readings(row,capture.capturedAt,stale)[need==='docks'?1:0];
  const summary=typeof here!=='number' ? 'Selected station · '+metric+' count '+here :
    here>=count?'Enough here for '+count+(count===1?' rider':' riders') :
    here===0?'No '+metric+'s here':'Only '+phrase(here)+' here';
  $('fit').textContent=summary;
  $('fit').classList.toggle('short',!(here>=count));
  $('near-list').replaceChildren();
  $('compass').hidden=!choices.length;
  $('near-result').classList.toggle('none',!choices.length);
  if(!choices.length){
    const note=located(archive.stations[row[0]])?
      'No other mapped station reported at least '+phrase(count)+' in this check. Try a smaller group or a different time.':
      'The selected station has no coordinates, so we can’t measure the distance to others.';
    $('near-list').append(el('p',note,'hint'));
    return;
  }
  choices.forEach((item,i)=>{
    const btn=el('button',null,'alternative');
    btn.type='button';
    const title=el('span');
    title.append(el('strong',item.name),el('small',distance(item)));
    btn.append(el('b',labels[i],'letter'),title,el('span',phrase(item.available),'value'));
    btn.onclick=()=>open(item.id);
    $('near-list').append(btn);
  });
  drawCompass(choices,open);
}

export function share(archive,station,at,canShare){
  const button=$('copy-station'),manual=$('manual-link'),status=$('link-status');
  manual.hidden=true;
  button.hidden=!station||!canShare;
  status.textContent=station&&!canShare?'Local check · Save diary JSON to keep it.':'';
  if(button.hidden)return;
  const need=$('pick-return').getAttribute('aria-pressed')==='true'?'docks':'bikes';
  const url=stationLink(import.meta.url,archive.network.id,station,need,$('party').value,at);
  button.href=url;
  button.onclick=async event=>{
    if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(url);
      if(button.href===url&&!button.hidden)status.textContent='Link copied';
    }catch{
      if(button.href!==url||button.hidden)return;
      manual.value=url;
      manual.hidden=false;
      manual.select();
      status.textContent='Copy the selected link';
    }
  };
}

export function recent(series,metric,stale,format,go) {
  const rows=series.slice(-24);
  $('recent').hidden=!rows.length;
  $('strip').replaceChildren();
  if(!rows.length)return;
  const values=rows.map(item=>readings(item.row,item.capturedAt,stale)[metric==='bikes'?0:1]);
  const max=Math.max(1,...values.filter(Number.isInteger));
  let cursor=rows.length-1;
  $('prior-observation').onclick=()=>$('strip').children[cursor-1]?.click();
  $('next-observation').onclick=()=>$('strip').children[cursor+1]?.click();
  $('recent-label').textContent='Last '+rows.length+' observation'+(rows.length===1?'':'s')+' · '+(metric==='bikes'?'Bikes':'Return spaces');
  $('strip').classList.toggle('returns',metric==='docks');
  const unit=metric==='bikes'?'bikes':'spaces';
  rows.forEach((item,i)=>{
    const value=values[i], label=format(item.row[3])+' · '+(typeof value==='number'?value+' '+unit:unit+' '+value);
    const b=el('button');
    b.type='button';
    b.title=label;b.setAttribute('aria-label',label);
    b.className=typeof value!=='number'?'missing':value===0?'zero':'';
    const bar=el('i');
    bar.style.height=typeof value==='number'&&value?100*value/max+'%':'5px';
    b.append(bar);
    const show=()=>{
      cursor=i;
      $('prior-observation').disabled=i===0;
      $('next-observation').disabled=i===rows.length-1;
      $('strip').querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
      b.setAttribute('aria-pressed','true');
      $('recent-text').textContent=label;
      $('go-check').onclick=()=>go(item.capturedAt);
    };
    b.onclick=show;
    b.setAttribute('aria-pressed','false');
    $('strip').append(b);
    if(i===rows.length-1)show();
  });
}
