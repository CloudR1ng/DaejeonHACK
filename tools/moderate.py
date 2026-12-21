"""Validate a public proposal, rank opted-in images, or apply one owner-selected revision."""
import hashlib
import io
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.request import urlopen
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
PLACES = json.loads((DOCS / "places.json").read_text("utf8"))
REPO = "CloudR1ng/DaejeonHACK"
LIMIT = 8 * 1024**2
Image.MAX_IMAGE_PIXELS = 16_000_000


def api(path):
    return json.loads(subprocess.check_output(["gh", "api", f"repos/{REPO}/issues{path}"]))


def download(url):
    with urlopen(url, timeout=12) as result:
        data = result.read(LIMIT + 1)
    if len(data) > LIMIT:
        raise ValueError("8 MB exceeded")
    return data


def decode(data):
    with Image.open(io.BytesIO(data), formats=("JPEG", "PNG", "WEBP")) as img:
        if img.width * img.height > Image.MAX_IMAGE_PIXELS or min(img.size) < 160 or img.is_animated:
            raise ValueError("Use a still image between 160px and 16MP")
        rgb = ImageOps.exif_transpose(img).convert("RGB")
        rgb.thumbnail((1280, 1280))
        rgb.info.clear()
        return rgb


def parse(issue, fetch=download):
    if "pull_request" in issue or issue["state"] != "open":
        raise ValueError("Only open issues")
    body = (issue["body"] or "").strip().replace("\r", "")
    if not body.startswith("빵다음 장소 제안 v1\n공개 제출에 동의합니다.") or body.count("```") != 2:
        raise ValueError("Invalid proposal")
    obj = json.loads(body.split("```json\n", 1)[1].split("```")[0])
    idx = obj["id"]
    if type(idx) is not int or not 2 <= idx < len(PLACES) or obj["place"] != PLACES[idx][0]:
        raise ValueError("Wrong place")
    changes = obj["changes"]
    if obj["consent"] is not True or type(obj["photo"]) is not bool or type(changes) is not dict:
        raise ValueError("Missing consent or invalid fields")
    if set(changes) - {"desc", "address", "dwell"}:
        raise ValueError("Unexpected field")
    for key, value in changes.items():
        if key == "dwell":
            if type(value) is not int or not 5 <= value <= 240:
                raise ValueError("Invalid duration")
        elif not isinstance(value, str) or not value.strip() or len(value) > (95 if key == "address" else 110) or not value.isprintable() or any(c in value for c in '<>&"\\`'):
            raise ValueError("Invalid text")
    data, image = b"", None
    if obj["photo"]:
        if "직접 찍은 사진의 AI 선별과 빵다음 대표 이미지 사용을 허용합니다." not in body.splitlines()[1]:
            raise ValueError("Missing photo permission")
        urls = re.findall(r'https://github\.com/user-attachments/assets/[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}(?![\w/-])', body)
        if len(urls) != 1:
            raise ValueError("Attach one image")
        data = fetch(urls[0])
        image = decode(data)
    elif not changes:
        raise ValueError("Empty")
    key = hashlib.sha256(body.encode() + b"\0" + data).hexdigest()[:20]
    return obj, image, f'{issue["number"]}-{key}'


def publish(obj, image, ticket, docs=DOCS):
    file = docs / "approved.js"
    prefix = "const approved = "
    table = json.loads(file.read_text("utf8").removeprefix(prefix).strip().removesuffix(";"))
    row = table.setdefault(str(obj["id"]), {})
    row.update(obj["changes"])
    row.update(issue=int(ticket.split("-")[0]), date=datetime.now(timezone(timedelta(hours=9))).date().isoformat())
    if image is not None:
        row["photo"] = ticket
        (docs / "photos").mkdir(exist_ok=True)
        image.save(docs / "photos" / f'{obj["id"]}.jpg', format="JPEG", quality=86, optimize=True)
    file.write_text(prefix + json.dumps(table, ensure_ascii=False, indent=2) + ";\n", encoding="utf8")


def report():
    from rank_photos import score
    entries = []
    notes = ["## 빵다음 · 접수된 장소 제안", "사진은 장소별 CLIP 유사도 순이에요. 첫 후보와 실제 장소, 개인정보, 저작권을 비교한 뒤 승인 코드를 사용하세요.", ""]
    for page in range(1, 11):
        issues = api(f"?state=open&per_page=100&page={page}")
        for item in issues:
            if "pull_request" in item or not (item.get("body") or "").startswith("빵다음 장소 제안"):
                continue
            number = item["number"]
            try:
                obj, photo, code = parse(item)
            except Exception as exc:
                notes.append(f"- #{number} · 첨부 또는 입력 형식 오류 ({type(exc).__name__})")
                continue
            idx = obj["id"]
            similarity = score(photo, PLACES[idx]) if photo is not None else None
            entries.append((idx, similarity, number, code))
        if len(issues) < 100:
            break
    seen = set()
    for idx, similarity, number, code in sorted(entries, key=lambda r: (r[0], r[1] is None, -(r[1] or 0))):
        label = "정보 수정"
        if similarity is not None:
            label = ("대표 후보" if idx not in seen else "추가 후보") + f" · 유사도 차이 {similarity:.3f}"
            seen.add(idx)
        notes.append(f"- [{PLACES[idx][0]} #{number}](https://github.com/{REPO}/issues/{number}) · {label} · `{code}`")
    if not entries:
        notes.append("현재 승인 가능한 제안이 없어요.")
    Path(os.environ["GITHUB_STEP_SUMMARY"]).write_text("\n".join(notes)+"\n", encoding="utf8")


if __name__ == "__main__":
    if sys.argv[1] == "report":
        report()
    elif sys.argv[1] == "approve":
        ticket = os.environ["TICKET"]
        if not re.fullmatch(r"[1-9][0-9]{0,9}-[0-9a-f]{20}", ticket):
            raise ValueError("Use the code from the shortlist")
        obj, image, actual = parse(api("/" + ticket.split("-")[0]))
        if ticket != actual:
            raise ValueError("Proposal changed since the shortlist was generated")
        publish(obj, image, actual)
