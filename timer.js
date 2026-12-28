"use strict";

const modes = [...document.querySelectorAll("[data-minutes]")];
const time = document.querySelector("#time");
const [minuteText, , secondText] = time.children;
const progress = document.querySelector("#progress");
const toggle = document.querySelector("#toggle");
const sound = document.querySelector("#sound");
const message = document.querySelector("#message");
const count = document.querySelector("#count");

let mode = modes[0];
let duration = Number(mode.dataset.minutes) * 60000;
let remaining = duration;
let deadline = 0;
let interval;
let audio;
let day;
let rounds;

function updateCount(completed = false) {
  const today = new Date().toDateString();
  if (day !== today) {
    day = today;
    rounds = 0;
    try {
      const saved = JSON.parse(localStorage.getItem("valley.focus"));
      if (saved?.day === day && Number.isInteger(saved.rounds)) rounds = saved.rounds;
    } catch { /* 浏览器禁用存储时仍可计时。 */ }
  }
  if (completed) {
    rounds++;
    try {
      localStorage.setItem("valley.focus", JSON.stringify({ day, rounds }));
    } catch { /* 仅在当前页面保留统计。 */ }
  }
  count.textContent = rounds;
}

function prepareSound() {
  if (sound.ariaPressed !== "true" || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume().catch(() => {});
}

function chime() {
  if (!audio || sound.ariaPressed !== "true") return;
  [523, 659, 784].forEach((frequency, i) => {
    const start = audio.currentTime + i * 0.18;
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.035, start + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1);
    tone.connect(gain).connect(audio.destination);
    tone.start(start);
    tone.stop(start + 1);
  });
}

function render() {
  const seconds = Math.ceil(remaining / 1000);
  const digits = n => String(n).padStart(2, "0");
  const minutes = digits(Math.floor(seconds / 60));
  const secs = digits(seconds % 60);
  if (minuteText.textContent !== minutes) minuteText.textContent = minutes;
  if (secondText.textContent !== secs) secondText.textContent = secs;
  const title = time.textContent + " · " + mode.textContent + " | 海岸一刻";
  if (document.title !== title) document.title = title;
  progress.value = 1 - remaining / duration;
  progress.parentElement.style.setProperty("--elapsed", progress.value * 100 + "%");
  toggle.classList.toggle("running", Boolean(deadline));
  document.body.classList.toggle("focusing", Boolean(deadline) && mode === modes[0]);
  toggle.querySelector("span").textContent = deadline ? "暂停" :
    remaining === 0 ? "再来一轮" : remaining < duration ? "继续" :
    mode === modes[0] ? "开始专注" : "开始休息";
}

function stop() {
  clearInterval(interval);
  deadline = 0;
}

function tick() {
  if (!deadline) return;
  // 用截止时间计算剩余时长，避免后台标签页降频导致计时变慢。
  remaining = Math.max(0, deadline - Date.now());
  if (!remaining) {
    stop();
    const focused = mode === modes[0];
    updateCount(focused);
    message.textContent = focused ? "专注完成，起来走走吧。" : "休息结束，准备好再出发。";
    chime();
  }
  render();
}

function reset(next) {
  stop();
  mode = next;
  for (const item of modes) item.ariaPressed = String(item === mode);
  duration = Number(mode.dataset.minutes) * 60000;
  remaining = duration;
  message.textContent = "";
  render();
}

toggle.addEventListener("click", () => {
  if (deadline) {
    tick();
    stop();
  } else {
    if (!remaining) remaining = duration;
    message.textContent = "";
    deadline = Date.now() + remaining;
    interval = setInterval(tick, 250);
    prepareSound();
  }
  render();
});
for (const item of modes) {
  item.addEventListener("click", () => {
    if (item !== mode) reset(item);
  });
}
document.querySelector("#reset").addEventListener("click", () => reset(mode));
sound.addEventListener("click", () => {
  sound.ariaPressed = String(sound.ariaPressed !== "true");
  sound.title = sound.ariaPressed === "true" ? "关闭提示音" : "开启提示音";
  prepareSound();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    updateCount();
    tick();
  }
});
setInterval(() => updateCount(), 60000);
const fullscreen = document.querySelector("#fullscreen");
fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    message.textContent = "当前浏览器未允许全屏。";
  }
});
document.addEventListener("fullscreenchange", () => {
  fullscreen.title = document.fullscreenElement ? "退出全屏" : "进入全屏";
  fullscreen.setAttribute("aria-label", fullscreen.title);
});
updateCount();
render();
