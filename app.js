// 사진을 추가하면 이 숫자만 바꾼다 (photos/2026pic_1.jpg ~ 2026pic_N.jpg)
const PIC_COUNT = 9;
const STORE_KEY = "voty2027";

// 1080×1350 캔버스 좌표. 화면과 저장 이미지가 같은 그림을 쓴다.
const W = 1080, H = 1350;
const SCREEN = { x: 198, y: 339, w: 674, h: 1011 }; // frame.png의 투명 화면 영역(+2px 여유)
const CARD = { x: 117, w: 846, bottom: 1240, r: 40, padX: 63, padTop: 58, padBottom: 60 };
const MAX_CARD_H = 480;
const FONT_SIZES = [34, 32, 30, 28, 26];
const BROWN = "#7a3e10";

const isKakao = /KAKAOTALK/i.test(navigator.userAgent);
const canvas = document.getElementById("card");
const ctx = canvas.getContext("2d");
const openBtn = document.getElementById("open");

/** 0 이상 n 미만 정수 하나를 무작위로 고른다. */
const randInt = (n) => Math.floor(Math.random() * n);

/** 저장된 결과를 읽는다. 범위를 벗어나거나 깨진 값이면 null. */
function loadResult() {
  try {
    const r = JSON.parse(localStorage.getItem(STORE_KEY));
    const ok = Number.isInteger(r?.v) && r.v >= 0 && r.v < VERSES.length &&
      Number.isInteger(r?.p) && r.p >= 1 && r.p <= PIC_COUNT;
    return ok ? r : null;
  } catch {
    return null;
  }
}

/** 이미지를 불러온다. 실패하면 null로 끝난다(빈 화면으로 그린다). */
function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** 띄어쓰기 단위로 줄을 나눈다(CSS keep-all과 같은 규칙). */
function wrap(text, maxWidth) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** 말씀 카드 레이아웃: 높이 상한 안에 들어가는 가장 큰 글자 크기를 고른다. */
function layoutVerse(verse) {
  const textW = CARD.w - CARD.padX * 2;
  const sizes = fontSize ? [fontSize] : FONT_SIZES; // 휠로 정한 크기가 있으면 그것만 쓴다
  for (const size of sizes) {
    ctx.font = `400 ${size}px Pretendard, sans-serif`;
    const lines = wrap(verse.text, textW);
    const lineH = Math.round(size * 1.6);
    const h = CARD.padTop + 34 + 30 + lines.length * lineH + CARD.padBottom - (lineH - size);
    if (h <= MAX_CARD_H || size === sizes.at(-1)) return { size, lines, lineH, h };
  }
}

const FONT_MIN = 22, FONT_MAX = 46;
let fontSize = null;     // null이면 자동(긴 구절은 작게)
let shownScene = null;   // 결과가 표시된 뒤에만 휠 조절 허용

/** 현재 말씀 글자 크기(직접 정한 값이 없으면 자동 크기). */
const currentFontSize = () => fontSize ?? layoutVerse(shownScene.verse).size;

/** 글자 크기를 범위 안으로 맞춰 적용하고 다시 그린다. */
let refreshTimer;
function setFontSize(size) {
  fontSize = Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round(size)));
  render(shownScene, { card: 1, pic: 1 });
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(prepareFile, 300); // 저장 이미지도 바뀐 크기로 다시 만든다
}

// 마우스 휠: 2px씩. 카드 위에서는 페이지 스크롤 대신 크기 조절
canvas.addEventListener("wheel", (e) => {
  if (!shownScene) return;
  e.preventDefault();
  setFontSize(currentFontSize() + (e.deltaY < 0 ? 2 : -2));
}, { passive: false });

// 두 손가락 핀치: 벌린 비율만큼 키운다
let pinch = null;
const touchDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
canvas.addEventListener("touchstart", (e) => {
  if (shownScene && e.touches.length === 2) pinch = { dist: touchDist(e.touches), size: currentFontSize() };
});
canvas.addEventListener("touchmove", (e) => {
  if (!pinch || e.touches.length !== 2) return;
  e.preventDefault(); // 브라우저 화면 확대 대신 글자 크기 조절
  setFontSize(pinch.size * touchDist(e.touches) / pinch.dist);
}, { passive: false });
canvas.addEventListener("touchend", (e) => { if (e.touches.length < 2) pinch = null; });

