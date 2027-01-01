# Dock Diary

A bike-share station explorer and sampled-availability diary, with retained captures for Vancouver’s Mobi, Bike Share Toronto, BIXI Montréal and Hamilton’s SoBi. The public app reads retained hourly captures, searches the full CityBikes directory, supports a manual current lookup for any station-based network, and compares station observations by local weekday/hour. No account or API key is needed.

<!-- coolcode:guide -->
At Vancouver’s Second Beach on Christmas Day 2026, the north station showed 3 available bikes and the south 12. By the afternoon the north showed 18 and the south 3. Change either time, switch to return spaces or replay a different city. These are saved checks. The counts cannot identify individual trips.

Start with a Canadian city guide. Search a street or sort by most bikes or return spaces. The diary shows six stations per page. Choose one, then select a six-hour period or all 24 hours to inspect samples. Hamilton’s saved history starts December 4, 2026. Choose a saved city to see the latest local check, how many reporting stations had a bike or return space, and when the retained window began. Each station links to its interactive weekday/hour history. Toronto and Montréal began with an actual capture on November 28, 2026. A saved reading is a sample and cannot establish how long a station stayed empty. For a current check, choose Fetch current availability. Download a diary to keep manual lookups.
Try Morris Street in the Halifax Bird scooter map. Parking, riding zones and current listings are separate. The eight Bird city feeds have no saved vehicle history here.

In Vancouver, choose Mobi ride costs. One 40-minute e-bike ride costs an estimated $18.48 including tax on Pay Per Ride. Dock after 20 minutes and start again for another 20 and the second unlock raises the total to $20.58. An existing Monthly Pass gives $12.18 in ride fees either way. Change to a classic bike to see the effect of a fresh 30-minute allowance.
<!-- /coolcode:guide -->

## Two stations on one day

