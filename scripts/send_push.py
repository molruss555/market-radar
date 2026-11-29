"""Optional pilot sender; run only after confirmed site deployment. Never log endpoints/keys."""
import datetime as dt,json,os,sys,time,urllib.request,urllib.parse
from zoneinfo import ZoneInfo
from pathlib import Path

def main():
 base=os.getenv('MR_SITE_URL','').rstrip('/'); token=os.getenv('PUSH_ADMIN_TOKEN',''); key=os.getenv('VAPID_PRIVATE_KEY','');contact=os.getenv('VAPID_CONTACT','')
 if not all((base,token,key,contact)):print('Push not configured; skip');return 0
 if urllib.parse.urlsplit(base).scheme!='https':return 1
 from pywebpush import webpush,WebPushException
 expected=json.loads((Path(__file__).resolve().parents[1]/'public/data/news.json').read_text())
 if not expected.get('changed'):print('No changes; skip');return 0
 def req(route,body=None):
  r=urllib.request.Request(base+route,data=json.dumps(body).encode() if body is not None else None,headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'},method='POST' if body is not None else 'GET')
  with urllib.request.urlopen(r,timeout=15) as f:return json.load(f)
 # Ensure deployed JSON is the new revision, not old cache. A failed deploy sends no notifications.
 for _ in range(20):
  try:
   with urllib.request.urlopen(base+'/data/news.json?revision='+urllib.parse.quote(expected['generatedAt']),timeout=15) as f:actual=json.load(f)
   if actual.get('generatedAt')==expected['generatedAt']:break
  except Exception:pass
  time.sleep(15)
 else:print('Deployment not confirmed; no push');return 1
 records=req('/api/list',{})['items'];sent=0;fail=0
 for row in records[:100]:
  try:
   u=urllib.parse.urlsplit(row['endpoint']);h=u.hostname or ''
   if u.scheme!='https' or u.username or u.password or u.port or not(h in ('fcm.googleapis.com','web.push.apple.com','updates.push.services.mozilla.com') or h.endswith('.push.apple.com') or h.endswith('.notify.windows.com')):continue
   if row['quiet'] and (dt.datetime.now(ZoneInfo(row['zone'])).hour>=22 or dt.datetime.now(ZoneInfo(row['zone'])).hour<6):continue
   if row.get('last_revision','')>=expected['generatedAt']:continue
   if not req('/api/claim',{'endpoint':row['endpoint'],'revision':expected['generatedAt']}).get('claimed'):continue
   text={'ru':'Сводка обновлена. Откройте Market Radar.','en':'Briefing updated. Open Market Radar.','es':'Resumen actualizado. Abra Market Radar.'}.get(row['lang'],'Briefing updated.')
   webpush(subscription_info={'endpoint':row['endpoint'],'keys':{'p256dh':row['p256dh'],'auth':row['auth']}},data=json.dumps({'body':text},ensure_ascii=False),vapid_private_key=key,vapid_claims={'sub':contact},ttl=10800,timeout=10);sent+=1
  except WebPushException as e:
   if e.response is not None and e.response.status_code in (404,410):
    try:req('/api/prune',{'endpoint':row['endpoint']})
    except Exception:fail+=1
   else:fail+=1
  except Exception:fail+=1
 print(f'Push accepted: {sent}; errors: {fail} (delivery not guaranteed)');return 1 if fail else 0
if __name__=='__main__':sys.exit(main())
