"""요한복음_한해의말씀_45선.xlsx를 verses.js(JS 배열)로 변환한다."""
import json
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent.parent


def to_korean_ref(ref: str) -> str:
    """'요한복음 8:31-32' → '요한복음 8장 31-32절'."""
    book, cv = ref.strip().rsplit(" ", 1)
    chapter, verse = cv.split(":")
    return f"{book} {chapter}장 {verse}절"


if __name__ == "__main__":
    assert to_korean_ref("요한복음 1:12") == "요한복음 1장 12절"
    assert to_korean_ref("요한복음 8:31-32") == "요한복음 8장 31-32절"
    ws = openpyxl.load_workbook(ROOT / "tools" / "요한복음_한해의말씀_45선.xlsx").active
    verses = [
        {"ref": to_korean_ref(ref), "text": str(text).strip()}
        for _, ref, text in ws.iter_rows(min_row=2, values_only=True)
        if ref and text
    ]
    body = ",\n".join("  " + json.dumps(v, ensure_ascii=False) for v in verses)
    (ROOT / "verses.js").write_text(
        f"// tools/xlsx_to_verses.py로 생성. 직접 고쳐도 된다.\nconst VERSES = [\n{body}\n];\n",
        encoding="utf-8",
    )
    print(f"verses.js: {len(verses)}개")
