"use strict";

(() => {
  const track = document.querySelector("#shore-audio");
  const button = document.querySelector("#ambience-toggle");
  const slider = document.querySelector("#shore-volume");
  const value = document.querySelector("#volume-value");
  const status = document.querySelector("#audio-status");
  const key = "coast.volume";
  let enabled = false;
  let ramp;
  let attempt = 0;

  try {
    const saved = localStorage.getItem(key);
    if (saved !== null && Number.isFinite(Number(saved))) slider.value = saved;
  } catch { /* 使用默认音量。 */ }

  function fade(duration) {
    clearInterval(ramp);
    const from = track.volume;
    const level = slider.valueAsNumber / 100;
    const target = enabled ? level * (document.body.classList.contains("focusing") ? .72 : 1) : 0;
    const start = performance.now();
    ramp = setInterval(() => {
      const progress = Math.min(1, (performance.now() - start) / duration);
      const mix = (1 - Math.cos(progress * Math.PI)) / 2;
      track.volume = from * (1 - mix) + target * mix;
      if (progress === 1) {
        clearInterval(ramp);
        if (!enabled) track.pause();
      }
    }, 32);
  }

  function displayVolume() {
    value.value = slider.value + "%";
    slider.setAttribute("aria-valuetext", value.value);
  }

  function setPlaying(play) {
    enabled = play;
    button.ariaPressed = String(play);
    button.title = play ? "暂停海岸声" : "播放海浪、海风和远处的海鸥声";
  }

  track.volume = 0;
  displayVolume();
  button.addEventListener("click", async () => {
    const current = ++attempt;
    status.textContent = "";
    setPlaying(!enabled);
    if (!enabled) {
      fade(800);
      return;
    }
    // 用户选择 0% 时保持静音，拖动音量滑杆后再渐入。
    try {
      await track.play();
      if (current === attempt) fade(1800);
    } catch {
      if (current !== attempt) return;
      setPlaying(false);
      status.textContent = "海岸声未能播放，请重新打开页面。";
    }
  });

  slider.addEventListener("input", () => {
    displayVolume();
    if (enabled) fade(100);
  });
  slider.addEventListener("change", () => {
    try { localStorage.setItem(key, slider.value); } catch { /* 仅当前页面生效。 */ }
  });
  new MutationObserver(() => {
    if (enabled) fade(1300);
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
})();
