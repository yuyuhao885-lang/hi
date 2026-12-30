"use strict";

// 单独绘制上半身，双腿和脚始终留在沙地上。使用人物原始尺寸作为坐标系。
function createPortrait(image) {
  const canvas = document.querySelector("#portrait");
  const ctx = canvas.getContext("2d");
  const sin = Math.sin;
  let nextBlink = 2 + Math.random() * 3, first = true;
  let flutter = 0, speed = 0;

  function lid(x, y, w, close) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w / 23, 1);
    const color = ctx.createLinearGradient(0, -6, 0, 5);
    color.addColorStop(0, "#a16b51");
    color.addColorStop(1, "#ebbd9e");
    ctx.fillStyle = color;
    ctx.strokeStyle = "#492c22";
    ctx.lineWidth = 1.8;
    const curve = -8 + close * 17;
    ctx.beginPath();
    ctx.moveTo(-12, 3);
    ctx.quadraticCurveTo(-5, curve, 12, 2);
    ctx.stroke();
    ctx.quadraticCurveTo(0, -14, -12, 3);
    ctx.fill();
    ctx.restore();
  }

  function draw(t, wind, dt) {
    if (!canvas.width || !image.complete || !image.naturalWidth) return;
    // 吸气稍快，呼气较长。头部略滞后于肩膀。
    const phase = t * 1.46 + .19 * sin(t * .6);
    const lift = 2.5 * (1 + sin(phase) + .16 * sin(phase * 2));
    const turn = .004 * sin(.75 * t) + .002 * sin(t * 1.53);
    const eyelids = Math.max(0, 1 - Math.abs(t - nextBlink) / .105);
    if (t > nextBlink + .12) nextBlink = t + 3.1 + 4.8 * Math.random();

    ctx.setTransform(canvas.width / 887, 0, 0, canvas.height / 887, 0, 0);
    ctx.clearRect(0, 0, 887, 887);
    // 腰线固定，肩颈沿脊柱上提。颈部与躯干重叠的区域留在衣领后方。
    ctx.drawImage(image, 0, 768, 887, 119, 0, 768, 887, 119);
    ctx.drawImage(image, 0, 271, 887, 512, 0, 271 - lift, 887, 512);
    ctx.save();
    ctx.translate(432, 280 - lift);
    ctx.rotate(turn);
    ctx.translate(-432, -280);
    ctx.drawImage(image, 0, 0, 887, 275, 0, 0, 887, 275);
    if (eyelids > 0) {
      lid(347, 148, 15, eyelids);
      lid(399, 151, 23, eyelids);
    }
    // 迎风侧的细发由发根至发梢逐步弯曲。
    for (let i = 0; i < 19; i++) {
      const x = 365 + i * 5.6;
      const y = 31 + .007 * (x - 429) ** 2;
      const bend = wind * (8 + 3 * sin(t * 5 + i * .8));
      ctx.strokeStyle = i % 3 ? "#211a1880" : "#74564a7d";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x, y + 8);
      ctx.quadraticCurveTo(x - 3, y - 9, x + 10 + bend, y - 6 - bend * .42);
      ctx.stroke();
    }
    ctx.restore();

    // 棉布被风托起后回落，光照沿下摆褶皱移动。
    speed += ((wind - flutter) * 86 - speed * 10) * dt;
    flutter += speed * dt;
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    const glint = ctx.createRadialGradient(397, 424, 5, 397, 424, 156);
    glint.addColorStop(0, "rgba(255,255,248," + lift * .024 + ")");
    glint.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glint;
    ctx.fillRect(245, 296, 310, 280);
    for (let i = 0; i < 3; i++) {
      const y = 718 + 49 * i;
      const liftHem = 8 * flutter + sin(t * 3 + i) * 3;
      const fold = ctx.createLinearGradient(360, y + 10, 390, y + 75);
      fold.addColorStop(0, "rgba(240,252,255," + (.2 + flutter * .23) + ")");
      fold.addColorStop(1, "rgba(68,81,116,0)");
      ctx.fillStyle = fold;
      ctx.beginPath();
      ctx.moveTo(265, y);
      ctx.bezierCurveTo(360, y + 22, 471, y - 71 - liftHem, 599, y - 104 + liftHem);
      ctx.bezierCurveTo(467, y - 69, 379, y + 34 + liftHem, 265, y);
      ctx.fill();
    }
    ctx.restore();
    if (first) {
      image.parentElement.classList.add("alive");
      first = false;
    }
  }

  return {
    draw,
    resize(width) {
      const size = Math.min(887, Math.ceil(width * Math.min(3, devicePixelRatio * 2)));
      if (canvas.width === size && canvas.height === size) return;
      image.parentElement.classList.remove("alive");
      canvas.width = canvas.height = size;
      ctx.imageSmoothingQuality = "high";
      first = true;
    }
  };
}

