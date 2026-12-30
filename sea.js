"use strict";

(() => {
  const surf = document.querySelector("#surf");
  const photo = document.querySelector(".coast picture img");
  const coast = document.querySelector(".coast");
  const sound = document.querySelector("#shore-audio");
  const toggle = document.querySelector("#motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const cycle = 55;
  const pines = createPines(document.querySelector("#pines"), photo);
  const gulls = createGulls(coast);
  const sky = createSky(coast, photo);
  const shore = createShoreline(surf);
  const reflections = document.querySelector("#reflections");
  const water = reflections.getContext("2d");
  const mirror = document.createElement("canvas");
  // 两张底图中船底、礁石与海面相接的轮廓。水面从海平线延伸到前景。
  const landscape = [[0, 500],
    [1006, 500], [1008, 502], [1100, 503], [1240, 505], [1334, 506],
    [1439, 510], [1434, 513], [1427, 521], [1451, 522], [1504, 525], [1586, 527]];
  const vertical = [[0, 1103],
    [527, 1103], [531, 1105], [588, 1106], [674, 1107], [730, 1108],
    [788, 1110], [784, 1113], [780, 1117], [795, 1118], [830, 1120], [863, 1121]];
  let enabled = !reduced.matches;
  let animation, last, time = 0;

  // 在布局变化时采样礁石。反射随离岸距离逐渐减弱。
  function sampleReflections(coastLine) {
    const level = coastLine[0][1];
    const height = coastLine === landscape ? 1 : .7;
    const ctx = mirror.getContext("2d");
    mirror.width = reflections.width;
    mirror.height = reflections.height;
    for (let i = 2; i < coastLine.length; i++) {
      const [start, y] = coastLine[i - 1];
      const [end, bottom] = coastLine[i];
      if (end <= start) continue;
      const reach = height * (7 + 14 * (start / photo.naturalWidth) ** 6);
      ctx.setTransform(1, (bottom - y) / (end - start), 0, 1, start, y - level);
      for (let row = 0; row < reach; row++) {
        const sample = 2 * row + 2;
        ctx.globalAlpha = .62 * (1 - row / reach) ** 2;
        ctx.drawImage(photo, start, y - sample, end - start, 2, 0, row, end - start, 1.2);
      }
    }
  }

  function reflect(t) {
    const { width, height } = mirror;
    water.clearRect(0, 0, width, height);
    for (let y = 0; y < height; y++) {
      const wave = Math.sin(5 * t + y * 2.3);
      const ripple = Math.cos(3 * t - y * 1.52);
      const dx = (wave * 2 + ripple * 3) * Math.min(y / 12, 1);
      water.globalAlpha = .74 + .25 * ripple;
      water.drawImage(mirror, 0, y, width, 1, dx, y, width, 1);
    }
  }

  // 两张照片的海平线高度不同，object-fit: cover 还会裁掉一部分天空。
  // 以裁切后的海平线定位水面，横向留足画幅，避免竖屏把浪压窄。
  function layout() {
    if (!photo.complete || !photo.naturalWidth) return;
    const w = coast.clientWidth;
    const h = coast.clientHeight;
    const portrait = photo.naturalHeight > photo.naturalWidth;
    const scale = Math.max(h / photo.naturalHeight, w / photo.naturalWidth);
    const [ax, ay] = getComputedStyle(photo).objectPosition.split(" ").map(parseFloat);
    const left = (w - photo.naturalWidth * scale) * ax / 100;
    const top = (h - photo.naturalHeight * scale) * ay / 100;
    const coastLine = portrait ? vertical : landscape;
    const waterline = coastLine[0][1];
    const horizon = top + waterline * scale;
    const depth = h - horizon;
    const width = Math.max(w, depth * 2.25);
    const offset = (w - width) * (portrait ? .83 : .80);
    const edge = coastLine.map(([x, y]) =>
      (left + x * scale - offset) + "px " + (y - waterline) * scale + "px");
    surf.style.clipPath = "polygon(0 0," + edge.join(",") + ",100% 100%,0 100%)";
    surf.style.height = depth + "px";
    surf.style.width = width + "px";
    surf.style.left = offset + "px";
    if (reflections.width !== photo.naturalWidth) {
      reflections.width = photo.naturalWidth;
      reflections.height = portrait ? 36 : 52;
      sampleReflections(coastLine);
    }
    reflections.style.width = photo.naturalWidth * scale + "px";
    reflections.style.height = reflections.height * scale + "px";
    reflections.style.left = left + "px";
    reflections.style.top = horizon + "px";
    reflect(time);
    pines.resize(portrait, scale, left, top);
    gulls.resize(w, h, horizon);
    sky.resize(portrait, scale, left, top, horizon, w, h);
    coastScenes.resize(w, h, horizon);
    shore.resize();
    if (enabled && !surf.error) surf.classList.add("ready");
  }

  function indicate() {
    toggle.ariaPressed = String(enabled);
    toggle.title = enabled ? "暂停海景动效" : "开启海景动效";
  }

  // 与短视频的循环进度分开计时，海鸥不随海浪重新出现，暂停时保留当前姿态。
  function animate(now) {
    animation = requestAnimationFrame(animate);
    const elapsed = now - last;
    if (elapsed < 32) return;
    last = now;
    const dt = Math.min(elapsed / 1000, .07);
    time += dt;
    reflect(time);
    const wind = pines.draw(time, dt);
    sky.draw(time, wind);
    coastScenes.draw(time);
    shore.draw(time, wind, dt);
    gulls.draw(time, wind);
  }

  function stop() {
    cancelAnimationFrame(animation);
    surf.pause();
  }

  // 只在恢复或跳转时对齐音画，避免拖动播放进度打断一波浪。
  function alignToSound() {
    if (sound.paused || !enabled || document.hidden || !Number.isFinite(surf.duration)) return;
    const target = sound.currentTime % surf.duration;
    if (Math.abs(target - surf.currentTime) > .22) surf.currentTime = target;
  }

  async function update() {
    indicate();
    if (document.hidden || !enabled) {
      stop();
      return;
    }
    alignToSound();
    try {
      await surf.play();
      if (document.hidden || !enabled) return;
      surf.classList.add("ready");
      cancelAnimationFrame(animation);
      last = performance.now();
      animation = requestAnimationFrame(animate);
    } catch (error) {
      if (error.name === "AbortError") return;
      // 浏览器可能限制自动播放。保留原始照片和手动播放入口。
      enabled = false;
      stop();
      surf.classList.remove("ready");
      indicate();
    }
  }

  toggle.hidden = !surf.canPlayType('video/mp4; codecs="avc1.64001F"');
  if (toggle.hidden) return;
  toggle.addEventListener("click", () => {
    enabled = !enabled;
    update();
  });
  reduced.addEventListener("change", () => {
    enabled = !reduced.matches;
    update();
  });
  // 开启环境声时从最接近当前浪头的音轨位置淡入，画面不中断。
  sound.addEventListener("play", () => {
    if (surf.paused || !Number.isFinite(surf.duration)) return;
    const turn = Math.round((sound.currentTime - surf.currentTime) / surf.duration);
    sound.currentTime = (surf.currentTime + turn * surf.duration + cycle) % cycle;
  });
  sound.addEventListener("seeked", alignToSound);
  surf.addEventListener("loadedmetadata", alignToSound);
  surf.addEventListener("error", () => {
    stop();
    surf.classList.remove("ready");
    toggle.hidden = true;
  });
  document.addEventListener("visibilitychange", update);
  photo.addEventListener("load", layout);
  new ResizeObserver(layout).observe(coast);
  layout();
  indicate();
  // 先让浏览器合成首帧的树梢、人物和云影，再开始播放海浪。
  if (enabled && !document.hidden) surf.preload = "auto";
  Promise.allSettled([photo.decode(), document.querySelector(".walker img").decode()])
    .then(() => requestAnimationFrame(() => {
      if (!enabled || document.hidden || !surf.paused) return;
      const wind = pines.draw(time, 0);
      sky.draw(time, wind);
      shore.draw(time, wind, 0);
      requestAnimationFrame(() => requestAnimationFrame(update));
    }));
})();
