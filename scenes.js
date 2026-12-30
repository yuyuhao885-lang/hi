"use strict";

const coastScenes = (() => {
  const body = document.body;
  const prefs = document.querySelector("#preferences");
  const tabs = [...document.querySelectorAll(".panels button")];
  const scenes = [...document.querySelectorAll("[data-light]")];
  const auto = document.querySelector("#auto-light");
  const quiet = document.querySelector("#auto-hide");
  const hint = document.querySelector("#hint");
  const stars = document.querySelector("#stars");
  const path = document.querySelector("#sunpath");
  const vista = document.querySelector(".vista");
  const light = path.getContext("2d");
  const random = Math.random;
  const highlights = Array.from({ length: 680 }, () => ({
    x: (random() + random() - 1) * .78,
    y: random() ** 1.65, length: random(), phase: random() * 6.28
  }));
  let scene = "day", idle, lastLight = 0;

  function selectSection(id) {
    for (const tab of tabs) {
      const name = tab.getAttribute("aria-controls");
      tab.ariaPressed = String(name === id);
      document.getElementById(name).hidden = name !== id;
    }
    prefs.scrollTop = 0;
  }
  for (const tab of tabs) tab.addEventListener("click", () => selectSection(tab.getAttribute("aria-controls")));
  for (const opener of document.querySelectorAll("[data-open]")) {
    opener.addEventListener("click", () => selectSection(opener.dataset.open));
  }

  function savePreference() {
    try {
      localStorage.setItem("coast.scene", JSON.stringify({ scene, auto: auto.checked, quiet: quiet.checked }));
    } catch { /* 本地存储受限时保留当前页面的选择。 */ }
  }
  function applyScene() {
    if (auto.checked) {
      const hour = new Date().getHours();
      scene = hour < 5 || hour >= 19 ? "night" : hour < 9 ? "dawn" : hour < 17 ? "day" : "sunset";
    }
    body.dataset.scene = scene;
    for (const option of scenes) option.ariaPressed = String(scene === option.dataset.light);
    draw(lastLight);
  }
  try {
    const saved = JSON.parse(localStorage.getItem("coast.scene"));
    if (scenes.some(o => o.dataset.light === saved?.scene)) scene = saved.scene;
    auto.checked = saved?.auto === true;
    quiet.checked = saved?.quiet !== false;
  } catch { /* 默认午后。 */ }
  for (const option of scenes) {
    option.addEventListener("click", () => {
      auto.checked = false;
      scene = option.dataset.light;
      applyScene();
      savePreference();
    });
  }
  auto.addEventListener("change", () => { applyScene(); savePreference(); });
  setInterval(() => { if (auto.checked) applyScene(); }, 60000);

  // 专注时自动收起控件。显式进入纯海景后用轻点、H 或 Escape 返回。
  const scenic = () => body.classList.contains("scenic");
  function wake() {
    clearTimeout(idle);
    body.classList.remove("immersed");
    if (!body.classList.contains("focusing") || !quiet.checked || scenic()) return;
    idle = setTimeout(() => {
      if (document.querySelector(":popover-open") || document.hidden) return;
      body.classList.add("immersed");
    }, 5000);
  }
  function scenery(show) {
    for (const panel of document.querySelectorAll(":popover-open")) panel.hidePopover();
    body.classList.toggle("scenic", show);
    hint.textContent = show ? "轻点画面或按 Esc 返回" : "";
    wake();
  }
  document.querySelector("#scenery").addEventListener("click", () => scenery(true));
  document.addEventListener("pointermove", wake, { passive: true });
  document.addEventListener("pointerdown", () => scenic() ? scenery(false) : wake(), { passive: true });
  document.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target.matches("input,textarea")) return;
    if (!event.repeat && event.key.toLowerCase() === "h") scenery(!scenic());
    else if (scenic()) {
      if (["Escape", "Enter", " ", "Tab"].includes(event.key)) scenery(false);
    } else wake();
  });
  quiet.addEventListener("change", () => { wake(); savePreference(); });
  for (const panel of document.querySelectorAll("[popover]")) panel.addEventListener("toggle", wake);
  let focusing = false;
  new MutationObserver(() => {
    const active = body.classList.contains("focusing");
    if (active === focusing) return;
    focusing = active;
    wake();
  }).observe(body, { attributes: true, attributeFilter: ["class"] });
  const message = document.querySelector("#message");
  new MutationObserver(() => {
    if (scenic() && message.textContent) scenery(false);
  }).observe(message, { childList: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      if (auto.checked) applyScene();
      wake();
    }
  });

  function resize(w, h, horizon) {
    vista.style.setProperty("--horizon", horizon + "px");
    stars.width = w;
    stars.height = Math.max(1, horizon);
    const sky = stars.getContext("2d");
    for (let i = 0; i < w * horizon / 3600; i++) {
      const y = random() ** 1.2;
      sky.fillStyle = "rgba(230,247,255," + (.36 + .62 * random()) * (1 - y) + ")";
      sky.beginPath();
      sky.arc(w * random(), .79 * horizon * y, .38 + random() ** 3 * 1.1, 0, Math.PI * 2);
      sky.fill();
    }
    path.width = Math.round(w * .34);
    path.height = Math.round((h - horizon) * .42);
    draw(lastLight);
  }

  // 照向观察者的波面才会出现高光，越靠近岸边反光越稀疏、越宽。
  function draw(t) {
    lastLight = t;
    if (scene === "day") return;
    const w = path.width, h = path.height;
    light.clearRect(0, 0, w, h);
    const night = scene === "night";
    light.fillStyle = night ? "#d0e7ff" : scene === "sunset" ? "#ffbb56" : "#ffefcd";
    for (const p of highlights) {
      const y = p.y;
      const tilt = Math.sin(p.phase + t * (2 + p.length) - y * 26);
      const x = .5 + p.x * ((night ? .15 : .23) + y * .52);
      const spark = Math.max(0, tilt * .75 + .25);
      light.globalAlpha = spark * (1 - y) ** 1.4 * (1 - Math.abs(p.x)) * (night ? .57 : .84);
      const width = (1 + y * 4) * (1 + w * .009 * p.length);
      light.fillRect(x * w - width / 2, y * h + tilt * y, width, .7 + y);
    }
  }
  applyScene();
  return { resize, draw };
})();
