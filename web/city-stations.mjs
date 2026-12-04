import {fold} from './model.mjs';

const $=id=>document.getElementById(id);
const source=$('station-index');
if(source){
  const size=12;
  const rows=[...source.querySelectorAll('tbody tr')].map(row=>({
    row,name:fold(row.cells[0].textContent),
    bikes:Number(row.cells[1].textContent),spaces:Number(row.cells[2].textContent)
  }));
  let start=0;
  function render(move=0){
    const query=fold($('city-search').value),key=$('city-order').value;
    const matches=rows.filter(entry=>entry.name.includes(query));
    if(key!=='name')matches.sort((a,b)=>(Number.isFinite(b[key])?b[key]:-1)-(Number.isFinite(a[key])?a[key]:-1));
    start=move?Math.max(0,Math.min(start+size*move,Math.floor(Math.max(matches.length-1,0)/size)*size)):0;
    $('city-rows').replaceChildren(...matches.slice(start,start+size).map(entry=>entry.row.cloneNode(true)));
    $('city-count').textContent=matches.length?(start+1)+'–'+Math.min(matches.length,start+size)+' of '+matches.length+' stations':'No matching stations. Try a different street or station name.';
    $('city-prev').disabled=!start;
    $('city-next').disabled=start+size>=matches.length;
    $('city-table').hidden=!matches.length;
  }
  $('city-search').oninput=()=>render();
  $('city-order').onchange=()=>render();
  $('city-prev').onclick=()=>render(-1);
  $('city-next').onclick=()=>render(1);
  render();
  source.hidden=true;
  $('city-finder').hidden=false;
}
