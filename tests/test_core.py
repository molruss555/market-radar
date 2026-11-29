import importlib.util, unittest, datetime as dt, json, pathlib, tempfile
from unittest.mock import patch
p=pathlib.Path(__file__).resolve().parents[1]/'scripts/update_feed.py'
spec=importlib.util.spec_from_file_location('feed',p);f=importlib.util.module_from_spec(spec);spec.loader.exec_module(f)
SRC=f.SOURCES[0]; CAL=next(x for x in f.SOURCES if x['type']=='calendar')
class Tests(unittest.TestCase):
 def row(self,title='Title',key='a',status='published'):
  return f.record(SRC,key,title,'A fact. Another fact. Extra.', 'https://example.org/a',f.NOW,status=status)
 def test_rss(self):
  date=f.email.utils.format_datetime(f.NOW);xml=f'<rss><channel><item><guid>abc</guid><title>A fact</title><link>https://example.org/a</link><pubDate>{date}</pubDate><description>One fact. Two facts. Three facts.</description></item></channel></rss>'.encode(); r=f.rss(SRC,xml)[0];self.assertIsNone(r['eventDate']);self.assertEqual(r['summary']['en'],'One fact. Two facts. Three facts.');self.assertEqual(r['dateKind'],'published')
 def test_atom(self):
  xml=f'<feed xmlns="http://www.w3.org/2005/Atom"><entry><id>abc</id><title>A</title><link href="https://example.org/a"/><updated>{f.iso(f.NOW)}</updated><summary>B</summary></entry></feed>'.encode(); self.assertEqual(f.rss(SRC,xml)[0]['dateKind'],'source_timestamp')
 def test_dtd_rejected(self):
  with self.assertRaises(ValueError):f.rss(SRC,b'<!DOCTYPE rss><rss/>')
 def test_update(self):
  a=self.row();a['translations']={'ru':{'title':'old'}};b=self.row('Corrected');r=f.merge([a],[b],False);self.assertEqual(r[0]['title']['en'],'Corrected');self.assertNotIn('translations',r[0])
 def test_keep_unchanged(self):
  a=self.row();a['translations']={'ru':{'title':'old'}};self.assertEqual(f.merge([a],[self.row()],False),[a])
 def test_dedup(self):self.assertEqual(len(f.merge([], [self.row(key='x'),self.row(key='y')],False)),1)
 def test_ai_bad_number(self):
  a=self.row();row={'id':a['id'],'ru_title':'7','ru_summary':'','es_title':'Test','es_summary':'','en_summary':'','category':'economy','importance':4};self.assertFalse(f.ai_apply(a,row));self.assertNotIn('translations',a)
 def test_ai_good_and_original(self):
  a=self.row();row={'id':a['id'],'ru_title':'Факт','ru_summary':'','es_title':'Hecho','es_summary':'','en_summary':a['summary']['en'],'category':'economy','importance':4};self.assertTrue(f.ai_apply(a,row));self.assertEqual(a['quality'],'ai_unreviewed');self.assertEqual(a['title']['en'],'Title')
 def test_calendar(self):
  d=(f.NOW+dt.timedelta(days=3)).strftime('%Y%m%d');raw=f'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:cal\r\nDTSTART;TZID=America/New_York:{d}T083000\r\nSUMMARY:Employment\r\nEND:VEVENT\r\nEND:VCALENDAR'.encode();a=f.ical(CAL,raw)[0];self.assertEqual(a['eventTime'],'08:30');self.assertEqual(a['eventZone'],'ET');self.assertEqual(f.merge([a],[],True)[0]['status'],'withdrawn');self.assertEqual(f.merge([a],[],False)[0]['status'],'scheduled')
 def test_reschedule_stable(self):
  a=f.record(CAL,'a','Release','','https://example.org/a',event=f.NOW+dt.timedelta(days=2),status='scheduled',zone='UTC');b=f.record(CAL,'a','Release','','https://example.org/a',event=f.NOW+dt.timedelta(days=3),status='scheduled',zone='UTC');r=f.merge([a],[b],True);self.assertEqual(r[0]['status'],'rescheduled');b={**b,'status':'scheduled'};self.assertEqual(f.merge(r,[b],True)[0]['status'],'rescheduled')
 def test_all_failed_preserves(self):
  with tempfile.TemporaryDirectory() as d:
   out=pathlib.Path(d)/'news.json';out.write_text('{"items":[]}');before=out.read_text()
   with patch.object(f,'OUT',out),patch.object(f,'fetch',side_effect=OSError):self.assertEqual(f.main(),1)
   self.assertEqual(out.read_text(),before)
 def test_no_timezone(self):self.assertIsNone(f.parse_date('2026-01-01T10:00:00'))
 def test_quake(self):
  src=next(s for s in f.SOURCES if s['type']=='quake');ms=int(f.NOW.timestamp()*1000);a=f.quake(src,json.dumps({'features':[{'id':'quake','properties':{'mag':5.2,'time':ms,'updated':ms,'url':'https://earthquake.usgs.gov/x'}}]}).encode())[0];self.assertEqual(a['status'],'occurred');self.assertEqual(a['eventZone'],'UTC');self.assertEqual(a['dateKind'],'source_timestamp')
 def test_negation_cannot_replace_source(self):
  a=self.row('Factory is not closed'); row={'id':a['id'],'ru_title':'Завод закрыт','ru_summary':'','es_title':'Fábrica cerrada','es_summary':'','en_summary':'Factory is closed','category':'economy','importance':4};self.assertFalse(f.ai_apply(a,row));self.assertEqual(a['title']['en'],'Factory is not closed')
 def test_draft_requires_review_and_revision(self):
  a=self.row();row={'id':a['id'],'ru_title':'Факт','ru_summary':'','es_title':'Hecho','es_summary':'','category':'economy','importance':4};self.assertTrue(f.ai_apply(a,row));f.approved(a,{});self.assertFalse(a.get('reviewed'));r={a['id']:{'digest':f.review_digest(a)}};f.approved(a,r);self.assertTrue(a['reviewed']);a['title']['en']='Corrected';f.approved(a,r);self.assertFalse(a.get('reviewed'))
 def test_no_invented_summary(self):
  a=self.row();a['summary']['en']='';row={'id':a['id'],'ru_title':'Факт','ru_summary':'Новость','es_title':'Hecho','es_summary':'','category':'economy','importance':4};self.assertFalse(f.ai_apply(a,row))
 def test_no_truncated_context(self):
  self.assertEqual(f.excerpt('A'*400+' not true'), '')
 def test_archive_uses_original_date(self):
  a=self.row();a['publishedAt']=f.iso(f.NOW-dt.timedelta(days=91));self.assertEqual(f.merge([a],[],False),[])
 def test_quake_metrics(self):
  src=next(s for s in f.SOURCES if s['type']=='quake');ms=int(f.NOW.timestamp()*1000);a=f.quake(src,json.dumps({'features':[{'id':'q','properties':{'mag':5.2,'place':'Example','time':ms,'url':'https://earthquake.usgs.gov/x'}}]}).encode())[0];self.assertEqual(a['facts'][0]['value'],'5.2');self.assertEqual(a['facts'][0]['source'],a['url'])
 def test_edgar(self):
  src=next(s for s in f.SOURCES if s['type']=='edgar');d={'cik':int(src['cik']),'name':'Example Company','filings':{'recent':{'form':['8-K'],'acceptanceDateTime':[f.iso(f.NOW)],'accessionNumber':['0000320193-26-000001'],'items':['5.02']}}};r=f.edgar(src,json.dumps(d).encode())[0];self.assertEqual(r['category'],'executives');self.assertIsNone(r['eventDate']);self.assertEqual(r['facts'][1]['value'],'8-K');self.assertEqual(r['facts'][2]['value'],'5.02')
 def test_manual_facts_review(self):
  a=self.row();fact={'label':{'ru':'Масштаб','en':'Scale','es':'Escala'},'value':'7%','source':'https://example.org/report','evidence':'Source says 7%'};f.approved(a,{a['id']:{'digest':f.review_digest(a),'facts':[fact]}});self.assertEqual(a['reviewedFacts'],[fact]);a['title']['en']='Correction';f.approved(a,{});self.assertNotIn('reviewedFacts',a)
 def test_push_sql_cap(self):
  import sqlite3
  db=sqlite3.connect(':memory:');db.executescript((f.ROOT/'scripts/push-schema.sql').read_text());
  for i in range(100):db.execute('INSERT INTO subscriptions(endpoint,p256dh,auth,token_hash,lang,zone) VALUES(?,?,?,?,?,?)',(str(i),'a','b','c','ru','UTC'))
  with self.assertRaises(sqlite3.IntegrityError):db.execute('INSERT INTO subscriptions(endpoint,p256dh,auth,token_hash,lang,zone) VALUES(?,?,?,?,?,?)',('101','a','b','c','ru','UTC'))
  self.assertEqual(db.execute("UPDATE subscriptions SET last_revision='2026-01-01T00:00:00Z' WHERE endpoint='1' AND last_revision<'2026-01-01T00:00:00Z'").rowcount,1);self.assertEqual(db.execute("UPDATE subscriptions SET last_revision='2026-01-01T00:00:00Z' WHERE endpoint='1' AND last_revision<'2026-01-01T00:00:00Z'").rowcount,0)
if __name__=='__main__':unittest.main()
