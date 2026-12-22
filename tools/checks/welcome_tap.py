"""First sign-in, with stand-ins for Google, Drive and Supabase."""
import os, sys, json; os.environ['WELCOME']='1'; sys.path.insert(0,'/home/claude/tap')
from harness import H
S='/home/claude/work/wel_'; ok=[]; bad=[]
def ck(n,c,d=''): (ok if c else bad).append((n,str(d)[:260]))
STUB=r"""(()=>{ const db=()=>JSON.parse(localStorage.__db||'{"users":{},"settings":{}}'), put=d=>localStorage.__db=JSON.stringify(d);
 const who=()=>JSON.parse(localStorage.__who||'{"email":"asha.rao@gmail.com","givenName":"Asha","displayName":"Asha Rao","userId":"g1","imageUrl":null}');
 window.BENCHSIDE_TEST_GOOGLE={ signIn:async()=>{ await new Promise(r=>setTimeout(r,60)); if(localStorage.__cancel) throw new Error('The user canceled the sign-in flow.'); const w=who(); return Object.assign({idToken:'id:'+w.email,accessToken:localStorage.__noscope?null:'tok:'+w.email},w)}, authorize:async()=>'tok:'+who().email };
 window.supabase={ createClient:()=>{ let user=JSON.parse(localStorage.__sess||'null'), cbs=[]; const set=u=>{user=u; localStorage.__sess=JSON.stringify(u); cbs.forEach(f=>f('x',u?{user:u}:null))};
  return { auth:{ getSession:async()=>({data:{session:user?{user}:null}}), onAuthStateChange:f=>{cbs.push(f)}, signOut:async()=>set(null), signInWithIdToken:async({token})=>{ if(localStorage.__nosupa) return {error:new Error('Provider not enabled')}; const e=token.slice(3), d=db(); d.users[e]=d.users[e]||{id:'u'+(Object.keys(d.users).length+1),email:e,user_metadata:{full_name:who().displayName},created_at:new Date().toISOString()}; put(d); set(d.users[e]); return {} } },
   from:()=>({ select:()=>({maybeSingle:async()=>({data:user&&db().settings[user.id]||null})}), upsert:async r=>{const d=db(); d.settings[r.user_id]={settings:r.settings,updated_at:r.updated_at}; put(d); return {}} }) } } };
})();"""
drive={}  # token -> {id: file}
def api(route):
    r=route.request; tok=r.headers.get('authorization','')[7:]; D=drive.setdefault(tok,{}); u=r.url
    J=lambda o: route.fulfill(status=200,content_type='application/json',body=json.dumps(o),headers={'access-control-allow-origin':'*'})
    if r.method=='OPTIONS': return route.fulfill(status=204,headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'})
    if '/upload/' in u:
        parts=r.post_data.split('\r\n\r\n'); meta=json.loads(parts[1].split('\r\n--')[0]); body=parts[2].split('\r\n--')[0]; fid=u.split('/files/')[1].split('?')[0] if '/files/' in u else 'f%d'%(len(D)+1)
        f=D.setdefault(fid,{'id':fid}); f.update(name=meta.get('name',f.get('name')),appProperties=meta.get('appProperties',{}),body=body,modifiedTime='2026-12-22T15:%02d:%02d.000Z'%(len(D)//60,len(D)%60)); return J({k:v for k,v in f.items() if k!='body'})
    if 'alt=media' in u: return route.fulfill(status=200,body=D[u.split('/files/')[1].split('?')[0]]['body'],headers={'access-control-allow-origin':'*'})
    from urllib.parse import unquote; q=unquote(u); fs=[f for f in D.values() if ("name = '" not in q or f['name'] in q) and ("value='item'" not in q or f['appProperties'].get('bs')=='item') and ("value='backup'" not in q or f['appProperties'].get('bs')=='backup')]
    J({'files':[{k:v for k,v in f.items() if k!='body'} for f in fs]})
h=H('/tmp/x'); pg=h.pg; pg.set_default_timeout(5000); h.ctx.route('**://www.googleapis.com/**',api); h.ctx.add_init_script(STUB)
def fresh(clear=True):
    if clear: pg.evaluate("async()=>{localStorage.clear(); await new Promise(r=>{const q=indexedDB.deleteDatabase('benchside-vault'); q.onsuccess=q.onerror=q.onblocked=r})}")
    pg.goto('about:blank'); pg.goto(h.base+'#home'); pg.wait_for_timeout(900)
T=lambda: pg.inner_text('#welcome') if pg.locator('#welcome').count() else ''
P=lambda k: pg.evaluate("k=>pref(k,null)",k)
fresh(); ck('welcome shows on first open','Continue with Google' in T(),T()); pg.screenshot(path=S+'1.png')
pg.keyboard.press('Tab'); ck('the app behind is out of reach',pg.evaluate("document.querySelector('#main').inert&&document.querySelector('nav.tabs').inert"))
pg.click('text=Privacy'); pg.wait_for_timeout(200); ck('privacy opens on top',pg.evaluate("(()=>{const s=document.querySelector('#sheetBg .sheet').getBoundingClientRect();return !!document.elementFromPoint(s.left+40,s.top+60).closest('#sheetBg')})()")); pg.keyboard.press('Escape')
pg.evaluate("localStorage.__cancel='1'"); pg.click('text=Continue with Google'); pg.wait_for_timeout(400); ck('cancelling says so and stays','cancelled' in T() and pg.locator('[data-w=google]').is_enabled(),T()); pg.evaluate("delete localStorage.__cancel")
pg.click('text=Continue with Google'); pg.wait_for_selector('#w-name'); pg.wait_for_timeout(500); ck('name comes from the account',pg.input_value('#w-name')=='Asha',pg.input_value('#w-name')); ck('sync is on','sync is on' in T(),T()); pg.screenshot(path=S+'2.png')
pg.click('text=Start'); pg.wait_for_timeout(700); ck('welcome leaves',pg.locator('#welcome').count()==0 and not pg.evaluate("document.querySelector('#main').inert")); ck('greeting uses the name','Asha' in pg.evaluate("greetCtx&&userName()"))
ck('one account in Supabase',pg.evaluate("Object.keys(JSON.parse(localStorage.__db).users).length")==1)
pg.evaluate("Store.put({id:'n1',kind:'note',title:'Asha note',name:'Asha note',body:'x',createdAt:1},true)"); pg.wait_for_timeout(3800); ck('work reaches her Drive',any('Asha note' in f['body'] for f in drive.get('tok:asha.rao@gmail.com',{}).values()),list(drive))
fresh(False); ck('no welcome next time',pg.locator('#welcome').count()==0); ck('still signed in',pg.evaluate("!!Account.user"))
pg.evaluate("go('settings')"); pg.wait_for_timeout(500); ck('settings card shows her','Asha' in pg.inner_text('#acctCard') and 'asha.rao@gmail.com' in pg.inner_text('#acctCard'),pg.inner_text('#acctCard'))
pg.evaluate("openAccountSettings()"); pg.wait_for_timeout(200); ck('name box holds her name',pg.input_value('#as-name')=='Asha'); ck('no maker name',pg.get_attribute('#as-name','placeholder')=='Your name'); pg.screenshot(path=S+'3.png')
pg.click('#as-out'); pg.wait_for_timeout(700); ck('signing out shows the login page','Signed out' in T(),T()); ck('and stops sync',not pg.evaluate("Drive.connected()")); ck('work stays on the device',pg.evaluate("!!Store.get('n1')"))
# second person, same tablet
pg.evaluate("""localStorage.__who=JSON.stringify({email:'dev.menon@gmail.com',givenName:'Dev',displayName:'Dev Menon',userId:'g2',imageUrl:null})""")
pg.click('text=Continue with Google'); pg.wait_for_selector('[data-own]'); ck('asks whose work it is','asha.rao@gmail.com' in pg.inner_text('#sheetBg'),''); pg.screenshot(path=S+'4.png')
ck('question is on top',pg.evaluate("(()=>{const b=document.querySelector('[data-own=clean]').getBoundingClientRect();return !!document.elementFromPoint(b.left+30,b.top+20).closest('[data-own=clean]')})()"))
pg.click('[data-own=stop]'); pg.wait_for_timeout(300); ck('cancel changes nothing',pg.evaluate("!!Store.get('n1')&&!Drive.connected()") and 'Nothing was changed' in T(),T())
pg.click('text=Continue with Google'); pg.click('[data-own=clean]'); pg.wait_for_selector('#w-name'); pg.wait_for_timeout(600); ck('second person gets own name',pg.input_value('#w-name')=='Dev',pg.input_value('#w-name')); pg.click('text=Start'); pg.wait_for_timeout(3600)
ck('first person work is gone from the device',not pg.evaluate("!!Store.get('n1')")); ck('and never reached the second Drive',not any('Asha' in f['body'] for f in drive.get('tok:dev.menon@gmail.com',{}).values()),drive.get('tok:dev.menon@gmail.com'))
fresh(False); ck('second copy does not bring it back',not pg.evaluate("!!Store.get('n1')")); ck('two accounts counted',pg.evaluate("Object.keys(JSON.parse(localStorage.__db).users).length")==2)
# first person returns
pg.evaluate("async()=>{await Account.signOut(); delete localStorage.__who; BSWelcome.show()}"); pg.wait_for_timeout(300); pg.click('text=Continue with Google'); pg.wait_for_timeout(500)
if pg.locator('[data-own=clean]').count(): pg.click('[data-own=clean]')
pg.wait_for_selector('#w-name'); pg.click('text=Start'); pg.wait_for_timeout(1500); ck('first person gets everything back',pg.evaluate("!!Store.get('n1')")); ck('and her name',pg.evaluate("userName()")=='Asha',pg.evaluate("userName()"))
# no Drive permission, Supabase down, skip
fresh(); pg.evaluate("localStorage.__noscope='1'"); pg.click('text=Continue with Google'); pg.wait_for_selector('#w-name'); ck('no Drive permission: still signed in, says sync is off','Sync is off' in T() and pg.evaluate("!!Account.user&&!Drive.connected()"),T())
fresh(); pg.evaluate("localStorage.__nosupa='1'"); pg.click('text=Continue with Google'); pg.wait_for_selector('#w-name'); ck('account server down: sync still works, name still known',pg.evaluate("Drive.connected()") and pg.input_value('#w-name')=='Asha')
fresh(); pg.click('text=Use without an account'); pg.wait_for_timeout(500); ck('skipping works',pg.locator('#welcome').count()==0); fresh(False); ck('and does not ask again',pg.locator('#welcome').count()==0)
# an existing user who updates
fresh(); pg.evaluate("()=>{localStorage.clear(); setPref('drive',{email:'old@gmail.com',at:1}); setPref('driveTok',{t:'tok:old',exp:Date.now()+9e5})}"); fresh(False); ck('people already syncing are not interrupted',pg.locator('#welcome').count()==0)
for n,(w,hh,d) in {'s':(320,640,0),'t':(1180,820,0),'l':(844,390,0),'d':(390,844,1)}.items():
    pg.set_viewport_size({'width':w,'height':hh}); fresh(); 
    if d: pg.evaluate("document.documentElement.setAttribute('data-theme','dark')")
    pg.wait_for_timeout(500); pg.screenshot(path=S+n+'.png'); ck('fits '+n,pg.evaluate("(()=>{const e=document.querySelector('#welcome');return e.scrollWidth<=e.clientWidth})()"))
print(len(ok),'of',len(ok)+len(bad)); [print('FAIL',b) for b in bad]; print([e for e in h.errs if 'nager' not in e][:4]); h.close()
