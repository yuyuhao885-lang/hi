"use strict";

(() => {
  const canvas = document.querySelector(".coast canvas");
  const ctx = canvas.getContext("2d");
  const image = document.querySelector(".coast picture img");
  const track = document.querySelector("#shore-audio");
  const button = document.querySelector("#motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (!ctx) return;

  // 浪峰和湿沙边界均取自底图，横坐标间隔为画面宽度的十分之一。
  const wide = {
    horizon: .504,
    shore: [1.02, 1.01, .99, .97, .933, .882, .819, .782, .744, .702, .658],
    crest: [.728, .693, .655, .634, .62, .606, .601, .59, .58, .57, .55]
  };
  const tall = {
    horizon: .606,
    shore: [.977, .96, .922, .885, .845, .81, .775, .752, .72, .708, .696],
    crest: [.729, .716, .705, .693, .688, .679, .68, .676, .67, .665, .651]
  };
  let enabled = !reduced.matches;
  let frame, last = 0, sceneWidth, sceneHeight;
  let sparks = [], drops = [];
  let profile = [], bubbles = [];
  const random = Math.random;
  const phase = () => random() * Math.PI * 2;
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => x * x * (3 - 2 * x);

  // 每一拍对应录音里浪头明显增强的时刻。首尾两拍分别延伸到相邻循环。
  const breaks = [-2.5, 2.1, 8.2, 13.6, 20, 27.2, 32, 38.8, 44.4, 52.5, 57.1];
  let silentStart = 0;
  function seaTime() {
    return track.paused ? (performance.now() / 1000 - silentStart) % 55 : track.currentTime % 55;
  }
  track.addEventListener("pause", () => {
    silentStart = performance.now() / 1000 - track.currentTime;
  });
  // 开声时音轨从当前浪头接续，静音和标签切换都不重置浪的位置。
  track.addEventListener("play", () => {
    track.currentTime = (performance.now() / 1000 - silentStart) % 55;
  });

  function layout() {
    if (!image.naturalWidth) return;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    sceneWidth = w;
    sceneHeight = h;
    const { horizon, crest, shore } = w > h ? wide : tall;
    const [left, top] = getComputedStyle(image).objectPosition.split(" ").map(v => parseFloat(v) / 100);
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, (width - w) * dpr * left, (height - h) * dpr * top);

    function sample(line, x) {
      const i = Math.min(9, Math.floor(x * 10));
      return line[i] + (line[i + 1] - line[i]) * (x * 10 - i);
    }
    // 不同水深产生不同的推进距离。预先生成起伏和泡沫位置以避免逐帧闪烁。
    const steps = Math.min(900, Math.ceil(w / 2));
    profile = Array.from({ length: steps + 1 }, (_, i) => {
      const x = i / steps;
      const edge = sample(shore, x);
      const depth = edge - sample(crest, x);
      return {
        x: x * w, edge: edge * h, depth: depth * h,
        delay: (1 - x) * 1.15 + .1 * Math.sin(21 * x),
        rough: Math.sin(x * 87) * .018 + Math.sin(x * 171) * .01 + (random() - .5) * .013,
        front: 0, thickness: 0, foam: 0
      };
    });
    bubbles = Array.from({ length: steps * 7 }, () => ({
      point: profile[Math.floor(random() * steps)],
      offset: random() ** 2,
      dx: random() * w / steps,
      size: .4 + random() * 1.35,
      phase: phase()
    }));
    sparks = Array.from({ length: 530 }, (_, i) => {
      const x = i < 300 ? random() ** 2 * .26 : random() * .82;
      const y = horizon + .007 + random() * (sample(crest, x) - horizon - .008);
      return { x: x * w, y: y * h, size: .45 + random() * 1.7,
        phase: phase(), rate: 2 + random() * 4, intensity: x < .16 ? 1 : .55 };
    });
    drops = Array.from({ length: 380 }, () => {
      const x = random() * .98;
      return { x: x * w, y: (sample(crest, x) + random() * .011) * h,
        speed: (40 + random() * 68) * Math.min(1, w / 1100),
        phase: random(), size: .35 + random() * .9 };
    });
    restart();
  }

  function surf(t, clock) {
    // 破浪向岸边传播，上冲减速，退水更慢。
    for (const p of profile) {
      const local = clock - p.delay;
      const next = breaks.findIndex(b => b > local);
      const beat = breaks[next - 1];
      const u = (local - beat) / (breaks[next] - beat);
      const run = Math.min(1, u / .47);
      const back = smooth(clamp((u - .47) / .53));
      const ripple = .032 * Math.sin(p.x * .026 + t * 1.8) + .016 * Math.sin(p.x * .073 - t);
      const reach = .21 + .035 * Math.sin(p.x * .012 + (beat + 55) % 55);
      const distance = (1 + reach) * (1 - (1 - run) ** 2) - 1 - back * .65;
      p.front = p.edge + p.depth * (distance + ripple + p.rough);
      p.foam = smooth(clamp(u * 7)) * (1 - smooth(clamp((u - .48) * 2.5)));
      p.thickness = p.depth * (.03 + .13 * (1 - back)) * (1 + .22 * Math.sin(p.x * .08 + t));
      p.wet = p.edge + p.depth * (reach + p.rough);
    }
    // 每条窄带横跨相邻两处采样点，不变形或平移海景照片。
    const band = (from, to, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const p of profile) ctx.lineTo(p.x, p.front - from * p.thickness * p.foam);
      for (let i = profile.length - 1; i >= 0; i--) {
        const p = profile[i];
        ctx.lineTo(p.x, p.front - to * p.thickness * p.foam);
      }
      ctx.fill();
    };
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(22,100,117,.12)";
    ctx.beginPath();
    for (const p of profile) ctx.lineTo(p.x, p.edge);
    for (let i = profile.length - 1; i >= 0; i--) {
      const p = profile[i];
      ctx.lineTo(p.x, Math.max(p.edge, Math.min(p.wet, p.front)));
    }
    ctx.fill();
    band(-.13, 0, "rgba(30,69,80,.19)");
    band(0, 1, "rgba(224,250,249,.19)");
    band(0, .48, "rgba(248,255,255,.26)");
    band(0, .12, "rgba(255,255,252,.45)");
    ctx.fillStyle = "#fffeef";
    for (const b of bubbles) {
      const p = b.point;
      if (p.foam < .06) continue;
      ctx.globalAlpha = p.foam * (.43 + .25 * Math.sin(b.phase + t * 3));
      const y = p.front - p.thickness * b.offset + 1.5 * Math.sin(b.phase + t * 2);
      ctx.fillRect(p.x + b.dx, y, b.size * 1.7, b.size);
    }
  }

  function draw(ms) {
    frame = requestAnimationFrame(draw);
    if (ms - last < 1000 / 30) return;
    last = ms;
    const t = ms / 1000;
    const clock = seaTime();
    ctx.clearRect(0, 0, sceneWidth, sceneHeight);
    surf(t, clock);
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
      const local = clock - (1 - d.x / sceneWidth) * 1.15 - d.phase * .9;
      const age = local - breaks[breaks.findIndex(b => b > local) - 1];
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
