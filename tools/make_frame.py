"""배경.png의 초록 화면을 투명하게 따내 assets/frame.png로 저장한다."""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent


def key_out_green(rgb: np.ndarray) -> np.ndarray:
    """초록 정도에 비례해 alpha를 낮추고 가장자리 초록 번짐을 제거한 RGBA를 반환한다."""
    rgb = rgb.astype(np.int32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    greenness = g - np.maximum(r, b)
    # 20 이하는 불투명, 150 이상은 완전 투명, 사이는 선형 (안티앨리어싱 가장자리 보존)
    alpha = np.clip((150 - greenness) / 130, 0, 1)
    g = np.where(greenness > 0, np.maximum(r, b), g)  # despill
    out = np.dstack([r, g, b, (alpha * 255).round()]).astype(np.uint8)
    return out


if __name__ == "__main__":
    src = Image.open(ROOT / "tools" / "배경.png").convert("RGB")
    out = key_out_green(np.array(src))
    assert out[700, 500, 3] == 0 and out[100, 100, 3] == 255, "키잉 결과 확인 실패"
    Image.fromarray(out, "RGBA").save(ROOT / "assets" / "frame.png", optimize=True)
    print("assets/frame.png 저장", file=sys.stderr)
