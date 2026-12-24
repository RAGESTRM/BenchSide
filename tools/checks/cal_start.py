"""Reminders and Home's events must work after a restart, before the calendar has been opened."""

import sys

sys.path.insert(0, "/home/claude/tap")
from harness import H

h = H("/tmp/x")
pg = h.pg
pg.evaluate(
    """()=>{ const d=new Date(Date.now()+30*6e4), p=n=>String(n).padStart(2,'0'), ds=x=>x.getFullYear()+'-'+p(x.getMonth()+1)+'-'+p(x.getDate()); BenchCal.addQuick({title:'Feed cells',date:ds(d),time:p(d.getHours())+':'+p(d.getMinutes()),mins:30}); Store.saveLocal&&Store.saveLocal(); }"""
)
pg.wait_for_timeout(600)
pg.reload()
pg.wait_for_timeout(3500)
h.check("Home shows the event after a restart", "Feed cells" in pg.inner_text("#main"), pg.inner_text("#main")[:300])
h.check(
    "a reminder is planned", len(pg.evaluate("(state.calDue||[]).map(x=>x.title)")) == 1, pg.evaluate("state.calDue")
)
h.go("tools")
h.go("calendar", 900)
h.check(
    "the calendar opens as before",
    pg.evaluate("document.querySelector('#calHost').shadowRoot.textContent.includes('Feed cells')"),
)
h.check("no errors", not h.errs and not pg.evaluate("BSSafe.log().length"), h.errs)
h.close()
