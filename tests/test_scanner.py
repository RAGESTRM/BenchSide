import base64
import io
import json
from types import SimpleNamespace

import pytest
from PIL import Image

from benchside.scanner import (
    MAX_IMAGE_EDGE,
    ScanError,
    Upload,
    build_content,
    normalize_protocol,
    parse_json_reply,
    scan_protocol,
)

SAMPLE = {
    "title": "Trypsinisation",
    "notes": "Passage adherent cells.",
    "materials": [{"name": "Trypsin-EDTA 0.25%", "amount": "2 mL"}, {"name": "", "amount": "x"}],
    "steps": [
        {"text": "Incubate at 37 °C for 3-5 min.", "timers": [{"label": "Trypsin", "seconds": 180}]},
        {
            "text": "Spin at 300 × g for 5 min.",
            "timers": [{"label": "Spin", "seconds": "300"}, {"label": "bad", "seconds": "x"}],
        },
        "Resuspend in 10 mL medium.",
    ],
}


# ---- parse_json_reply -------------------------------------------------------------
@pytest.mark.parametrize(
    "reply",
    [
        json.dumps(SAMPLE),
        "```json\n" + json.dumps(SAMPLE) + "\n```",
        "Here is the protocol:\n" + json.dumps(SAMPLE) + "\nLet me know.",
    ],
)
def test_parse_json_reply_tolerates_wrapping(reply):
    assert parse_json_reply(reply)["title"] == "Trypsinisation"


def test_parse_json_reply_rejects_prose():
    with pytest.raises(ScanError):
        parse_json_reply("I could not read that.")


# ---- normalize_protocol -----------------------------------------------------------
def test_normalize_cleans_and_coerces():
    p = normalize_protocol(SAMPLE)
    assert p["title"] == "Trypsinisation"
    assert [m["name"] for m in p["materials"]] == ["Trypsin-EDTA 0.25%"]
    assert len(p["steps"]) == 3
    assert p["steps"][1]["timers"] == [{"label": "Spin", "seconds": 300}]
    assert p["steps"][2] == {"text": "Resuspend in 10 mL medium.", "timers": []}


def test_normalize_caps_timer_length():
    p = normalize_protocol({"steps": [{"text": "Wait", "timers": [{"label": "Long", "seconds": 10**9}]}]})
    assert p["steps"][0]["timers"][0]["seconds"] == 172_800
    assert p["title"] == "Scanned protocol"


@pytest.mark.parametrize("bad", [{"error": "No protocol here"}, {"steps": []}, {"steps": [{"text": ""}]}, ["x"]])
def test_normalize_rejects_non_protocols(bad):
    with pytest.raises(ScanError):
        normalize_protocol(bad)


# ---- build_content ----------------------------------------------------------------
def _png(w, h):
    buf = io.BytesIO()
    Image.new("RGB", (w, h), "white").save(buf, "PNG")
    return buf.getvalue()


def test_build_content_orders_files_before_prompt_and_resizes_images():
    blocks = build_content(
        [Upload("p.pdf", "application/pdf", b"%PDF-1.4"), Upload("page.png", "image/png", _png(4000, 3000))],
        "1. Thaw cells",
    )
    assert [b["type"] for b in blocks] == ["document", "image", "text"]
    assert blocks[0]["source"]["media_type"] == "application/pdf"
    img = Image.open(io.BytesIO(base64.b64decode(blocks[1]["source"]["data"])))
    assert max(img.size) == MAX_IMAGE_EDGE
    assert "1. Thaw cells" in blocks[2]["text"]


def test_build_content_requires_input():
    with pytest.raises(ScanError):
        build_content([], "   ")


def test_build_content_rejects_other_files():
    with pytest.raises(ScanError):
        build_content([Upload("notes.docx", "application/msword", b"x")])


# ---- scan_protocol with a fake client ------------------------------------------------
class FakeClient:
    def __init__(self, text, stop_reason="end_turn"):
        self.calls = []
        self._msg = SimpleNamespace(content=[SimpleNamespace(type="text", text=text)], stop_reason=stop_reason)
        self.messages = SimpleNamespace(create=self._create)

    def _create(self, **kwargs):
        self.calls.append(kwargs)
        return self._msg


def test_scan_protocol_end_to_end():
    client = FakeClient(json.dumps(SAMPLE))
    p = scan_protocol(client, build_content([], "1. a"), model="test-model")
    assert p["steps"][0]["timers"][0]["seconds"] == 180
    assert client.calls[0]["model"] == "test-model"


def test_scan_protocol_flags_truncation():
    with pytest.raises(ScanError, match="too long"):
        scan_protocol(FakeClient('{"steps": [', stop_reason="max_tokens"), build_content([], "1. a"))


def test_normalize_keeps_rich_step_fields():
    out = normalize_protocol(
        {
            "title": "Seed plate",
            "steps": [
                {
                    "title": "Prep",
                    "group": "Day 1",
                    "text": "Warm media",
                    "todos": ["Label plate", "", {"text": "Thaw cells"}],
                },
                {
                    "title": "Mix",
                    "group": "Day 1",
                    "text": "",
                    "table": {"columns": ["Reagent", "µL"], "rows": [["Media", 90], ["Cells"]]},
                },
                {"group": "Day 2", "text": "Read plate", "table": {"columns": []}},
            ],
        }
    )
    a, b, c = out["steps"]
    assert a["title"] == "Prep" and a["group"] == "Day 1" and a["todos"] == ["Label plate", "Thaw cells"]
    assert b["text"] == "" and b["table"] == {"columns": ["Reagent", "µL"], "rows": [["Media", "90"], ["Cells", ""]]}
    assert "title" not in c and "table" not in c and c["group"] == "Day 2"
