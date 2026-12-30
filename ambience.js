"use strict";

(() => {
  const panel = document.querySelector("#mixer");
  const button = document.querySelector("#ambience-toggle");
  const master = document.querySelector("#shore-volume");
  const status = document.querySelector("#audio-status");
  const layers = [
    { id: "waves", label: "海浪", volume: 90, audio: document.querySelector("#shore-audio"),
      path: "M2 7q2.5 2 5 0t5 0 5 0 5 0M2 12q2.5 2 5 0t5 0 5 0 5 0M2 17q2.5 2 5 0t5 0 5 0 5 0" },
    { id: "wind", label: "海风", volume: 45, audio: loop("breeze.mp3"),
      path: "M3 8h9a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M5 16h9a3 3 0 1 1-3 3" },
    { id: "gulls", label: "海鸥", volume: 30, audio: loop("seabirds.mp3"),
      path: "M2 9q6-1 10 6 4-7 10-6M12 6q2 0 4 2 2-3 5-3" }
  ];

  function loop(src) {
    const audio = new Audio();
    audio.preload = "none";
    audio.loop = true;
    audio.src = src;
    return audio;
  }

  panel.innerHTML = `
    <div class="mix-heading">
      <h3>环境声音量</h3>
      <button type="button" id="mix-defaults">恢复默认</button>
    </div>
    ${layers.map(({ id, label, volume, path }) => `
      <div class="mix-layer">
        <label for="mix-${id}">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>${label}
        </label>
        <input type="range" id="mix-${id}" min="0" max="100" value="${volume}">
        <output for="mix-${id}"></output>
      </div>`).join("")}
    <div class="mix-transport">
      <button type="button" id="mix-play" aria-pressed="false">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path class="off" d="M6 4v16l13-8Z"/>
          <path class="on" d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg>
        <span>播放海岸声</span>
      </button>
      <span id="mix-level"></span>
    </div>
    <p>海鸥会间歇鸣叫。专注时，所有环境声会自动调低。</p>`;

  const playback = panel.querySelector("#mix-play");
  const level = panel.querySelector("#mix-level");
  let enabled = false;
  let focusing = document.body.classList.contains("focusing");
  let ramp;
  let attempt = 0;

  // 三条循环长度不同，各自保留播放位置。主音量与专注衰减施加到所有声部。
  function fade(duration) {
    clearInterval(ramp);
    const gain = enabled ? master.valueAsNumber / 100 * (focusing ? .72 : 1) : 0;
    const start = performance.now();
    const from = layers.map(({ audio }) => audio.volume);
    ramp = setInterval(() => {
      const progress = Math.min(1, (performance.now() - start) / duration);
      const mix = (1 - Math.cos(progress * Math.PI)) / 2;
      layers.forEach(({ audio, slider }, i) => {
        const target = gain * slider.valueAsNumber / 100;
        const volume = from[i] * (1 - mix) + target * mix;
        audio.volume = volume;
        audio.muted = volume === 0 || (!target && audio.muted);
        if (progress === 1 && !enabled) audio.pause();
      });
      if (progress === 1) clearInterval(ramp);
    }, 32);
  }

  function bind(slider, output, key) {
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null && Number.isFinite(Number(saved))) slider.value = saved;
    } catch { /* 使用默认音量。 */ }

    function display() {
      output.value = slider.value + "%";
      slider.setAttribute("aria-valuetext", output.value);
      level.textContent = "总音量 " + master.value + "%";
    }

    display();
    slider.addEventListener("input", () => {
      display();
      if (enabled) fade(100);
    });
    slider.addEventListener("change", () => {
      try { localStorage.setItem(key, slider.value); } catch { /* 仅当前页面生效。 */ }
    });
  }

  bind(master, document.querySelector("#volume-value"), "coast.volume");
  for (const layer of layers) {
    layer.audio.volume = 0;
    layer.audio.muted = true;
    layer.slider = panel.querySelector("#mix-" + layer.id);
    bind(layer.slider, layer.slider.nextElementSibling, "coast.volume." + layer.id);
  }

  // 鸟鸣之间有长段留白。手动调好这一轨时，提前下一声供试听。
  const gulls = layers.find(layer => layer.id === "gulls");
  let lastPreview = -Infinity;
  gulls.slider.addEventListener("change", event => {
    if (!event.isTrusted || !enabled || !master.valueAsNumber || !gulls.slider.valueAsNumber) return;
    const now = performance.now();
    if (now - lastPreview < 4000 || gulls.audio.readyState < 1) return;
    lastPreview = now;
    gulls.audio.currentTime = 1.52;
  });

  panel.querySelector("#mix-defaults").addEventListener("click", () => {
    for (const { slider } of layers) {
      slider.value = slider.defaultValue;
      slider.dispatchEvent(new Event("input"));
      slider.dispatchEvent(new Event("change"));
    }
  });

  function setPlaying(play) {
    enabled = play;
    playback.ariaPressed = button.ariaPressed = String(play);
    button.title = play ? "暂停海岸声" : "播放海浪、海风和远处的海鸥声";
    playback.querySelector("span").textContent = play ? "暂停海岸声" : "播放海岸声";
  }

  async function toggle() {
    const current = ++attempt;
    status.textContent = "";
    setPlaying(!enabled);
    if (!enabled) return fade(800);
    clearInterval(ramp);
    try {
      await Promise.all(layers.map(({ audio }) => audio.play()));
      if (current === attempt) fade(1800);
    } catch {
      if (current !== attempt) return;
      setPlaying(false);
      fade(100);
      status.textContent = "海岸声未能播放，请重新打开页面。";
    }
  }

  button.addEventListener("click", toggle);
  playback.addEventListener("click", toggle);
  new MutationObserver(() => {
    const active = document.body.classList.contains("focusing");
    if (active === focusing) return;
    focusing = active;
    if (enabled) fade(1300);
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
})();
