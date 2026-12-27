"""Prepare fixed, local-time comparisons independent of the rolling archive."""
from datetime import timedelta
from html import escape
import json
import re
from zoneinfo import ZoneInfo
from cities import timestamp, reading_values


def replay(config, archive, stale):
    zone = ZoneInfo(archive['zone'])
    if not re.fullmatch('[0-9a-f]{40}',archive['revision']):
        raise ValueError('Missing archive revision')
    first, second = archive['checks'][0][1:]
    if first[0] == second[0] or len(config['labels']) != 2 or any(
            not label or label not in name for label,name in zip(config['labels'],archive['stations'])):
        raise ValueError('Use distinct stations and literal excerpts from their names')
    items = []
    for at, a, b in archive['checks']:
        when = timestamp(at)
        local = when.astimezone(zone)
        if (local.date().isoformat() != archive['date'] or a[0] != first[0] or b[0] != second[0]
            or items and at <= items[-1]['at']):
            raise ValueError('Station identity, day or time order changed')
        values = []
        for row in a,b:
            age = when - timestamp(row[3])
            if age < timedelta(0):
                raise ValueError('Observation after the capture')
            readings = reading_values(row,when - timedelta(minutes=stale))
            if any(isinstance(n,int) and n < 0 for n in readings):
                raise ValueError('Invalid negative reading')
            values.append(readings)
        items.append(dict(time=local.strftime('%H:%M'),at=at,values=values))
    if not 0 <= config['from'] < config['to'] < len(items):
        raise ValueError('Choose two checks in chronological order')
    return {**config,'checks':items,'network':archive['network'],'date':archive['date'],
            'full':archive['stations'],'stationIds':[first[0],second[0]],
            'revision':archive['revision']}


def render_days(stage, page):
    folder = stage / 'days'
    stale = json.loads((stage / 'config.json').read_text())['staleMinutes']
    days = []
    for item in json.loads((folder / 'index.json').read_text()):
        slug = item['id']
        if not re.fullmatch('[a-z0-9-]+',slug) or any(d['id']==slug for d in days):
            raise ValueError('Each replay needs its own URL')
        days.append(replay(item,json.loads((folder / (slug+'.json')).read_text()),stale))
    day = days[0]
    a,b = (day['checks'][day[key]] for key in ('from','to'))
    summary = [f'{day["city"]} · {day["date"]} · Available bikes at {a["time"]} and {b["time"]} local time']
    for i,name in enumerate(day['labels']):
        summary.append(f'{name} · {a["values"][i][0]} → {b["values"][i][0]}')
    fallback = ''.join(f'<p>{escape(text)}</p>' for text in summary)
    return page.replace('{{DAY_SUMMARY}}',fallback).replace('{{REPLAYS}}',json.dumps(
        days,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c'))