/** 카드 배경(둥근 사각형 + 그림자)을 그린다. */
function drawCardBox(top, h) {
  ctx.save();
  ctx.shadowColor = "rgb(40 25 10 / 0.18)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = "rgb(246 243 236 / 0.97)";
  ctx.beginPath();
  ctx.roundRect(CARD.x, top, CARD.w, h, CARD.r);
  ctx.fill();
  ctx.restore();
}

/** 꺼진 검은 화면 위에 사진을 cover 방식으로 alpha만큼 그린다. */
function drawPhoto(img, alpha) {
  ctx.fillStyle = "#000";
  ctx.fillRect(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h);
  if (!img || alpha <= 0) return;
  const s = Math.max(SCREEN.w / img.width, SCREEN.h / img.height);
  const w = img.width * s, h = img.height * s;
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, SCREEN.x + (SCREEN.w - w) / 2, SCREEN.y + (SCREEN.h - h) / 2, w, h);
  ctx.globalAlpha = 1;
}

// 폰 화면 상단의 푸시 알림 배너
const NOTIF = { x: SCREEN.x + 22, y: SCREEN.y + 66, w: SCREEN.w - 44, h: 132, r: 30 };

/** 알림 배너를 그린다. t=0 화면 위로 숨김, t=1 제자리. */
function drawNotification(t) {
  if (t <= 0) return;
  const y = NOTIF.y - (1 - t) * 60;
  ctx.save();
  ctx.globalAlpha = t;
  ctx.fillStyle = "rgb(245 242 236 / 0.95)";
  ctx.beginPath();
  ctx.roundRect(NOTIF.x, y, NOTIF.w, NOTIF.h, NOTIF.r);
  ctx.fill();
  // 앱 아이콘: 갈색 둥근 사각형 + 십자가
  const ix = NOTIF.x + 24, iy = y + 30;
  ctx.fillStyle = BROWN;
  ctx.beginPath();
  ctx.roundRect(ix, iy, 72, 72, 18);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.fillRect(ix + 32, iy + 14, 8, 44);
  ctx.fillRect(ix + 20, iy + 26, 32, 8);
  const tx = ix + 96;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillStyle = "#1f1b18";
  ctx.font = "700 28px Pretendard, sans-serif";
  ctx.fillText("2027 올해의 말씀", tx, y + 32);
  ctx.font = "400 27px Pretendard, sans-serif";
  ctx.fillText("새 메시지가 도착했습니다", tx, y + 72);
  ctx.textAlign = "right";
  ctx.fillStyle = "#8a827b";
  ctx.font = "400 22px Pretendard, sans-serif";
  ctx.fillText("지금", NOTIF.x + NOTIF.w - 26, y + 34);
  ctx.restore();
}

/** 전체 장면을 그린다. notif: 알림, card: 말씀 카드, pic: 사진 (각 0~1) */
function render({ frame, photo, verse }, { notif = 0, card = 0, pic = 0 }) {
  ctx.clearRect(0, 0, W, H);
  drawPhoto(photo, pic);
  drawNotification(notif);
  if (frame) ctx.drawImage(frame, 0, 0, W, H);

  if (card > 0) {
    ctx.globalAlpha = card;
    const L = layoutVerse(verse);
    const top = CARD.bottom - L.h;
    drawCardBox(top, L.h);
    const x = CARD.x + CARD.padX;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = BROWN;
    ctx.font = "700 34px Pretendard, sans-serif";
    ctx.fillText(verse.ref, x, top + CARD.padTop);
    ctx.fillStyle = "#45403c";
    ctx.font = `400 ${L.size}px Pretendard, sans-serif`;
    L.lines.forEach((line, i) => ctx.fillText(line, x, top + CARD.padTop + 34 + 30 + i * L.lineH));
  }
  ctx.globalAlpha = 1;
}

/** 투명 버튼을 알림 배너 위치에 맞춘다. */
function placeOpenButton() {
  Object.assign(openBtn.style, {
    left: `${(NOTIF.x / W) * 100}%`,
    top: `${(NOTIF.y / H) * 100}%`,
    width: `${(NOTIF.w / W) * 100}%`,
    height: `${(NOTIF.h / H) * 100}%`,
  });
}

