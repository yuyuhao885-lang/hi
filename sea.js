"use strict";

(() => {
  const canvas = document.querySelector(".coast canvas");
  const ctx = canvas.getContext("2d");
  const image = document.querySelector(".coast picture img");
  const button = document.querySelector("#motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (!ctx) return;

  // 浪峰位置使用各自底图的相对坐标。画布只画海上的反光和飞沫。
  const wide = {
    horizon: .504,
    crest: [.728, .693, .655, .634, .62, .606, .601, .59, .58, .57, .55]
  };
  const tall = {
    horizon: .606,
    crest: [.729, .716, .705, .693, .688, .679, .68, .676, .67, .665, .651]
  };
  let enabled = !reduced.matches;
  let frame, last = 0, sceneWidth, sceneHeight;
  let sparks = [], drops = [];
  const random = Math.random;
  const phase = () => random() * Math.PI * 2;

  function layout() {
    if (!image.naturalWidth) return;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    sceneWidth = w;
    sceneHeight = h;
    const { horizon, crest } = w > h ? wide : tall;
    const [left, top] = getComputedStyle(image).objectPosition.split(" ").map(v => parseFloat(v) / 100);
    const inWater = point => w > h
      ? point.x < w * .76 || point.x > w * .86
      : point.x < w * .63 || point.x > w * .79;
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, (width - w) * dpr * left, (height - h) * dpr * top);

    function wave(x) {
      const i = Math.floor(x * 10);
      return crest[i] + (crest[i + 1] - crest[i]) * (x * 10 - i);
    }
    sparks = Array.from({ length: 530 }, (_, i) => {
      const x = i < 300 ? random() ** 2 * .26 : random() * .82;
      const y = horizon + .007 + random() * (wave(x) - horizon - .008);
      return { x: x * w, y: y * h, size: .45 + random() * 1.7,
        phase: phase(), rate: 2 + random() * 4, intensity: x < .16 ? 1 : .55 };
    }).filter(inWater);
    drops = Array.from({ length: 380 }, () => {
      const x = random() * .98;
      return { x: x * w, y: (wave(x) + random() * .011) * h,
        speed: (40 + random() * 68) * Math.min(1, w / 1100),
        phase: random(), size: .35 + random() * .9 };
    }).filter(inWater);
    restart();
  }

  function draw(ms) {
    frame = requestAnimationFrame(draw);
    if (ms - last < 1000 / 30) return;
    last = ms;
    const t = ms / 1000;
    ctx.clearRect(0, 0, sceneWidth, sceneHeight);
    ctx.fillStyle = "#fffef2";
    for (const s of sparks) {
      const light = Math.sin(s.phase + t * s.rate);
      if (light < .78) continue;
      ctx.globalAlpha = s.intensity * ((light - .78) / .22) ** 2;
      const x = s.x + 2 * Math.sin(t * 2 + s.phase);
      const y = s.y + Math.sin(t * 3 + s.phase);
      ctx.beginPath();
      ctx.ellipse(x, y, s.size * 1.65, s.size * .7, -.08, 0, Math.PI * 2);
      ctx.fill();
    }
    // 浪头沿岸依次破碎，飞沫离开水面后按抛物线回落。
    for (const d of drops) {
      const age = (t + d.phase * 1.1 + d.x * .002) % 3.6;
      const duration = 2 * d.speed / 420;
      if (age > duration) continue;
      ctx.globalAlpha = .86 * Math.sin(Math.PI * age / duration);
      ctx.beginPath();
      ctx.arc(d.x + age * 19, d.y - d.speed * age + 210 * age ** 2, d.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function restart() {
    cancelAnimationFrame(frame);
    ctx.clearRect(0, 0, sceneWidth, sceneHeight);
    button.ariaPressed = String(enabled);
    button.title = enabled ? "关闭海浪动效" : "开启海浪动效";
    if (enabled && !document.hidden && sparks.length) frame = requestAnimationFrame(draw);
  }

  button.hidden = false;
  button.addEventListener("click", () => {
    enabled = !enabled;
    restart();
  });
  reduced.addEventListener("change", () => {
    enabled = !reduced.matches;
    restart();
  });
  document.addEventListener("visibilitychange", restart);
  image.addEventListener("load", layout);
  new ResizeObserver(layout).observe(canvas);
  layout();
})();
