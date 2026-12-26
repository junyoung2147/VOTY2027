"""photos_original/의 사진을 2:3 세로로 잘라 photos/2026pic_n.jpg(720×1080, EXIF 제거)로 저장한다.

화면 아래쪽은 말씀 카드에 가려지므로 얼굴이 위쪽 절반에 오도록 자른다.
"""
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
# 파일명('KakaoTalk_' 뒤) → (left, top, 높이 비율). 모두 원본 폭·높이 대비 비율. None이면 원본 그대로(이미 2:3)
CROPS = {
    "20261225_232414030": (0.36, 0.0, 1.0),    # 생일 풍선: 가로로 긴 글자라 'PPY' 위주
    "20261225_232500079": (0.20, 0.0, 1.0),    # 성경과 꽃
    "20261225_232500079_01": None,             # 강대상 테이블
    "20261225_232511838": (0.33, 0.0, 1.0),    # LOVE 장미
    "20261225_232535102": (0.35, 0.0, 1.0),    # 조명 보케
    "20261225_232537406": None,                # 촛불
    "20261225_232613749": (0.20, 0.0, 1.0),    # 무대 보케
    "20261225_233056440": (0.25, 0.0, 1.0),    # 감정 카드
    "20261226_090639429": (0.075, 0.15, 0.85), # 교회 앞 단체사진: 사람들을 조금 위로
}


def crop_2x3(im: Image.Image, spec) -> Image.Image:
    """spec 비율대로 2:3 영역을 잘라낸다."""
    if spec is None:
        return im
    left, top, hf = spec
    w, h = im.size
    ch = round(h * hf)
    cw = round(ch * 2 / 3)
    x, y = round(w * left), round(h * top)
    assert x + cw <= w and y + ch <= h, f"자르기 범위 초과: {spec}"
    return im.crop((x, y, x + cw, y + ch))


if __name__ == "__main__":
    srcs = sorted((ROOT / "photos_original").glob("KakaoTalk_*"))
    assert len(srcs) == len(CROPS), "CROPS와 원본 개수가 다르다"
    for i, f in enumerate(srcs, 1):
        im = ImageOps.exif_transpose(Image.open(f)).convert("RGB")
        im = crop_2x3(im, CROPS[f.stem.removeprefix("KakaoTalk_")]).resize((720, 1080), Image.LANCZOS)
        im.save(ROOT / "photos" / f"2026pic_{i}.jpg", quality=85, optimize=True)  # exif 미전달 → 제거
    print(f"{len(srcs)}장 저장")