/** ms 동안 0→1로 진행하며 step(t)를 호출한다(ease-out). */
function animate(ms, step) {
  return new Promise((resolve) => {
    const start = performance.now();
    const frame = (now) => {
      const p = Math.min((now - start) / ms, 1);
      step(1 - (1 - p) ** 3);
      if (p < 1) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 결과 화면으로 전환한다(접근성 텍스트 + 버튼 표시). */
function showResult(scene) {
  shownScene = scene;
  openBtn.hidden = true;
  document.getElementById("verse-text").textContent = `${scene.verse.ref} ${scene.verse.text}`;
  document.getElementById("actions").hidden = false;
}

const FILE_NAME = "2027-올해의말씀.png";
let shotFile = null; // 클릭 시 바로 share()를 부르기 위해 미리 만들어 둔다(Safari 사용자 활성화 제한)

const TAINT_MSG = "캔버스를 이미지로 내보낼 수 없습니다. file://로 열면 브라우저가 막으니 " +
  "로컬 서버(python -m http.server)나 GitHub Pages 주소로 열어 주세요.";

/** 완성된 캔버스를 PNG 파일로 만들어 둔다. */
function prepareFile() {
  try {
    canvas.toBlob((blob) => {
      if (blob) shotFile = new File([blob], FILE_NAME, { type: "image/png" });
    }, "image/png");
  } catch (e) {
    console.error(TAINT_MSG, e);
  }
}

/** 다운로드·공유가 막힌 환경용: 이미지를 띄우고 길게 눌러 저장하게 한다. */
function showFallback() {
  try {
    document.getElementById("fallback-img").src = canvas.toDataURL("image/png");
    document.getElementById("fallback").showModal();
  } catch (e) {
    console.error(TAINT_MSG, e);
  }
}

/** 이미지 저장: 카톡 인앱은 다운로드가 막혀 있어 바로 대체 화면을 띄운다. */
function saveImage() {
  if (isKakao || !shotFile) return showFallback();
  const url = URL.createObjectURL(shotFile);
  const a = Object.assign(document.createElement("a"), { href: url, download: FILE_NAME });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** 이미지 공유: 시스템 공유 시트를 쓰고, 지원하지 않으면 대체 화면. */
async function shareImage() {
  if (!shotFile || !navigator.canShare?.({ files: [shotFile] })) return showFallback();
  try {
    await navigator.share({ files: [shotFile], title: "2027 올해의 말씀" });
  } catch (e) {
    if (e.name !== "AbortError") showFallback(); // 사용자가 닫은 경우는 무시
  }
}

document.getElementById("save").addEventListener("click", saveImage);
document.getElementById("share").addEventListener("click", shareImage);

async function main() {
  const saved = loadResult();
  const v = saved ? saved.v : randInt(VERSES.length);
  const p = saved ? saved.p : randInt(PIC_COUNT) + 1;

  // 캔버스에는 웹폰트 로딩이 자동으로 걸리지 않아 먼저 기다린다
  await Promise.all([
    document.fonts.load("400 34px Pretendard"),
    document.fonts.load("700 34px Pretendard"),
  ]).catch(() => {});
  const [frame, photo] = await Promise.all([
    loadImage("assets/frame.png"),
    loadImage(`photos/2026pic_${p}.jpg`),
  ]);
  const scene = { frame, photo, verse: VERSES[v] };

  if (saved) {
    render(scene, { card: 1, pic: 1 });
    showResult(scene);
    prepareFile();
    return;
  }

  // 검은 화면 → 알림 도착 → (알림 터치) → 말씀 → 사진
  openBtn.hidden = true;
  render(scene, {});
  await sleep(1000);
  await animate(450, (t) => render(scene, { notif: t }));
  placeOpenButton();
  openBtn.hidden = false;
  openBtn.addEventListener("click", async () => {
    openBtn.hidden = true;
    localStorage.setItem(STORE_KEY, JSON.stringify({ v, p }));
    await animate(500, (t) => render(scene, { notif: 1 - t, card: t }));
    await sleep(300);
    await animate(900, (t) => render(scene, { card: 1, pic: t }));
    showResult(scene);
  }, { once: true });
    prepareFile();
}

// 카톡 인앱 브라우저: 외부 브라우저 열기를 세션당 한 번만 시도(비공식 스킴, 안드로이드는 실패할 수 있음)
if (isKakao) {
  document.getElementById("kakao-banner").hidden = false;
  if (!sessionStorage.getItem("kakaoTried")) {
    sessionStorage.setItem("kakaoTried", "1");
    // 로딩이 끝난 뒤 시도: 스킴이 실패해도 이미지 로딩이 끊기지 않게
    addEventListener("load", () => {
      location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(location.href);
    });
  }
}

main();
