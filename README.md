# VOTY2027
더초청교회 2027년 한 해의 말씀

"메시지 확인하기"를 누르면 요한복음 45구절 중 하나와 사진 한 장이 무작위로 정해지는 정적 웹페이지입니다. 결과는 그 기기의 브라우저에 저장되어 다시 들어와도 같은 말씀이 나옵니다.

## 사진 바꾸기
1. 원본을 `photos_original/`(git 제외)에 넣고 `tools/crop_photos.py`의 `CROPS`에 자를 위치를 적은 뒤 `python tools/crop_photos.py`를 실행합니다. `photos/2026pic_1.jpg`부터 번호대로 만들어집니다. 화면 아래쪽은 말씀 카드에 가려지니 얼굴이 사진 위쪽 절반에 오게 자르세요.
2. `app.js` 맨 위의 `PIC_COUNT`를 사진 개수로 바꿉니다.

> 저장소와 사이트가 공개되므로, 공개 동의를 받은 사진만 올려 주세요.

## 말씀 바꾸기
`tools/요한복음_한해의말씀_45선.xlsx`를 고친 뒤 실행합니다.
```
python tools/xlsx_to_verses.py
```
`verses.js`를 직접 고쳐도 됩니다.

## 배경 프레임 다시 만들기
`tools/배경.png`(초록 화면)를 바꿨다면 `python tools/make_frame.py`를 실행해 `assets/frame.png`를 다시 만듭니다.

## 로컬에서 보기
```
python -m http.server 8000
```
브라우저에서 `http://localhost:8000`을 엽니다. 뽑기를 처음부터 다시 보려면 개발자 도구에서 localStorage의 `voty2027` 항목을 지웁니다.

## 배포 (GitHub Pages)
저장소 Settings → Pages → Source를 `Deploy from a branch`, `main` / `/ (root)`로 지정합니다.
