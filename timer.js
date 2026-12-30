"use strict";

const modes = [...document.querySelectorAll(".modes [data-minutes]")];
const time = document.querySelector("#time");
const [minuteText, , secondText] = time.children;
const progress = document.querySelector("#progress");
const toggle = document.querySelector("#toggle");
const sound = document.querySelector("#sound");
const message = document.querySelector("#message");
const count = document.querySelector("#count");
const timing = document.querySelector("#timing");
const defaultMinutes = modes.map(item => Number(item.dataset.minutes));
const durationsKey = "coast.durations";
const daysKey = "coast.focusDays";

function readTimerData(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}

function saveTimerData(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)); }
  catch { /* 存储不可用时，继续使用本页数据。 */ }
}

const validMinutes = n => Number.isInteger(n) && n >= 1 && n <= 99;
const savedMinutes = readTimerData(durationsKey);
modes.forEach((item, i) => {
  if (validMinutes(savedMinutes?.[i])) item.dataset.minutes = savedMinutes[i];
});

let mode = modes[0];
let duration = Number(mode.dataset.minutes) * 60000;
let remaining = duration;
let deadline = 0;
let interval;
let audio;
let focusDays = readTimerData(daysKey);
if (!focusDays || typeof focusDays !== "object" || Array.isArray(focusDays)) {
  // 旧版只有固定 25 分钟的专注轮次。
  const old = readTimerData("valley.focus");
  focusDays = {};
  if (old?.day && Number.isInteger(old.rounds) && old.rounds > 0) {
    focusDays[old.day] = { rounds: old.rounds, minutes: old.rounds * 25 };
  }
}

function updateCount(completedAt) {
  const now = new Date();
  const week = Array.from({ length: 7 }, (_, i) => {
    // 按本地日历回退，兼容夏令时切换。
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + i);
    const key = date.toDateString();
    const record = focusDays[key];
    const rounds = Number.isSafeInteger(record?.rounds) && record.rounds > 0 ? record.rounds : 0;
    const minutes = Number.isSafeInteger(record?.minutes) && record.minutes > 0 ? record.minutes : 0;
    return { date, key, rounds, minutes };
  });
  if (completedAt) {
    const day = week.find(d => d.key === completedAt.toDateString());
    if (day) {
      day.rounds++;
      day.minutes += duration / 60000;
      focusDays = Object.fromEntries(week.map(d => [d.key, { minutes: d.minutes, rounds: d.rounds }]));
      saveTimerData(daysKey, focusDays);
    }
  }
  count.textContent = week[6].rounds;
  if (!timing) return;
  const total = field => week.reduce((sum, d) => sum + d[field], 0);
  timing.querySelector("#week-total").textContent = total("minutes") + " 分钟 · " + total("rounds") + " 轮";
  const max = Math.max(1, ...week.map(d => d.minutes));
  const chart = timing.querySelector(".week-bars");
  chart.replaceChildren(...week.map(({ date, minutes, rounds }, i) => {
    const bar = document.createElement("li");
    const label = date.getMonth() + 1 + "月" + date.getDate() + "日";
    bar.title = label + " · " + minutes + " 分钟 · " + rounds + " 轮";
    bar.setAttribute("aria-label", bar.title);
    bar.style.setProperty("--level", minutes / max * 100 + "%");
    bar.innerHTML = `<span>${minutes || ""}</span><i></i>
      <span>${i === 6 ? "今天" : "周" + "日一二三四五六"[date.getDay()]}</span>
      <small>${rounds ? rounds + "轮" : "–"}</small>`;
    return bar;
  }));
}

function setupTiming() {
  timing.innerHTML = `
    <div class="timing-row">
      <h3>时长设置 <small>分钟</small></h3>
      <button type="button" id="default-minutes">恢复默认</button>
    </div>
    <div class="durations"></div>
    <p role="status" id="timing-note"></p>
    <div class="timing-row">
      <h3>最近 7 天</h3>
      <span id="week-total"></span>
    </div>
    <ol class="week-bars" aria-label="每日专注分钟数和完成轮数"></ol>`;

  function apply() {
    saveTimerData(durationsKey, modes.map(item => Number(item.dataset.minutes)));
    if (!deadline && remaining === duration) reset(mode);
    else render();
  }

  const fields = modes.map((item, i) => {
    const row = document.createElement("div");
    row.className = "timing-row";
    const label = item.textContent;
    row.innerHTML = `<label for="minutes-${i}">${label}</label>
      <div class="stepper">
        <button type="button" aria-label="减少${label}时长">−</button>
        <input id="minutes-${i}" aria-label="${label}分钟数" type="number"
          min="1" max="99" step="1" inputmode="numeric" required>
        <button type="button" aria-label="增加${label}时长">+</button>
      </div>`;
    timing.querySelector(".durations").append(row);
    const field = row.querySelector("input");
    field.value = item.dataset.minutes;
    function change(value) {
      if (!validMinutes(value)) return;
      item.dataset.minutes = value;
      apply();
    }
    field.addEventListener("input", () => change(field.valueAsNumber));
    field.addEventListener("blur", () => { field.value = item.dataset.minutes; });
    field.addEventListener("keydown", e => {
      if (e.key === "Enter") field.blur();
    });
    row.querySelectorAll("button").forEach((button, j) => {
      button.addEventListener("click", () => {
        change(Number(item.dataset.minutes) + (j ? 1 : -1));
        field.value = item.dataset.minutes;
      });
    });
    return field;
  });
  timing.querySelector("#default-minutes").addEventListener("click", () => {
    modes.forEach((item, i) => {
      item.dataset.minutes = fields[i].value = defaultMinutes[i];
    });
    apply();
  });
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
  if (timing) {
    const note = timing.querySelector("#timing-note");
    const pending = Number(mode.dataset.minutes) * 60000 !== duration && remaining > 0;
    const hint = pending ? "本轮仍为 " + duration / 60000 + " 分钟，新时长从下轮生效。" : "";
    if (note.textContent !== hint) note.textContent = hint;
  }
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
    const completedAt = new Date(deadline);
    stop();
    const focused = mode === modes[0];
    updateCount(focused ? completedAt : null);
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
    if (!remaining) reset(mode);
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
window.addEventListener("storage", event => {
  if (event.key !== daysKey) return;
  focusDays = readTimerData(daysKey) || {};
  updateCount();
});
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
if (timing) setupTiming();
updateCount();
render();
