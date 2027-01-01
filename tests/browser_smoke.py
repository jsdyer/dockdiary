"""Exercise actual saved data, filters, history and export at a project subpath."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class QuietHandler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass

def main():
 screenshots=ROOT/'browser-checks';screenshots.mkdir(exist_ok=True)
 with tempfile.TemporaryDirectory() as temporary:
  shutil.copytree(ROOT/'dist',Path(temporary)/'dockdiary')
  server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=temporary));threading.Thread(target=server.serve_forever,daemon=True).start()
  try:
   with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'));page=browser.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
    page.route('**/assets/tool-metrics.js',lambda route:route.fulfill(status=200,body=''))
    page.set_viewport_size({'width':320,'height':800})
    origin=f'http://127.0.0.1:{server.server_port}/dockdiary/'
    page.goto(origin)
    page.wait_for_selector('#day-bars .paired')
    assert page.locator('#day-bars b').all_text_contents()==['3','18','12','3']
    rect=page.locator('#day-bars').bounding_box()
    assert rect['y']+rect['height']<610
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.select_option('#day-type','1')
    assert page.locator('#day-bars b').all_text_contents()==['25','10','6','15']
    page.select_option('#day-city','bay-and-yonge')
    page.select_option('#day-type','0')
    assert page.locator('#day-bars b').all_text_contents()==['48','1','37','9']
    page.select_option('#day-from','18')
    assert page.input_value('#day-to')=='19'
    page.click('#day-next')
    assert page.input_value('#day-to')=='20'
    page.goto(origin+page.get_attribute('#day-share','href'))
    page.wait_for_selector('#day-bars .paired')
    assert page.input_value('#day-city')=='bay-and-yonge'
    assert page.input_value('#day-to')=='20'
    page.select_option('#day-city','garnier')
    assert page.locator('#day-bars b').all_text_contents()==['0','17','6','6']
    page.click('#day-next')
    assert page.input_value('#day-from')=='0' and page.input_value('#day-to')=='1'
    page.select_option('#day-city','hunter-go')
    assert 'Hunter GO Centre' in page.inner_text('#day-bars')
    page.goto(origin+'cities/vancouver/')
    page.click('a[href*="mobi-fares"]')
    page.wait_for_selector('#fare-link')
    assert page.inner_text('#pay-one')=='$18.48' and page.inner_text('#pay-two')=='$20.58'
    assert page.inner_text('#pass-one')==page.inner_text('#pass-two')=='$12.18'
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.locator('#mobi-fares').screenshot(path=screenshots/'vancouver-fares.png')
    page.select_option('#fare-bike','classic')
    page.uncheck('#fare-tax')
    assert page.inner_text('#pass-one')=='$2.90' and page.inner_text('#pass-two')=='$0.00'
    page.fill('#fare-first','')
    assert page.is_hidden('#fare-table') and 'minutes' in page.inner_text('#fare-result')
    page.fill('#fare-first','45')
    assert page.inner_text('#pass-two')=='$4.35'
    page.set_viewport_size({'width':1440,'height':1000})
    page.goto(f'http://127.0.0.1:{server.server_port}/dockdiary/')
    page.locator('.station-result').first.wait_for()
    assert int(page.locator('#station-count').inner_text().replace(',',''))>0
    assert page.input_value('#scope')=='canada'
    assert 4<=page.locator('#network option').count()<100
    # The three closest available stations match the same snapshot and group size.
    assert page.locator('#saved button').count()==4
    assert page.locator('#saved [aria-pressed=true]').inner_text()=='Vancouver'
    assert 'saved check' in page.inner_text('#capture-info')
    assert page.locator('#strip button').count()>0
    page.click('#pick-return')
    page.select_option('#party','2')
    assert page.locator('#pick-return').get_attribute('aria-pressed')=='true'
    link=page.locator('#copy-station').evaluate('a=>a.href')
    assert 'need=docks' in link and 'count=2' in link
    home=page.inner_text('#station-name')
    page.goto(link)
    page.wait_for_function("name=>document.querySelector('#station-name').textContent===name",arg=home)
    assert page.input_value('#party')=='2'
    assert page.locator('#pick-return').get_attribute('aria-pressed')=='true'
    choices=page.locator('#near-list .alternative')
    assert choices.count()<=3
    assert page.locator('#marks g').count()==choices.count()
    if choices.count():
     assert all(int(text.split()[0])>=2 for text in page.locator('.alternative .value').all_inner_texts())
     other=choices.first.locator('strong').text_content()
     choices.first.click()
     assert page.locator('#station-name').text_content()==other
     page.click('#return-to')
     assert page.inner_text('#station-name')==home
    if page.locator('#capture option').count()>1:
     latest=page.input_value('#capture')
     page.click('#earlier')
     assert latest!=page.input_value('#capture')
     assert 'at=' in page.locator('#copy-station').get_attribute('href')
     page.click('#latest')
     assert latest==page.input_value('#capture')
     if page.locator('#strip button').count()>1:
      page.locator('#strip button').first.click()
      page.click('#go-check')
      assert latest!=page.input_value('#capture')
      page.click('#latest')
    page.click('[data-network="sobi-hamilton"]')
    page.wait_for_function("document.querySelector('#location').textContent.includes('Hamilton')")
    assert page.is_hidden('#mobi-fares') and page.is_hidden('#fare-link')
    page.click('[data-network="mobibikes"]')
    page.wait_for_function("document.querySelector('#location').textContent.includes('Vancouver')")
    page.select_option('#scope','world')
    assert page.locator('#network option').count()>100
    page.select_option('#scope','canada')
    page.fill('#network-search','montreal')
    assert page.locator('#network option[value=bixi-montreal]').count()==1
    page.fill('#network-search','')
    page.select_option('#network','sobi-hamilton')
    page.wait_for_function("document.querySelector('#location').textContent.includes('Hamilton')")
    page.select_option('#availability','bikes')
    page.select_option('#sort','bikes')
    page.select_option('#network','mobibikes')
    page.wait_for_function("document.querySelector('#location').textContent.includes('Vancouver')")
    assert page.locator('.station-result').count()==6
    page.click('#next')
    assert page.inner_text('#match-count').startswith('7–12')
    page.click('#prev')
    first_name=page.locator('.station-result strong').first.inner_text()
    page.locator('#station-search').fill(first_name)
    assert page.locator('.station-result').count()>0
    page.locator('.station-result').first.click()
    assert first_name == page.locator('#station-name').inner_text()
    assert page.locator('#heatmap button').count()==42
    page.select_option('#hours','all')
    assert page.locator('#heatmap button').count()==168
    page.locator('#heatmap button').first.click();assert 'observations' in page.locator('#cell-note').inner_text()
    page.locator('#station-search').fill('No such station xyz');assert 'No matching stations' in page.locator('#stations').inner_text()
    page.locator('#station-search').fill('');page.locator('.station-result').first.click()
    page.click('.files summary')
    with page.expect_download() as event:page.locator('#csv').click()
    assert event.value.suggested_filename.endswith('.csv')
    # Reject an API failure without destroying the currently displayed station.
    name=page.locator('#station-name').inner_text()
    page.route('https://api.citybik.es/v2/networks/*',lambda route:route.fulfill(status=503,body='unavailable'))
    page.locator('#refresh').click();page.wait_for_function("document.querySelector('#status').textContent.includes('unchanged')")
    assert page.locator('#station-name').inner_text()==name
    # Long station names must fit inside each selectable row without overlap.
    page.select_option('#hours','6')
    for width in [1440,1024,820,390,320]:
     page.set_viewport_size({'width':width,'height':844})
     assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
     # On tablets the station list has two columns. Compare every pair of
     # bounding boxes in both directions to catch actual overlaps.
     assert page.locator('.station-result').evaluate_all("""rows=>rows.every((r,i)=>{
       const box=r.getBoundingClientRect();
       return r.scrollHeight<=r.clientHeight+1 && r.scrollWidth<=r.clientWidth+1 &&
         rows.slice(0,i).every(other=>{
           const a=other.getBoundingClientRect();
           return a.bottom<=box.top || a.top>=box.bottom || a.right<=box.left || a.left>=box.right;
         });
     })"""),width
     assert page.locator('.heatmap-wrap').evaluate('e=>e.scrollWidth<=e.clientWidth'),width
    page.set_viewport_size({'width':1440,'height':1000})
    page.locator('.workspace').screenshot(path=str(screenshots/'desktop.png'))
    page.set_viewport_size({'width':390,'height':844})
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), page.evaluate('({viewport:innerWidth,page:document.documentElement.scrollWidth,detail:document.querySelector(".detail").getBoundingClientRect().width})')
    page.select_option('#hours','all')
    # Wide weekday/hour tables scroll inside the detail column, never the page.
    assert page.locator('.heatmap-wrap').evaluate('(el) => el.scrollWidth > el.clientWidth')
    assert page.locator('.detail').evaluate('(el) => el.getBoundingClientRect().right <= innerWidth')
    page.select_option('#hours','12')
    page.locator('.station-result').last.click()
    assert page.evaluate("document.activeElement.id==='station-name'")
    page.locator('.workspace').screenshot(path=str(screenshots/'mobile.png'))
    # City guides and their individual station links must reopen the matching network and station.
    toronto=page.get_by_role('link',name='Toronto',exact=True)
    toronto.click();page.get_by_role('heading',name='Toronto bike-share stations and return spaces').wait_for()
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    page.wait_for_selector('#city-finder')
    assert page.locator('#city-rows tr').count()==12
    page.click('#city-next')
    assert page.inner_text('#city-count').startswith('13–24')
    page.select_option('#city-order','spaces')
    station_link=page.locator('#city-rows th a').first
    page.fill('#city-search',station_link.inner_text())
    linked_name=station_link.inner_text()
    station_link.click();page.wait_for_function("text=>document.querySelector('#station-name').textContent.trim()===text.trim()",arg=linked_name)
    assert page.locator('#network').input_value()=='bixi-toronto'
    # Deterministic Bird responses, including an empty undated feed and partial outage.
    import time
    def bird(route):
     key=route.request.url.split('/')[-1].split('.')[0]
     if key=='station_status':
      route.fulfill(status=503,headers={'Access-Control-Allow-Origin':'*'},body='offline');return
     rides=[] if '/halifax/' in route.request.url else [dict(lat=51.05,lon=-114.07,is_reserved=False,is_disabled=False,vehicle_type_id='s')]
     payload=dict(station_information=dict(stations=[dict(lat=44.64,lon=-63.57,name='Morris Street',station_id='p')]),
                  geofencing_zones=dict(geofencing_zones=dict(features=[])),vehicle_types=dict(vehicle_types=[dict(vehicle_type_id='s',form_factor='scooter')]),
                  free_bike_status=dict(bikes=rides))[key]
     route.fulfill(headers={'Access-Control-Allow-Origin':'*'},json=dict(last_updated=0 if key=='free_bike_status' and not rides else int(time.time()),data=payload))
    page.route('https://mds.bird.co/**',bird)
    page.route('https://tile.openstreetmap.org/**',lambda route:route.abort())
    page.locator('a[href="./scooters/"]').click()
    page.locator('#feeds li').first.wait_for()
    assert 'unknown' in page.inner_text('#summary')
    assert 'Could not read' in page.inner_text('#feeds')
    page.fill('#search','Morris');page.locator('#results button').first.click()
    assert 'Morris' in page.inner_text('.leaflet-popup-content')
    page.wait_for_function("""() => {
      const box=document.querySelector('.leaflet-popup-content').getBoundingClientRect();
      const controls=document.querySelector('.leaflet-control-zoom').getBoundingClientRect();
      const map=document.querySelector('#map').getBoundingClientRect();
      return box.top>=map.top && box.bottom<controls.top && box.left>=map.left && box.right<=map.right;
    }""")
    page.select_option('#city','calgary')
    page.locator('#feeds li').first.wait_for()
    page.select_option('#kind','ride')
    assert 'Scooter' in page.inner_text('#results')
    assert 'city=calgary' in page.url
    for width in [1440,390,320]:
     page.set_viewport_size({'width':width,'height':844})
     assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
    assert not errors,errors;browser.close()
   print('Browser checks passed: real capture, directory, filters, history, CSV, failure retention and mobile layout')
  finally:server.shutdown()
if __name__=='__main__':main()
