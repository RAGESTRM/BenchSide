"""Turn a protocol PDF, photo or pasted text into Benchside's protocol JSON with Claude."""

from __future__ import annotations

import base64
import io
import json
import re
from dataclasses import dataclass

DEFAULT_MODEL = "claude-sonnet-5-5"
MAX_TOKENS = 8000
MAX_IMAGE_EDGE = 1568  # Claude downsizes larger images anyway; resizing first cuts upload size and cost.
MAX_TEXT_CHARS = 60_000

IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
PDF_TYPE = "application/pdf"

SCAN_PROMPT = """You convert a laboratory protocol into structured data for a bench timer app.
Reply with ONLY this JSON shape:
{"title": string, "notes": string, "materials": [{"name": string, "amount": string}], "steps": [{"text": string, "timers": [{"label": string, "seconds": number}]}]}
Rules:
- Keep every step, in order, one main action per step. Keep exact volumes, concentrations, temperatures, speeds (rpm or × g) and times exactly as written. Never invent or "correct" values.
- notes: one or two sentences on purpose plus any critical safety or timing warnings from the source.
- materials: reagents, consumables and equipment with the amount or concentration if stated, otherwise "".
- timers: only for explicit timed waits (incubate, centrifuge, boil, stain, wash, block, digest). label is 1-3 words. seconds is the duration in seconds. For a range like 3-5 min use the lower bound and keep the range in the step text. Overnight or indefinite waits get no timer.
- If text is illegible write [unclear] in place of it.
- If the input contains no protocol, reply {"error": "short reason"}."""


class ScanError(Exception):
    """A scan failed for a reason that can be shown to the user."""


@dataclass(frozen=True)
class Upload:
    name: str
    mime: str
    data: bytes


def _image_block(up: Upload) -> dict:
    """Downscale and re-encode an image as JPEG, then wrap it as a content block."""
    try:
        from PIL import Image, ImageOps

        img = Image.open(io.BytesIO(up.data))
        img = ImageOps.exif_transpose(img)
        img.thumbnail((MAX_IMAGE_EDGE, MAX_IMAGE_EDGE))
        if img.mode not in ("RGB", "L"):
            img = img.convert("RGB")
        buf = io.BytesIO()
        img.save(buf, "JPEG", quality=88)
        data, mime = buf.getvalue(), "image/jpeg"
    except Exception as exc:  # unreadable image
        raise ScanError(f"Couldn't read the image {up.name}. Try a JPEG or PNG.") from exc
    return {
        "type": "image",
        "source": {"type": "base64", "media_type": mime, "data": base64.b64encode(data).decode()},
    }


def build_content(uploads: list[Upload], pasted_text: str = "") -> list[dict]:
    """Build the user-message content blocks: documents and images first, then the instructions."""
    blocks: list[dict] = []
    for up in uploads:
        if up.mime == PDF_TYPE or up.name.lower().endswith(".pdf"):
            blocks.append(
                {
                    "type": "document",
                    "source": {
                        "type": "base64",
                        "media_type": PDF_TYPE,
                        "data": base64.b64encode(up.data).decode(),
                    },
                }
            )
        elif up.mime in IMAGE_TYPES or up.name.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".gif")):
            blocks.append(_image_block(up))
        else:
            raise ScanError(f"{up.name} isn't a PDF or an image.")

    text = pasted_text.strip()[:MAX_TEXT_CHARS]
    if not blocks and not text:
        raise ScanError("Add a PDF, a photo, or paste some protocol text first.")

    prompt = SCAN_PROMPT
    if text:
        prompt += "\n\nPROTOCOL TEXT:\n" + text
    if blocks:
        prompt += "\n\nThe protocol is in the attached document(s) and image(s), in page order."
    blocks.append({"type": "text", "text": prompt})
    return blocks


