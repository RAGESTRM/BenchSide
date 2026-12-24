# The assistant screen against a local service that streams, is busy, or is slow.
import sys, json, time, threading, http.server

sys.path.insert(0, "/home/claude/tap")
from harness import H

seen = []
mode = {"m": "ok"}


class S(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def cors(self):
        for k in ("Origin", "Headers", "Methods"):
            self.send_header(
                "Access-Control-Allow-" + k,
                "*" if k == "Origin" else "authorization,content-type" if k == "Headers" else "POST",
            )

    def do_OPTIONS(self):
        self.send_response(204)
        self.cors()
        self.end_headers()

    def do_POST(self):
        b = json.loads(self.rfile.read(int(self.headers["content-length"])))
        seen.append(b)
        m = mode["m"]
        if m == "busy" and "lite" not in b["model"]:
            self.send_response(503)
            self.cors()
            self.end_headers()
            self.wfile.write(b'{"error":{"message":"high demand"}}')
            return
        self.send_response(200)
        self.cors()
        self.send_header("content-type", "text/event-stream")
        self.end_headers()

        def out(o):
            self.wfile.write(("data: " + json.dumps(o) + "\n\n").encode())
            self.wfile.flush()

        try:
            if m == "tools" and not any(x["role"] == "tool" for x in b["messages"]):
                out(
                    {
                        "choices": [
                            {
                                "delta": {
                                    "tool_calls": [
                                        {
                                            "index": 0,
                                            "id": "a",
                                            "function": {
                                                "name": "calculate",
                                                "arguments": '{"expressions":["0.15*0.5*58.44","2*3"]}',
                                            },
                                        },
                                        {
                                            "index": 1,
                                            "id": "b",
                                            "function": {"name": "more_tools", "arguments": '{"names":["run_test"]}'},
                                        },
                                    ]
                                },
                                "finish_reason": "tool_calls",
                            }
                        ]
                    }
                )
                return
            for w in "Weigh **4.38 g** of NaCl.\n\n- Dissolve in 400 mL\n- Make up to 500 mL".split(" "):
                out({"choices": [{"delta": {"content": w + " "}}]})
                time.sleep(0.09)
            out({"choices": [{"delta": {}, "finish_reason": "stop"}]})
        except OSError:
            pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), S)
threading.Thread(target=srv.serve_forever, daemon=True).start()
h = H("/tmp/x")
pg = h.pg
ok = []
bad = []


def ck(n, c, d=""):
    (ok if c else bad).append((n, str(d)[:200]))


def key(p, m=""):
    pg.evaluate(
        "a=>setPref('ai',a)",
        {"provider": p, "apiKey": "k", "model": m, "baseUrl": "http://127.0.0.1:%d" % srv.server_address[1]},
    )


key("gemini")
h.go("#ask", 700)
pg.fill("#ask", "How much NaCl do I weigh for 500 mL of 150 mM?")
pg.click("#send")
pg.wait_for_timeout(650)
t = pg.inner_text("#chat")
ck(
    "shows while it is written",
    "Weigh" in t and "500 mL" not in t.split("Weigh")[-1] and pg.locator("#stop").is_visible(),
    t,
)
pg.screenshot(path="/tmp/ask1.png")
pg.wait_for_timeout(1500)
t = pg.inner_text("#chat")
ck(
    "whole answer once",
    t.count("Weigh") == 1 and pg.locator(".askcopy").count() == 1 and pg.locator(".askthink").count() == 0,
    t,
)
names = [x["function"]["name"] for x in seen[-1]["tools"]]
ck("only the tools it needs", "molarity" in names and "more_tools" in names and "run_test" not in names, names)
ck("thinks briefly", seen[-1].get("reasoning_effort") == "low")
mode["m"] = "busy"
pg.fill("#ask", "And for 1 L?")
pg.click("#send")
pg.wait_for_timeout(150)
st = pg.inner_text(".askthink") if pg.locator(".askthink").count() else ""
pg.wait_for_timeout(2200)
ck(
    "backup answers",
    pg.inner_text("#chat").count("Weigh") == 2 and "lite" in seen[-1]["model"],
    [seen[-1]["model"], st],
)
mode["m"] = "tools"
n = len(seen)
pg.fill("#ask", "Is 4.38 g right?")
pg.click("#send")
pg.wait_for_timeout(2600)
t = pg.inner_text("#chat")
ck("several sums, one line", "0.15*0.5*58.44 = 4.383; 2*3 = 6" in t.replace("\u00a0", " "), t[-300:])
ck("toolbox stays out of sight", "more tools" not in t.lower())
ck("the new tool is there next round", "run_test" in [x["function"]["name"] for x in seen[-1]["tools"]])
pg.screenshot(path="/tmp/ask2.png")
mode["m"] = "ok"
pg.fill("#ask", "stop me")
pg.click("#send")
pg.wait_for_timeout(400)
pg.click("#stop")
pg.wait_for_timeout(400)
ck("stop in the middle", "Stopped" in pg.inner_text("#chat") and pg.locator("#send").is_visible())
h.go("#settings", 900)
mode["m"] = "busy"
pg.evaluate("document.querySelector('[data-act=test]').click()")
pg.wait_for_timeout(2600)
t = pg.inner_text("#aiStatus")
ck("test says how fast and which model", "Connected in" in t and "is busy" in t, t[-300:])
print(len(ok), "of", len(ok) + len(bad), bad, h.errs[:3])
r = pg.evaluate("""()=>{const all=ASSISTANT_TOOLS.map(({name,description,parameters})=>({name,description,parameters})), sys=assistantSystemPrompt().length; const size=q=>JSON.stringify(pickTools(q).map(({name,description,parameters})=>({name,description,parameters}))).length;
 return {before:sys+JSON.stringify(all).length, after:['How much NaCl do I weigh for 500 mL of 150 mM?','What is the Tm of ACGTACGTACGTACGT?','Is the difference between WT and KO significant?','Convert 13000 rpm to g'].map(q=>[q,sys+size(q)])}}""")
print(json.dumps(r, indent=1))
h.close()
