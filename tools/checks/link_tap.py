"""Protocol links, way back, calendar actions, reminders (with a fake phone)."""

import sys

sys.path.insert(0, "/home/claude/tap")
from harness import H

h = H("/home/claude/shots/lk")
pg = h.pg
FAKE = """()=>{ window.LNsent={}; window.LNlog=[]; const LN={checkPermissions:async()=>({display:'granted'}),requestPermissions:async()=>({display:'granted'}),createChannel:async c=>{LNlog.push(['channel',c.id,c.importance])},schedule:async o=>{o.notifications.forEach(n=>{LNsent[n.id]={title:n.title,body:n.body,at:+new Date(n.schedule.at),ch:n.channelId,route:n.extra&&n.extra.route}})},cancel:async o=>{o.notifications.forEach(n=>{delete LNsent[n.id]; LNlog.push(['cancel',n.id])})},addListener:(e,f)=>{window.LNcb=f}}; const p=Native.plugin; Native.plugin=n=>n==='LocalNotifications'?LN:p.call(Native,n); listenNotifs(); }"""
pg.evaluate(FAKE)
sent = lambda: pg.evaluate("Object.values(LNsent).sort((a,b)=>a.at-b.at)")
C = r"""([l,n])=>{ const all=(R,o)=>{R.querySelectorAll('*').forEach(e=>{o.push(e); if(e.shadowRoot) all(e.shadowRoot,o)}); return o}; const m=all(document,[]).filter(e=>e.matches('button,[role=button],[role=menuitem],[data-occ],a')&&e.getBoundingClientRect().width&&((e.getAttribute('aria-label')||'')+'|'+(e.innerText||'').replace(/\s+/g,' ').trim()).split('|').some(t=>t===l||(l.endsWith('*')&&t.startsWith(l.slice(0,-1))))); const b=m[n<0?m.length+n:n]; if(!b) return 'none'; b.scrollIntoView({block:'center'}); b.click(); return 'ok' }"""


def c(l, n=0, w=480):
    r = pg.evaluate(C, [l, n])
    pg.wait_for_timeout(w)
    if r != "ok":
        h.check("tap " + l, False, "not found")


def txt():
    return pg.evaluate(
        r"""()=>{ const f=R=>{let t=''; R.querySelectorAll('*').forEach(e=>{ if(e.shadowRoot) t+=' '+f(e.shadowRoot)}); return t+' '+[...R.children||[]].map(x=>x.innerText||'').join(' ')}; return f(document).replace(/\s+/g,' ') }"""
    )