def parse_json_reply(text: str) -> object:
    """Read one JSON value from a model reply, tolerating a code fence or a sentence around it."""
    text = (text or "").strip()
    candidates = [text]
    fence = re.search(r"```(?:json)?\s*(.*?)```", text, flags=re.S)
    if fence:
        candidates.append(fence.group(1))
    start, end = text.find("{"), text.rfind("}")
    if start != -1 and end > start:
        candidates.append(text[start : end + 1])
    for cand in candidates:
        try:
            return json.loads(cand)
        except (json.JSONDecodeError, TypeError):
            continue
    raise ScanError("Claude's answer couldn't be read as a protocol. Try again, or paste the text.")


def _s(value: object, limit: int = 4000) -> str:
    if value is None:
        return ""
    return (value if isinstance(value, str) else str(value)).strip()[:limit]


def normalize_protocol(data: object) -> dict:
    """Validate and clean a parsed reply into the shape the web app imports."""
    if not isinstance(data, dict):
        raise ScanError("Claude's answer wasn't a protocol.")
    if data.get("error"):
        raise ScanError(f"Claude couldn't find a protocol: {_s(data['error'], 300)}")

    steps_in = data.get("steps")
    if not isinstance(steps_in, list) or not steps_in:
        raise ScanError("Claude couldn't find protocol steps in that input.")

    steps = []
    for raw in steps_in[:150]:
        if isinstance(raw, str):
            raw = {"text": raw}
        if not isinstance(raw, dict):
            continue
        text = _s(raw.get("text"))
        if not text:
            continue
        timers = []
        for t in (raw.get("timers") or [])[:6]:
            if not isinstance(t, dict):
                continue
            try:
                seconds = round(float(t.get("seconds") or 0))
            except (TypeError, ValueError):
                continue
            seconds = max(0, min(172_800, seconds))  # cap at 48 h
            if seconds:
                timers.append({"label": _s(t.get("label"), 40) or "Timer", "seconds": seconds})
        steps.append({"text": text, "timers": timers})

    if not steps:
        raise ScanError("Claude couldn't find protocol steps in that input.")

    materials = []
    for m in (data.get("materials") or [])[:80]:
        if isinstance(m, dict) and _s(m.get("name")):
            materials.append({"name": _s(m.get("name"), 200), "amount": _s(m.get("amount"), 100)})

    return {
        "title": _s(data.get("title"), 200) or "Scanned protocol",
        "notes": _s(data.get("notes"), 2000),
        "materials": materials,
        "steps": steps,
    }


def scan_protocol(client, content: list[dict], model: str = DEFAULT_MODEL) -> dict:
    """Send the content to Claude and return a normalized protocol dict.

    ``client`` is an ``anthropic.Anthropic`` instance (injected so tests can pass a fake).
    """
    import anthropic

    try:
        msg = client.messages.create(
            model=model,
            max_tokens=MAX_TOKENS,
            messages=[{"role": "user", "content": content}],
        )
    except anthropic.AuthenticationError as exc:
        raise ScanError("The Anthropic API key was rejected. Check it and try again.") from exc
    except anthropic.RateLimitError as exc:
        raise ScanError("The API is rate-limiting this key. Wait a minute and try again.") from exc
    except anthropic.BadRequestError as exc:
        raise ScanError(f"The API refused this request: {getattr(exc, 'message', exc)}") from exc
    except anthropic.APIConnectionError as exc:
        raise ScanError("Couldn't reach the Anthropic API. Check the connection and try again.") from exc
    except anthropic.APIStatusError as exc:
        raise ScanError(f"The Anthropic API returned an error ({exc.status_code}). Try again.") from exc

    text = "".join(getattr(b, "text", "") for b in msg.content if getattr(b, "type", "") == "text")
    if getattr(msg, "stop_reason", None) == "max_tokens":
        raise ScanError("The protocol is too long to read in one pass. Scan fewer pages at a time.")
    return normalize_protocol(parse_json_reply(text))
