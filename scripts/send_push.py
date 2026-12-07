"""Optional pilot sender; run only after confirmed site deployment. Never log endpoints/keys."""
import datetime as dt,json,os,sys,time,urllib.request,urllib.parse,urllib.error
from zoneinfo import ZoneInfo
from pathlib import Path

def main():
 base=os.getenv('MR_SITE_URL','').strip().rstrip('/'); token=os.getenv('PUSH_ADMIN_TOKEN',''); key=os.getenv('VAPID_PRIVATE_KEY','');contact=os.getenv('VAPID_CONTACT','')
 if not all((base,token,key,contact)):print('Push not configured; skip');return 0
 u=urllib.parse.urlsplit(base)
 if u.scheme!='https' or not u.hostname or u.username or u.password or u.path or u.query or u.fragment:
  print('MR_SITE_URL must be an HTTPS site origin without a path');return 1
 from pywebpush import webpush,WebPushException
 md2=os.getenv('PUSH_MD2_ENABLED')=='1'
 alerts={}
 if md2:
  candidate=json.loads((Path(__file__).resolve().parents[1]/'public/data/md2.json').read_text())
  alerts=candidate.get('notifications',{})
  if not alerts.get('new'):print('No new MD 2.0 events; skip');return 0
 expected=json.loads((Path(__file__).resolve().parents[1]/'public/data/news.json').read_text())
 if not expected.get('changed'):print('No changes; skip');return 0
 def req(route,body=None):
  headers={'Content-Type':'application/json'}
  if body is not None:headers['Authorization']='Bearer '+token
  r=urllib.request.Request(base+route,data=json.dumps(body).encode() if body is not None else None,headers=headers,method='POST' if body is not None else 'GET')
  with urllib.request.urlopen(r,timeout=15) as f:return json.load(f)
 # Confirm the exact revision; avoid stale cache and log safe diagnostic details.
 revision=expected['generatedAt']
 print(f'Expected deployment revision: {revision}',flush=True)
 for attempt in range(1,31):
  try:
   query=urllib.parse.urlencode({'revision':revision,'check':f'{time.time_ns()}'})
   request=urllib.request.Request(base+('/data/md2.json?' if md2 else '/data/news.json?')+query,headers={'User-Agent':'MarketRadar/1.0','Accept':'application/json','Cache-Control':'no-cache','Pragma':'no-cache'})
   with urllib.request.urlopen(request,timeout=10) as f:actual=json.load(f)
   actual_revision=actual.get('generatedAt')
   if actual_revision==revision:
    print(f'Deployment confirmed on attempt {attempt}',flush=True);break
   # Only print the revision if it is a valid ISO timestamp, not arbitrary response text.
   try:
    actual_revision=dt.datetime.fromisoformat(actual_revision).isoformat()
   except (TypeError,ValueError):actual_revision='missing or invalid'
   print(f'Deployment check {attempt}/30: observed {actual_revision}',flush=True)
  except urllib.error.HTTPError as e:
   print(f'Deployment check {attempt}/30: HTTP {e.code}',flush=True)
  except Exception as e:
   print(f'Deployment check {attempt}/30: {type(e).__name__}',flush=True)
  if attempt<30:time.sleep(10)
 else:print('Deployment not confirmed; no push',flush=True);return 1
 if md2 and not req('/api/push-config').get('md2'):
  print('MD 2.0 Push is not enabled in Pages; no push',flush=True);return 1
 records=req('/api/list',{})['items'];sent=0;fail=0
 for row in records[:100]:
  try:
   u=urllib.parse.urlsplit(row['endpoint']);h=u.hostname or ''
   if u.scheme!='https' or u.username or u.password or u.port or not(h in ('fcm.googleapis.com','web.push.apple.com','updates.push.services.mozilla.com') or h.endswith('.push.apple.com') or h.endswith('.notify.windows.com')):continue
   if row['quiet'] and (dt.datetime.now(ZoneInfo(row['zone'])).hour>=22 or dt.datetime.now(ZoneInfo(row['zone'])).hour<6):continue
   if row.get('last_revision','')>=expected['generatedAt']:continue
   urgent=md2 and alerts.get('urgent') and row.get('urgent')==1
   if md2 and not urgent and row.get('digest',1)!=1:continue
   if not req('/api/claim',{'endpoint':row['endpoint'],'revision':expected['generatedAt']}).get('claimed'):continue
   text={'ru':'Сводка обновлена. Откройте Market Radar.','en':'Briefing updated. Open Market Radar.','es':'Resumen actualizado. Abra Market Radar.'}.get(row['lang'],'Briefing updated.')
   if urgent:text={'ru':'Важное событие. Откройте Market Radar.','en':'Major event. Open Market Radar.','es':'Evento importante. Abre Market Radar.'}.get(row['lang'],'Major event. Open Market Radar.')
   webpush(subscription_info={'endpoint':row['endpoint'],'keys':{'p256dh':row['p256dh'],'auth':row['auth']}},data=json.dumps({'body':text},ensure_ascii=False),vapid_private_key=key,vapid_claims={'sub':contact},ttl=10800,timeout=10);sent+=1
  except WebPushException as e:
   if e.response is not None and e.response.status_code in (404,410):
    try:req('/api/prune',{'endpoint':row['endpoint']})
    except Exception:fail+=1
   else:fail+=1
  except Exception:fail+=1
 print(f'Push accepted: {sent}; errors: {fail} (delivery not guaranteed)');return 1 if fail else 0
if __name__=='__main__':sys.exit(main())