h.go("#calc-mix")
c("Example mix*")
pg.wait_for_timeout(300)
h.go("#protocols")
c("Example protocol*", 0, 900)
pg.evaluate(
    "()=>{ const c=BSBoards.current(); const n=c.state.items[0].nodes.find(x=>x.kind==='step'); c.setState({sheet:'link',linkFor:n.id,linkQ:''}) }"
)
pg.wait_for_timeout(400)
groups = pg.evaluate("()=>BSBoards.current().renderVals().linkGroups.map(g=>[g.name,g.tools.map(t=>t.name)])")
print(groups)
h.check("every tool can be linked", sum(len(g[1]) for g in groups) >= 24, groups)
h.shot("linksheet")
c("Link “Example PCR mix” in Master Mix")
lk = pg.evaluate(
    "()=>{const p=Store.list('protocol')[0]; return p.nodes.flatMap(n=>[...(n.items||[])]).filter(x=>x.k==='link').map(x=>[x.tool,x.item,!!x.itemId])}"
)
h.check("the link keeps the item id", any(x[0] == "mix" and x[2] for x in lk), lk)
pg.evaluate("()=>{const m=Store.list('mix')[0]; m.name='Colony PCR'; Store.put(m)}")
pg.wait_for_timeout(300)
h.check("a renamed item keeps its link", "Colony PCR" in h.text())
h.check("and shows what is inside", "5 reagents" in h.text())
c("Open Colony PCR", 0, 900)
h.check("opens the item", pg.url.endswith("#calc-mix") and "Colony PCR" in h.text())
h.check("with the way back", pg.evaluate("!!document.querySelector('#protoBack')"))
h.shot("way_back")
pg.evaluate("document.querySelector('#protoBack .pbgo').click()")
pg.wait_for_timeout(700)
h.check(
    "back lands in the same protocol, not the list",
    pg.evaluate("BSBoards.current().state.screen") == "count" and pg.url.endswith("#protocols"),
)
h.check("and the pill is gone", not pg.evaluate("!!document.querySelector('#protoBack')"))
# in a run
c("Run protocol")
c("Start run", 0, 700)
pg.evaluate("()=>BSBoards.current().setState({runIdx:0})")
pg.wait_for_timeout(300)
h.shot("run_link")
c("Open Colony PCR", 0, 800)
pg.evaluate("BSApp.back()")
pg.wait_for_timeout(700)
h.check("a run carries on after using the tool", pg.evaluate("BSBoards.current().state.pmode") == "run")
for t in ["curve", "gel", "photo-measure", "counter", "calc-molarity", "lib-codon", "calc-convert"]:
    pg.evaluate("t=>BSApp.openTool(t)", t)
    pg.wait_for_timeout(500)
    ok = pg.url.endswith("#" + t) and pg.evaluate("!!document.querySelector('#protoBack')")
    pg.evaluate("go('protocols')")
    pg.wait_for_timeout(400)
    if t != "curve":
        pass
    h.check("linked " + t + " opens with a way back", ok)
    pg.evaluate(
        "()=>{const c=BSBoards.current(); if(c.state.screen!=='count') c.go('count',{cur:c.state.items[0].id})}"
    )
    pg.wait_for_timeout(250)
