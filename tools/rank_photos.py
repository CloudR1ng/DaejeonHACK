"""Compare CLIP image embeddings against activity descriptions and unsuitable shots."""
from functools import lru_cache
from pathlib import Path
from urllib.request import urlretrieve
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps
from tokenizers import Tokenizer

MODEL = "https://huggingface.co/Xenova/clip-vit-base-patch32/resolve/6b7c523703ae26e39be4b03774966f8571c7f523/"
LABELS = {"볼링": "a bowling alley", "보드게임": "a board game cafe", "방탈출": "an escape room", "오락실": "an arcade", "만화": "a comic book cafe", "그림": "an art studio", "칼국수": "a bowl of Korean noodles", "전시": "a museum exhibition", "산책": "a city street or a pedestrian bridge", "전통시장": "a Korean street food market", "먹거리": "a meal at a Korean restaurant", "카페·쉼터": "a cafe with coffee and dessert", "놀거리": "a local tourist attraction"}
NEGATIVE = ["a selfie with a face", "a screenshot of text", "an advertisement with prices", "a blurry dark photo"]


@lru_cache(None)
def model_file(name):
    path = Path.home() / ".cache" / "bread-clip-v1" / name
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        urlretrieve(MODEL + name, path)
    return str(path)


@lru_cache(None)
def session(kind):
    return ort.InferenceSession(model_file(f"onnx/{kind}_model_quantized.onnx"), providers=["CPUExecutionProvider"])


def unit(arr):
    return arr / np.maximum(np.linalg.norm(arr, axis=1, keepdims=True), 1e-8)


@lru_cache(None)
def prompts():
    tokenizer = Tokenizer.from_file(model_file("tokenizer.json"))
    tokenizer.enable_padding(pad_id=49407, pad_token="<|endoftext|>")
    rows = tokenizer.encode_batch(["a photo of " + label for label in LABELS.values()] + NEGATIVE)
    data = {"input_ids": np.array([r.ids for r in rows], np.int64),
            "attention_mask": np.array([r.attention_mask for r in rows], np.int64)}
    model = session("text")
    return unit(model.run(["text_embeds"], {i.name: data[i.name] for i in model.get_inputs()})[0])


def score(photo, place):
    img = ImageOps.fit(photo.convert("RGB"), (224, 224), method=Image.Resampling.BICUBIC)
    pixels = (np.asarray(img) / 255 - [0.48145466, 0.4578275, 0.40821073]) / [0.26862954, 0.26130258, 0.27577711]
    embedding = session("vision").run(["image_embeds"], {"pixel_values": pixels.transpose(2,0,1)[None].astype(np.float32)})[0]
    sim = (unit(embedding) @ prompts().T)[0]
    label = next(k for k in LABELS if k in place[7].split() or k == place[3])
    return float(sim[list(LABELS).index(label)] - max(sim[len(LABELS):]))


if __name__ == "__main__":
    # Exercise both encoders without submitting a real photo.
    value = score(Image.new("RGB", (320, 240), "grey"), [None]*3+["먹거리"]+[None]*3+["칼국수"])
    assert np.isfinite(value)
    print("CLIP encoders OK")
