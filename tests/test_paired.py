from datetime import datetime
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT / 'scripts'))
from paired import replay
from preserve_day import preserve


class PairTests(unittest.TestCase):
    def setUp(self):
        folder = ROOT/'web'/'days'
        self.choice = json.loads((folder/'index.json').read_text())[0]
        self.archive = json.loads((folder/'second-beach.json').read_text())

    def test_preserve_exact_rows_and_use_service_flags(self):
        source = self.archive
        row = source['checks'][1]
        row[1][4] = False
        row[2][3] = '2026-12-25T05:00:00Z'
        self.assertEqual(replay(self.choice, source, 60)['checks'][1]['values'],
                         [('Paused',25), ('Stale','Stale')])
        key_a, key_b = (r[0] for r in row[1:])
        fixture = dict(network={'id':source['network']},stations={key_a:{'name':'A'},key_b:{'name':'B'}},
                       captures=[dict(capturedAt=row[0],rows=row[1:])])
        saved = preserve(fixture,[key_b,key_a],source['date'],source['zone'])
        self.assertEqual(saved['checks'][0],[row[0],row[2],row[1]])
        with self.assertRaises(ValueError):
            preserve(fixture,[key_a,key_b],'2026-12-24',source['zone'])

    def test_two_checks_and_station_consistency(self):
        saved = replay(self.choice,self.archive,60)
        self.assertEqual([saved['checks'][i]['values'] for i in (10,15)],
                         [[(3,25),(12,6)],[(18,10),(3,15)]])
        self.archive['checks'][10][2][0] = 'swapped'
        with self.assertRaises(ValueError):
            replay(self.choice,self.archive,60)

    def test_add_another_date_selection_without_changing_the_rolling_archive(self):
        extra = dict(self.choice,id='midday',to=13)
        self.assertEqual(replay(extra,self.archive,60)['checks'][13]['values'],[(12,16),(9,9)])
        with self.assertRaises(ValueError):
            replay(dict(extra,to=10),self.archive,60)
