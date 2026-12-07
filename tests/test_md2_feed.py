import datetime as dt
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from build_md2 import build, normalize_quote  # noqa: E402
from update_feed import UTC, company_universe, review_digest, apply_impact_analysis, substantive_priority  # noqa: E402

NOW = dt.datetime(2026, 12, 7, 17, tzinfo=UTC)
QUOTE = {'asOf': '2026-12-07T16:00:00Z', 'price': 120, 'previousClose': 100, 'volume': 25000}
ROW = {'id': 'event', 'status': 'published', 'url': 'https://www.sec.gov/report',
       'publishedAt': '2026-12-07T16:00:00Z', 'source': 'SEC', 'sourceId': 'sec_0000320193',
       'title': {'en': 'Apple filing'}, 'summary': {'en': 'Source text.'},
       'category': 'companies', 'priority': 5}


class MD2FeedTests(unittest.TestCase):
    def test_data_entitlement_and_event_association(self):
        provider = {'source': 'Test provider', 'quotes': {'AAPL': QUOTE}}
        result = build({'items': [ROW]}, provider, {}, NOW, company_universe())
        self.assertEqual(result['ranking'], [{'ticker': 'AAPL', 'eventId': 'event'}])
        self.assertEqual(result['news'][0]['associated'], ['AAPL'])
        self.assertEqual(result['news'][0]['impacts'], [])
        provider['displayAuthorized'] = True
        result = build({'items': [ROW]}, provider, {}, NOW, company_universe())
        self.assertEqual(result['ranking'][0]['ticker'], 'AAPL')
        self.assertAlmostEqual(result['ranking'][0]['change'], 20)
        self.assertIsNone(result['ranking'][0]['delayMinutes'])

    def test_stale_and_invalid_quotes(self):
        self.assertIsNone(normalize_quote({**QUOTE, 'asOf': '2026-11-01T00:00:00Z'}, NOW))
        self.assertIsNone(normalize_quote({**QUOTE, 'price': float('nan')}, NOW))
        self.assertIsNone(normalize_quote({**QUOTE, 'previousClose': 0}, NOW))

    def test_impact_requires_revision_and_evidence(self):
        impact = {'ticker': 'AAPL', 'sign': '+', 'evidence': 'Reviewed source passage'}
        reviews = {'event': {'digest': review_digest(ROW), 'impacts': [impact]}}
        row = build({'items': [ROW]}, {}, reviews, NOW, company_universe())['news'][0]
        self.assertEqual(row['impacts'], [{'ticker': 'AAPL', 'sign': '+'}])
        changed = {**ROW, 'title': {'en': 'Corrected filing'}}
        row = build({'items': [changed]}, {}, reviews, NOW, company_universe())['news'][0]
        self.assertEqual(row['impacts'], [])

    def test_material_news_ahead_of_generic_speech(self):
        speech = {**ROW, 'title': {'en':'Governor: Financial literacy'},
                  'summary': {'en':''}, 'sourceId':'ecb',
                  'url':'https://www.ecb.europa.eu/press/key/example.html'}
        charge = {**ROW, 'title': {'en':'Regulator charges company with violations'},
                  'summary': {'en':'The regulator announced a settled charge.'}, 'sourceId':'sec'}
        self.assertGreater(substantive_priority(charge), substantive_priority(speech))

    def test_unannounced_event_has_no_direction(self):
        row = {**ROW, 'status': 'scheduled'}
        draft = {'id': row['id'], 'importance': 5, 'impacts': [{'ticker':'AAPL','sign':'+','quote':'Apple filing','reason':'An unsupported price forecast.'}]}
        self.assertFalse(apply_impact_analysis(row, draft, company_universe()))

    def test_indirect_ai_impact_and_revision(self):
        row = {**ROW, 'title': {'en': 'Flooding reduces grain harvest'},
               'summary': {'en': 'Flooding reduces grain harvest in the affected region.'},
               'sourceId': 'example_agriculture', 'category': 'agriculture'}
        draft = {'id': row['id'], 'importance': 5, 'impacts': [
            {'ticker': 'GIS', 'sign': '−', 'quote': 'Flooding reduces grain harvest',
             'reason': 'Reduced grain supply could increase input costs for grain-based food producers.'},
            {'ticker': 'DE', 'sign': '−', 'quote': 'Flooding reduces grain harvest',
             'reason': 'Farm income pressure could weaken agricultural equipment demand.'},
        ]}
        self.assertTrue(apply_impact_analysis(row, draft, company_universe()))
        event = build({'items': [row]}, {}, {}, NOW, company_universe())['news'][0]
        self.assertEqual(event['impacts'], [{'ticker': 'GIS', 'sign': '−'}, {'ticker': 'DE', 'sign': '−'}])
        self.assertEqual(event['impactMethod'], 'gemini')
        self.assertEqual(event['associated'], ['DE', 'GIS'])
        changed = {**row, 'title': {'en': 'Flood damage estimates withdrawn'}}
        self.assertEqual(build({'items': [changed]}, {}, {}, NOW, company_universe())['news'][0]['impacts'], [])
        invalid = {**draft, 'impacts': [{**draft['impacts'][0], 'quote': 'invented evidence'}]}
        self.assertFalse(apply_impact_analysis(row, invalid, company_universe()))
        self.assertFalse(apply_impact_analysis(row, {**draft, 'impacts': draft['impacts'] * 2}, company_universe()))

    def test_future_and_demonstration(self):
        rows = [{**ROW, 'demo': True}, {**ROW, 'id': 'future', 'status': 'scheduled',
                'eventDate': '2026-12-08', 'eventTime': '08:30', 'eventZone': 'ET'}]
        result = build({'items': rows}, {}, {}, NOW, company_universe())['news']
        self.assertEqual([row['id'] for row in result], ['future'])
        self.assertTrue(result[0]['upcoming'])
        self.assertEqual(result[0]['zone'], 'ET')

    def test_push_migration_preserves_existing_subscription(self):
        import sqlite3
        from update_feed import ROOT

        connection = sqlite3.connect(':memory:')
        connection.execute('PRAGMA foreign_keys=ON')
        connection.executescript((ROOT / 'scripts/push-schema.sql').read_text())
        connection.execute("INSERT INTO subscriptions(endpoint,p256dh,auth,token_hash,lang,zone) VALUES ('endpoint','key','auth','digest','ru','UTC')")
        migration = (ROOT / 'scripts/push-md2-migration.sql').read_text()
        connection.executescript(migration)
        connection.executescript(migration)
        query = ('SELECT coalesce(digest,1),coalesce(urgent,0) FROM subscriptions '
                 'LEFT JOIN md2_push_prefs USING (endpoint)')
        self.assertEqual(connection.execute(query).fetchall(), [(1, 0)])
        connection.execute("INSERT INTO md2_push_prefs VALUES ('endpoint',0,1)")
        self.assertEqual(connection.execute(query).fetchall(), [(0, 1)])
        connection.execute('DELETE FROM subscriptions')
        self.assertEqual(connection.execute('SELECT count(*) FROM md2_push_prefs').fetchone(), (0,))

    def test_news_rank_uses_priority_and_recency_without_filling_missing_tickers(self):
        rows = [
            {**ROW, 'id': 'older', 'ticker': 'AAPL', 'priority': 4,
             'publishedAt': '2026-12-05T16:00:00Z'},
            {**ROW, 'id': 'recent', 'ticker': 'MSFT', 'priority': 4,
             'url': 'https://www.sec.gov/recent', 'sourceId': 'company'},
            {**ROW, 'id': 'important', 'ticker': 'NVDA', 'priority': 5,
             'url': 'https://www.sec.gov/important', 'sourceId': 'company',
             'publishedAt': '2026-12-06T16:00:00Z'},
        ]
        result = build({'items': rows}, {}, {}, NOW, company_universe())
        self.assertEqual(result['rankingMethod'], 'news')
        self.assertEqual([item['ticker'] for item in result['ranking']], ['NVDA', 'MSFT', 'AAPL'])
        self.assertTrue(all('price' not in item for item in result['ranking']))