// 记录视频中泡沫前缘的位置，保证直接打开本地 HTML 时也能同步。
// 每行依次是视频帧号和横向 66%、78%、90% 三处的水线高度（视频高 500）。
const tideMarks = [
  [0,307,287,265], [60,310,281,274], [120,277,259,248], [165,309,302,275],
  [180,349,331,302], [200,374,354,326], [210,389,366,340], [220,417,391,354],
  [235,441,408,374], [255,435,405,365], [275,436,402,360], [290,414,389,350],
  [305,405,371,343], [325,365,343,320], [355,310,275,259], [405,253,236,230],
  [433,280,260,242], [450,331,310,276], [475,393,348,331], [490,408,356,342],
  [510,422,378,352], [530,428,392,358], [545,428,395,356], [565,415,391,338],
  [580,400,383,318], [600,363,328,295], [635,301,267,242], [720,258,247,230],
  [780,292,281,252], [825,307,287,265]
];

function createShoreline(video) {
  const image = document.querySelector(".walker img");
  const figure = image.parentElement;
  const portrait = createPortrait(image);
  const wash = document.querySelector("#wash");
  const ctx = wash.getContext("2d");
  const clamp = n => Math.min(1, Math.max(n, 0));
  let extent, lastT = 0, lastWind = 0, previous = -1;

  function resize() {
    const rect = figure.getBoundingClientRect();
    portrait.resize(rect.width);
    if (rect.width < 1) { extent = null; return; }
    const surf = video.getBoundingClientRect();
    const strip = wash.getBoundingClientRect();
    const kx = 1600 / surf.width, ky = 500 / surf.height;
    extent = {
      x: (strip.left - surf.left) * kx, y: (strip.top - surf.top) * ky,
      width: strip.width * kx, height: strip.height * ky
    };
    wash.width = Math.ceil(strip.width * 2);
    wash.height = Math.ceil(strip.height * 2);
    previous = -1;
    if (lastT) draw(lastT, lastWind, 0);
  }

  function waterAt(x) {
    const frame = Math.min(825, video.currentTime * 30);
    const i = tideMarks.findIndex(row => row[0] >= frame);
    const a = tideMarks[Math.max(0, i - 1)], b = tideMarks[i];
    const j = x < .78 ? 1 : 2;
    const fraction = clamp((x - .66) / .12 - j + 1);
    const edge = row => row[j] + (row[j + 1] - row[j]) * fraction;
    return a === b ? edge(a) : edge(a) + (edge(b) - edge(a)) * (frame - a[0]) / (b[0] - a[0]);
  }

  function draw(t, wind, dt) {
    lastT = t;
    lastWind = wind;
    if (!extent) return;
    portrait.draw(t, wind, dt);
    if (video.readyState < 2) return;
    const { x, y, width, height } = extent;
    const levels = [.32, .65].map(f => waterAt((x + width * f) / 1600) - y - height * .727);
    const wet = clamp((Math.max(...levels) + 7) / 28);
    if (wet === 0 && previous === 0) return;
    ctx.clearRect(0, 0, wash.width, wash.height);
    figure.style.setProperty("--mirror", (.4 - wet * .29).toFixed(3));
    figure.style.setProperty("--contact", (1 - wet).toFixed(3));
    figure.style.setProperty("--shade", (.37 - wet * .31).toFixed(3));
    figure.style.setProperty("--drift", (wet * 1.6 * Math.sin(t * 5)).toFixed(2) + "px");
    previous = wet;
    if (!wet) return;
    // 复用原视频同一位置的水流，只让到岸的浅水越过脚背。
    ctx.save();
    ctx.scale(wash.width, wash.height);
    const ripples = [];
    levels.forEach((level, i) => {
      const depth = clamp((level + 5) / 33);
      if (depth === 0) return;
      const center = i ? .65 : .32;
      const line = .741 - depth * .195 + .018 * Math.sin(t * 6 + i);
      const edge = new Path2D();
      for (let j = -12; j <= 12; j++) {
        const u = j / 12;
        const froth = .009 * Math.sin(j * 1.2 + t * 5 + i) + .006 * Math.cos(j * 2.1 - t * 3);
        edge.lineTo(center + u * .115, line + .033 * (1 - u * u) + froth);
      }
      ripples.push({ edge, depth });
      ctx.save();
      const pool = new Path2D(edge);
      pool.lineTo(center + .115, 1);
      pool.lineTo(center - .115, 1);
      ctx.clip(pool);
      ctx.globalAlpha = Math.min(.96, depth * 1.8);
      ctx.drawImage(video, x, y, width, height, 0, 0, 1, 1);
      ctx.restore();
    });
    // 沿人物透明轮廓裁切，脚外保留原来的水流和渐淡的投影。
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(image, 0, -.85 / .18, 1, 1 / .18);
    ctx.globalCompositeOperation = "source-over";
    ctx.lineWidth = .009;
    ctx.strokeStyle = "#faffff";
    for (const { edge, depth } of ripples) {
      ctx.globalAlpha = depth * .52;
      ctx.stroke(edge);
    }
    ctx.restore();
  }
  new ResizeObserver(resize).observe(figure);
  return { draw, resize };
}
