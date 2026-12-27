"""Freeze selected station rows from a reviewed commit while the rolling file still contains them."""
import argparse
from datetime import datetime
import json
from pathlib import Path
import re
import subprocess
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]


def preserve(source, pair, day, zone):
    def local(timestamp):
        return datetime.fromisoformat(timestamp.replace('Z', '+00:00')).astimezone(ZoneInfo(zone))
    if len(pair) != 2 or pair[0] == pair[1]:
        raise ValueError('Select two different stations')
    history = []
    for capture in source['captures']:
        stamp = capture['capturedAt']
        if local(stamp).date().isoformat() != day:
            continue
        by_id = {r[0]:r for r in capture['rows'] if r[0] in pair}
        if all(s in by_id for s in pair):
            history.append([stamp, *[by_id[s] for s in pair]])
    if not history:
        raise ValueError('No paired checks on this date')
    return {'date':day, 'zone':zone, 'network':source['network']['id'],
            'stations':[source['stations'][s]['name'] for s in pair], 'checks':history}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ('revision','network','day','first','second','slug'):
        parser.add_argument(key)
    args = parser.parse_args()
    if not (re.fullmatch('[a-f0-9]{40}',args.revision) and
            re.fullmatch('[a-z0-9-]+',args.slug) and re.fullmatch('[a-z0-9_-]+',args.network)):
        parser.error('Use a full commit ID, valid network and lowercase slug')
    path = f'web/data/{args.network}.json'
    data = json.loads(subprocess.check_output(['git','show',f'{args.revision}:{path}'],cwd=ROOT))
    entry = preserve(data,[args.first,args.second],args.day,data['network']['timezone'])
    entry['revision'] = args.revision
    folder = ROOT / 'web' / 'days'
    folder.mkdir(exist_ok=True)
    with (folder / (args.slug + '.json')).open('x') as f:
        json.dump(entry,f,ensure_ascii=False,separators=(',',':'))
        f.write('\n')


if __name__ == '__main__':
    main()
