"use strict";

(() => {
  const surf = document.querySelector("#surf");
  const photo = document.querySelector(".coast picture img");
  const coast = document.querySelector(".coast");
  const sound = document.querySelector("#shore-audio");
  const toggle = document.querySelector("#motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const cycle = 55;
  let enabled = !reduced.matches;

  // 两张照片的海平线高度不同，object-fit: cover 还会裁掉一部分天空。
  // 以裁切后的海平线定位水面，横向留足画幅，避免竖屏把浪压窄。
  function layout() {
    if (!photo.naturalWidth) return;
    const w = coast.clientWidth;
    const h = coast.clientHeight;
    const portrait = photo.naturalHeight > photo.naturalWidth;
    const imageHeight = Math.max(h, w * photo.naturalHeight / photo.naturalWidth);
    const anchor = parseFloat(getComputedStyle(photo).objectPosition.split(" ")[1]) / 100;
    const horizon = (h - imageHeight) * anchor + imageHeight * (portrait ? .606 : .504);
    const depth = h - horizon;
    const width = Math.max(w, depth * 2.25);
    surf.style.height = depth + "px";
    surf.style.width = width + "px";
    surf.style.left = (w - width) * (portrait ? .83 : .80) + "px";
    if (enabled && !surf.error) surf.classList.add("ready");
  }

  function indicate() {
    toggle.ariaPressed = String(enabled);
    toggle.title = enabled ? "关闭海浪动效" : "开启海浪动效";
  }

  // 一个 55 秒的环境声循环对应三个画面循环。只在恢复或跳转时对齐。
  function alignToSound() {
    if (sound.paused || !enabled || document.hidden || !Number.isFinite(surf.duration)) return;
    const target = sound.currentTime % surf.duration;
    if (Math.abs(target - surf.currentTime) > .22) surf.currentTime = target;
  }

  async function update() {
    indicate();
    if (document.hidden || !enabled) {
      surf.pause();
      return;
    }
    alignToSound();
    try {
      await surf.play();
      surf.classList.add("ready");
    } catch (error) {
      if (error.name === "AbortError") return;
      // 浏览器可能限制自动播放。保留原始照片和手动播放入口。
      enabled = false;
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
    surf.classList.remove("ready");
    toggle.hidden = true;
  });
  document.addEventListener("visibilitychange", update);
  photo.addEventListener("load", layout);
  new ResizeObserver(layout).observe(coast);
  layout();
  indicate();
  // 先显示静态首帧，等底图与人物解码完毕再播放，避免首屏同时解码多个大文件。
  if (enabled && !document.hidden) surf.preload = "auto";
  Promise.allSettled([photo.decode(), document.querySelector(".walker img").decode()])
    .then(() => requestAnimationFrame(() => requestAnimationFrame(update)));
})();