[Compare the two ends of Second Beach](https://coolcode.ca/dockdiary/?day=second-beach&from=10&to=15&show=bikes#replay). The two columns show earlier and later captures in the city’s local time. Both use a scale from zero to the largest usable reading of that kind at either station that day. A pause, stale count or unknown value stays labelled. A switch in counts does not tell us whether riders or staff moved the bikes. Open **Check the readings** for all the selected source rows, observation times, the original network file and links to the latest diary.

These paired CityBikes snapshots stay separate from the hourly rolling files. To add another saved day, choose an existing commit before its observations roll off. From the repository root run the command below with a new slug, the full revision, network, local date and station IDs. The script refuses to overwrite an existing day.

```sh
python3 scripts/preserve_day.py 981ef70b0759acf9029a7323a2cbf21850b0493b mobibikes 2026-12-25 f4aeec99b6318b1a83743b49db6ee4ca 9aa325529164ec68b4d96c4f1c4fc7c1 second-beach-copy
```

Append a record in `web/days/index.json` with the matching ID, city, location, two short literal excerpts of the station names and zero-based indices for the earlier and later checks. Check the local date, clock offset, service flags and labels against the original capture. Never change the meaning of a published ID. Run the build and browser checks below and commit both files together. The first entry opens on a fresh visit. Changing the saved example never makes a live request or replaces the working diary. The finder and the existing city and station links still use the rolling data.

## Compare Vancouver ride fees

[Does docking halfway save money?](https://coolcode.ca/dockdiary/?network=mobibikes#mobi-fares) Compare a single uninterrupted ride with two completed rentals for the same rider and bike type. Enter the two lengths as whole minutes. Check that the bike confirms a successful return before starting again. A pause with the rental still open counts toward the same ride. Nearby station readings cannot guarantee a return space or another bike.

The [Mobi price list](https://www.mobibikes.ca/en/offers-subscription) and [rental terms](https://www.mobibikes.ca/en/terms-and-conditions) were checked January 1, 2027. The example uses a 5% tax estimate rounded to cents on each scenario subtotal. Separate charges can round differently. Only the standard Pay Per Ride and existing Monthly Pass usage fees are compared. Pass purchase, renewals and penalties are excluded. Each classic ride on an existing Monthly Pass gets a fresh 30 minutes. The e-bike rate on that pass applies from the first minute and stays constant past 30 minutes. The single ride must fit Mobi’s 16-hour rental limit.

The rate example stays independent of capture dates, rider group size and operator feeds. Edits stay in the tab. To update rates, review Mobi’s public pages, change the cent values and included minutes in `web/mobi.mjs`, update the review date and explanation in `web/index.html`, and refresh the guide and tests. The scheduled station collector never changes fares.

## Find nearby stations

Choose a saved city, find your starting station and select **Pick up** or **Return** for one to six riders. The selected check shows up to three other stations in the same network with enough bikes or return spaces. For example, [look for two return spaces near 10th & Cambie](https://coolcode.ca/dockdiary/?network=mobibikes&station=7a19c49f486d7c0c02b3685d7b240448&need=docks&count=2#station-name). Select a letter or a row to inspect an alternative. **Back to** returns to the preceding station.

Distances use the haversine formula and the most recently saved station coordinates. The north-up diagram uses one distance scale and draws a line to a displaced label when points overlap. A street route may be longer or cross barriers. A station needs a usable reading for the chosen service at that check. Stations outside the text search still count. Coordinates are required and the selected station is excluded. No device location or map tiles are needed. Check the operator before riding.

**Copy link** shares the network, station, pickup or return and rider count. The latest view opens the latest published check on each visit. Links to earlier checks add the capture time. When the rolling window moves past it, the page explains why it shows the latest check. Manual and imported checks stay in the tab and can be downloaded as JSON.

The strip chart shows the latest 24 distinct observations through the selected check or fewer when only a short history is available. Select a bar to inspect its time and count. **Open this check** takes the entire diary back to that capture. Bar spacing represents observations, so equal spacing need not mean equal elapsed time. Change the history measurement to switch between bikes and return spaces. The weekday and hour table uses the entire retained window through that capture.

## Bird scooters

[Explore the map](https://coolcode.ca/dockdiary/scooters/?city=halifax). Opening the map, choosing a city or checking again requests five public Bird GBFS v2 feeds directly in the browser. Each source has its own timestamp and failure state. OpenStreetMap receives regular map tile requests for the visible area. The street filter stays local. No API keys, geolocation, collector changes, trip inference or archived Bird data. Consult Bird for reuse terms. Its advertised licence PDF was unavailable at review.

The 15-minute display window applies to both the vehicle feed and any supplied vehicle time. Station counts require fresh feed and station times and an installed station. Their rental and return flags apply separately. A parking point can be virtual. Missing or empty vehicle feeds cannot establish citywide availability. Zone colours summarize the published start/end flag. Check signs and the app for current rules, exceptions and service. City feeds may remain online outside the season.

To add a city, verify the five endpoints and browser access against Bird's discovery document, then add the select option and the fallback centre in web/scooters. Update coverage text, tags and tests. Leaflet 1.9.4 is served locally from its npm distribution for accessible pan and zoom alongside the searchable list. Its BSD licence is in web/leaflet/LICENSE.txt. No marker image plugin is used.

## Use it

[Browse the Vancouver, Toronto, Montréal and Hamilton station guides](https://coolcode.ca/dockdiary/cities/).

1. Open [Dock Diary](https://coolcode.ca/dockdiary/). The saved Mobi capture loads immediately without contacting CityBikes.
2. Search stations by name or ID. Filter for bikes or return spaces, empty, full, paused or stale readings. Sort by usable counts. Missing, paused and stale counts remain outside the available totals. Select any result to see its timestamp, counts and an OpenStreetMap link.
3. Change the **saved check** to inspect an earlier saved response. Its counts and freshness are calculated for that response; its history stops at that capture.
4. A station's heatmap groups source observations by the chosen IANA time zone. Click an hour to inspect its denominator. Asterisks identify cells below the configurable minimum sample count (three initially).
5. The directory opens on Canada. Select **Worldwide** for the full directory. Choose another city and **Fetch current availability**. New queries are opt-in, one request per click with a 30-second cooldown. A failed lookup retains the previous visible result. Networks with only roaming vehicles and no stations are explicitly unsupported by this station diary.
6. Open **Import or export data**. **Save diary JSON** downloads all captures held for the displayed network. **Export capture CSV** downloads the selected capture. **Import a diary** merges the same network's captures in tab memory; these never automatically enter the public repository. Imported files are capped at 30 MB and validated.

For example, three distinct Monday 08:00 station observations with bike counts 0, 3 and 0 show **67%** sampled unavailability. They do not show that the station was empty for 40 minutes. At launch most cells have no samples; useful comparisons require repeated observations over time.

## Data and interpretation

- Source: [CityBikes v2](https://docs.citybik.es/api/) and [API schema](https://api.citybik.es/v2/), supplied by [CityBikes](https://citybik.es/). This project visibly attributes and links CityBikes under its [terms](https://docs.citybik.es/api/tos).
- Basic public access is limited to **300 requests per hour**. This collector normally makes five requests each hour for the directory and four configured networks. Request a key from CityBikes only if a future deployment genuinely needs more; do not add one to browser code.
- The initial directory was fetched on 23 November 2026 and contains **815 networks**. The initial Mobi capture contains **261 stations**. These are initial source counts, not limits; the UI derives them from the actual directory and selected capture.
- Available bikes and empty docks are instantaneous source values. They are not demand, trip counts or durations. Maintenance, rebalancing and service pauses can affect them. Unknown values remain null; zero remains zero.
- `capturedAt` is our retrieval timestamp. Each observation also preserves the provider's station update timestamp, using `extra.last_updated` when supplied and the CityBikes station timestamp otherwise. CityBikes' duplicated `+00:00Z` suffix is normalized, and naive source timestamps are treated as UTC.
- Heatmaps count distinct station timestamps once. Readings older than `staleMinutes` **at capture**, absent counts and relevant explicitly paused rental/return service are excluded. A missing service flag is retained as unknown rather than invented. Check the operator before travelling.
- Historical captures keep their own station coverage; new and removed stations do not rewrite old counts. Station labels/coordinates use the newest captured metadata for that station ID. Capture gaps and short sample histories remain visible.
- [CityBikes historical data](https://data.citybik.es/) is a separate upstream resource; this app does **not** claim to import that archive. Its diary begins with its actual first saved capture.

## Expand or customize

Edit **`web/config.json`**. Defaults are conveniences, never an exclusive UI list. The browser directory permits all station-based networks returned by CityBikes. The four configured cities share the same validated CityBikes collector. Operator references are [Mobi](https://www.mobibikes.ca/), [Bike Share Toronto](https://bikesharetoronto.com/) and [BIXI Montréal open data](https://bixi.com/en/open-data/). Hamilton began with a real CityBikes capture on December 4, 2026. Its first 201 stations do not imply earlier history. Québec City and Saguenay are available for manual checks when listed. Seasonal pauses can leave a network with no usable current readings. Toronto, Hamilton and Montréal retain at most 168 captures each to keep the larger station files manageable. Vancouver retains up to 672. All three have a 28-day age ceiling; each city guide gives its actual retained range. The offline build generates each city page and the tool sitemap from the same archived values.

The full configuration fields are:

| Field | Meaning |
| --- | --- |
| `defaultNetwork` | Initially displayed tracked network ID. Must be present in `trackedNetworks`. |
| `trackedNetworks` | Objects with CityBikes `id`, descriptive `label` and an IANA `timezone`. Optional fields include `city`, `province`, `slug`, `operator` and a per-network `maxCaptures` ceiling. |
| `historyDays` | Rolling published history, initially 28 days; allowed 1–90. |
| `maxCapturesPerNetwork` | Hard capture bound, initially 672; allowed 1–2160. Older captures remain in Git history after rolling out. |
| `staleMinutes` | Maximum source age at retrieval for aggregate counts and heatmaps, initially 60. |
| `minimumSamplesPerCell` | Threshold for the low-sample asterisk, initially 3. It is not a statistical confidence claim. |
| `maxStationsPerNetwork` | Collector response sanity bound, initially 15,000; can expand up to 30,000. |
| `maxTrackedNetworks` | Collector request budget, initially 12; at most 30. |
| `requestTimeoutSeconds` | Per-request timeout, initially 35 seconds. |
| `liveCooldownSeconds` | Browser's minimum interval between manual lookups, initially 30 seconds. |

**Refresh after editing:** Commit/push the config, then open Actions → **Dock Diary · Capture, check and publish** → **Run workflow** on `main`. An ordinary code push builds the existing data offline; it does not fetch new observations. The manual and hourly `:17` UTC runs call `scripts/collect.py`, validate all configured networks, run tests and the browser check, commit only the data, and deploy. The new network then appears in the public retained diary. Locally:

```sh
python3 scripts/collect.py
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
```

Collection is all-or-nothing for the configured set: unavailable/invalid sources fail before replacing saved files, and failed CI does not deploy. GitHub schedules can be delayed, skipped or disabled after prolonged repository inactivity. Inspect the displayed capture date, not just whether the site loads. Data are rolling retained captures, not an indefinitely growing full archive. Download diaries when you want an independent copy.

## Privacy and operation

The page loads its own saved JSON by default. A manual lookup sends only the selected network ID (plus ordinary connection information) to CityBikes. It does not request your device location. Station search, imported files and exports are processed locally without persistence. No API key, framework or runtime server is required. Shared CoolCode aggregate page metrics and the report link are added by the build.

The app works from a project subpath, with relative assets. GitHub Pages serves `dist/`; no CNAME or Cloudflare service is required. UI source is in `web/`; pure transformations are in `web/model.mjs` and `web/nearby.mjs`; the standard-library collector is `scripts/collect.py`. `tests/browser_smoke.py` runs in CI, checking saved data, filtering, export, failure retention and mobile overflow.

Related tools: [Trailglass](https://coolcode.ca/trailglass/) and [Road Pulse](https://coolcode.ca/roadpulse/).

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [pages.yml](.github/workflows/pages.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/dockdiary/actions) with the [published freshness data](https://coolcode.ca/dockdiary/data/index.json).
<!-- /schedule-reliability -->

## Browser download size

Each city has its own browser copy. Repeated station identifiers share a dictionary. The count for each captured hour preserves the station list at that time. The complete public JSON keeps its address and is the fallback when streaming decompression or the smaller copy is unavailable. No new service is needed.

Run `python3 scripts/build.py` to regenerate the browser copies. The build compares gzip sizes and warns if an optimized file exceeds 800,000 bytes. This is a project performance target. After building, run `node tests/check-downloads.mjs` to compare every decoded field with the original and exercise fallback responses.
