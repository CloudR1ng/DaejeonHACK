import io
import json
import tempfile
import unittest
from pathlib import Path
from PIL import Image
from moderate import PLACES, parse, publish


def draft(**updates):
    obj = {"id": 26, "place": PLACES[26][0], "photo": True, "consent": True, "changes": {"dwell": 65}}
    obj.update(updates)
    return {
        "number": 41,
        "state": "open",
        "body": "빵다음 장소 제안 v1\n공개 제출에 동의합니다. 직접 찍은 사진의 AI 선별과 빵다음 대표 이미지 사용을 허용합니다.\n\n```json\n"
        + json.dumps(obj) + "\n```\n![test](https://github.com/user-attachments/assets/01234567-abcd-abcd-abcd-0123456789ab)"
    }


def sample(url):
    buf = io.BytesIO()
    Image.new("RGB", (350, 240), "orange").save(buf, "PNG")
    return buf.getvalue()


class TestModeration(unittest.TestCase):
    def test_approve(self):
        obj, img, ticket = parse(draft(), sample)
        self.assertNotEqual(ticket, parse(draft(changes={"dwell": 45}), sample)[2])
        with tempfile.TemporaryDirectory() as path:
            folder = Path(path)
            store = folder / "approved.js"
            store.write_text("const approved = {};")
            publish(obj, img, ticket, folder)
            with Image.open(folder / "photos" / "26.jpg") as image:
                self.assertEqual(image.format, "JPEG")
                self.assertFalse(image.getexif())
            publish(*parse(draft(photo=False, changes={"desc":"추리 게임"})), folder)
            data = json.loads(store.read_text("utf8").split(" = ")[1].strip()[:-1])["26"]
            self.assertEqual((data["dwell"],data["desc"],data["photo"]), (65,"추리 게임",ticket))

    def test_bad_input(self):
        wrong = draft()
        wrong["body"] = wrong["body"].replace("github.com", "example.com")
        for item in [wrong, draft(consent=False), draft(changes={"desc":"<script>"}), draft(id=-1),
                     draft(changes={"dwell":0}), draft(changes={"name":"bad"}), draft(photo=False,changes={})]:
            with self.assertRaises(ValueError):
                parse(item, sample)


if __name__ == "__main__":
    unittest.main()