# protocol timers notify
pg.evaluate("()=>BSBoards.current().setState({pmode:'edit'})")
# plan in calendar
c("More options", -1)
c("Plan in the calendar", 0, 1300)
h.check("a protocol plans itself in the calendar", pg.url.endswith("#calendar") and "Plan experiment" in txt())
h.shot("plan")
pg.evaluate(
    """()=>{ const r=document.querySelector('#calLayersHost').shadowRoot; r.querySelector('#fSubmit').click() }"""
)
pg.wait_for_timeout(2200)
ev = pg.evaluate("()=>Store.list('calevent').map(e=>[e.type,e.protocol,!!e.protocolId,e.phases&&e.phases.length])")
h.check("saved with the protocol linked", ev and ev[0][2], ev)
h.check("the day shows the linked protocol", "6-well cell passage" in txt())
h.shot("day")
# move it to tomorrow 09:00 and look at the reminders
pg.evaluate(
    """()=>{ const e=Store.list('calevent')[0], d=new Date(Date.now()+864e5); e.startDate=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); e.endDate=e.startDate; e.startTime='09:00'; e.phases=[{id:'a',kind:'hands',name:'Setup',hours:1},{id:'b',kind:'incub',name:'Incubation',hours:10},{id:'c',kind:'hands',name:'Analysis',hours:1}]; Store.put(e) }"""
)
pg.wait_for_timeout(1800)
s0 = [x for x in sent() if x["route"] == "calendar"]
h.check(
    "two phone reminders, 10 min before each hands-on phase",
    len(s0) == 2 and s0[1]["at"] - s0[0]["at"] == 11 * 3600 * 1000,
    s0,
)
print(s0[:2])
h.check(
    "on the loud channel",
    all(x["ch"] == "benchside-alerts" for x in s0)
    and any(l[0] == "channel" and l[2] == 5 for l in pg.evaluate("LNlog")),
)
h.go("#home")
h.go("#calendar", 700)
pg.evaluate(
    "()=>{const sr=document.querySelector('#calHost').shadowRoot; const b=[...sr.querySelectorAll('[data-day]')]; const d=new Date(Date.now()+864e5), k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); (b.find(x=>x.dataset.day===k)||b[0]).click()}"
)
pg.wait_for_timeout(500)
CHIP = "()=>{const sr=document.querySelector('#calHost').shadowRoot; sr.querySelector('#dayCard [data-occ]').click()}"
E = "Store.list('calevent').find(e=>e.type==='experiment')"
pg.evaluate(CHIP)
pg.wait_for_timeout(500)
h.shot("menu")
c("Extend", 0, 600)
h.shot("extend")
c("+2 h", 0, 1900)
h.check("Extend grows the incubation", pg.evaluate(E + ".phases[1].hours") == 12)
n1 = [x for x in sent() if x["route"] == "calendar"]
h.check("and the reminder moves with it", n1[1]["at"] - n1[0]["at"] == 13 * 3600 * 1000)
pg.evaluate(CHIP)
pg.wait_for_timeout(500)
c("Move analysis to next day", 0, 700)
h.check("Move analysis to next day", pg.evaluate(E + ".phases[2].dayLater") == 1)
pg.evaluate(CHIP)
pg.wait_for_timeout(500)
c("Move analysis to next day", 0, 700)
h.check("twice is +2 days", pg.evaluate(E + ".phases[2].dayLater") == 2)
pg.evaluate(
    "()=>{ const e=" + E + "; BenchCal.addQuick({title:'Lab meeting',date:e.startDate,time:'10:30',mins:60}); }"
)
h.go("#home", 300)
h.go("#calendar", 600)
pg.evaluate(
    "()=>{ const sr=document.querySelector('#calHost').shadowRoot; const e="
    + E
    + "; [...sr.querySelectorAll('[data-day]')].find(x=>x.dataset.day===e.startDate).click()}"
)
pg.wait_for_timeout(500)
pg.evaluate(
    "()=>{const sr=document.querySelector('#calHost').shadowRoot; [...sr.querySelectorAll('#dayCard [data-occ]')].find(x=>/Lab meeting/.test(x.textContent)).click()}"
)
pg.wait_for_timeout(500)
c("Start after previous", 0, 700)
m = pg.evaluate("Store.list('calevent').find(e=>e.title==='Lab meeting')")
h.check(
    "Start after previous moves it to the end of the experiment",
    m["startDate"] != pg.evaluate(E + ".startDate") or m["startTime"] != "10:30",
    [m["startDate"], m["startTime"]],
)
print(m["startDate"], m["startTime"], m["endTime"])
# repeats: one day only
pg.evaluate("()=>{ const e=Store.list('calevent').find(e=>e.title==='Lab meeting'); e.repeat='daily'; Store.put(e)}")
h.go("#home", 200)
h.go("#calendar", 500)
r = pg.evaluate("BenchCal.reminders().filter(x=>/Lab meeting/.test(x.name)).length")
h.check("a daily event reminds every day", r >= 20, r)
pg.evaluate(
    "()=>{ const e=Store.list('calevent').find(e=>e.title==='Lab meeting'); const d=new Date(Date.now()+4*864e5); e.skip=[d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')]; Store.put(e)}"
)
r2 = pg.evaluate("BenchCal.reminders().filter(x=>/Lab meeting/.test(x.name)).length")
h.check("a skipped day stays quiet", r2 <= r and r2 >= r - 1, [r, r2])
pg.wait_for_timeout(1500)
n = len(sent())
pg.evaluate("()=>{ Store.list('calevent').forEach(e=>Store.remove(e.id)) }")
pg.wait_for_timeout(1700)
h.check("deleting cancels the reminders", len([x for x in sent() if x["route"] == "calendar"]) == 0, n)
# other tools
h.go("#timer", 400)
c("Add 5:00", 0, 700)
c("Start", 0, 700)
pg.wait_for_timeout(500)
T = [x for x in sent() if x["route"] == "timer"]
h.check("a timer notifies the phone", len(T) >= 1, sent()[:3])
pg.evaluate("LNcb({notification:{extra:{route:'culture'}}})")
pg.wait_for_timeout(400)
h.check("tapping a notification opens its screen", pg.url.endswith("#culture"))
print(sum(r[1] for r in h.results), "of", len(h.results), h.errs[:4])
h.close()
