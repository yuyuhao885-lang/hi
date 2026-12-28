"use strict";

// 海鸥使用独立的小画布，只在飞过时绘制。时间由海景的暂停开关统一控制。
function createGulls(container) {
  const random = (min, max) => min + Math.random() * (max - min);
  const smooth = t => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  };
  let width, horizon, upper, lower, span, margin;
  let next = random(1, 3);
  const birds = [];

  function resize(w, h, seaLevel) {
    width = w;
    horizon = seaLevel;
    span = Math.min(72, Math.max(35, w * .042 + 9), h * .1);
    const top = container.getBoundingClientRect().top;
    const modes = document.querySelector(".modes").getBoundingClientRect();
    const controls = document.querySelector(".controls").getBoundingClientRect();
    // 穿过画面中部时，走计时器上方或按钮与海平线之间的空隙。
    upper = modes.top - top - span * .64;
    lower = controls.bottom - top + span * .35;
    margin = Math.min(.86, (Math.max(modes.width, controls.width) + span) / w);
  }

  function launch(start, dir, low, duration, follower) {
    const canvas = document.createElement("canvas");
    canvas.className = "gull";
    canvas.width = canvas.height = 176;
    container.insertBefore(canvas, container.querySelector(".walker"));
    const bursts = [];
    for (let at = random(.35, 1.65); at < duration; at += random(3.7, 6.4)) {
      const hz = random(2.2, 3.1);
      bursts.push({ at, hz, count: Math.floor(random(3, 7)) });
    }
    birds.push({
      canvas, ctx: canvas.getContext("2d"), start, duration, dir, low, bursts,
      size: follower ? random(.48, .64) : random(.72, .98),
      left: random(.37, .76), right: random(.32, .55), phase: random(0, 6.28),
      yaw: random(.67, .96), depth: random(-.16, .19)
    });
  }

  // 翼展为 100，肩、腕和初级飞羽分段投影。上扑时外翼略向后收，翼尖滞后于腕关节。
  function wing(ctx, side, yaw, bank, beat, power) {
    const arm = .29 + .63 * power * Math.sin(beat) + side * bank;
    const tip = -.24 + 1.07 * power * Math.sin(beat - .62) + side * bank;
    const sweep = 8 + 6 * power * Math.max(0, Math.cos(beat));
    const reach = side * Math.sin(yaw);
    const x = 4 + reach * 24 * Math.cos(arm);
    const y = -1.6 - 24 * Math.sin(arm);
    const tx = x - sweep + reach * 26 * Math.cos(tip);
    const ty = y - 26 * Math.sin(tip);
    // 翼尖转向时保留沿羽轴法向的厚度，避免侧身滑翔变成细线。
    const dx = tx - x, dy = ty - y;
    const feather = side * 3.6 / Math.max(1, Math.hypot(dx, dy));
    const light = ctx.createLinearGradient(0, -1, tx, ty);
    light.addColorStop(0, side > 0 ? "#70859a" : "#eaf2f7");
    light.addColorStop(.52, side > 0 ? "#b0bfcb" : "#8498ae");
    light.addColorStop(.74, "#74889a");
    light.addColorStop(.78, "#344658");
    light.addColorStop(1, "#172538");
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(3, -3);
    ctx.quadraticCurveTo(x * .57 + 1, y * .64 - 4, x, y - 2.8);
    ctx.quadraticCurveTo(x + dx * .52 + dy * feather, y + dy * .35 - dx * feather, tx, ty);
    ctx.quadraticCurveTo(x + dx * .46 - dy * feather, y + dy * .38 + dx * feather, x - 2, y + 2.1);
    ctx.quadraticCurveTo(x * .48 - 4, y * .5 + 3, -4, 1);
    ctx.fill();
  }

  const body = new Path2D("M-23 -3 L-11 -1 Q-5 -5 8 -3 C11 -4 10 -7 15 -7 Q19 -7 19 -3 C18 0 15 -1 11 2 Q3 9 -12 1 L-23 2 Z");
  const bill = new Path2D("M18 -5 Q24 -5 25 -2 L18 -3 Z");
  function paint(bird, t, wind) {
    const { canvas, ctx, dir, size, phase, duration, depth } = bird;
    const u = t / duration;
    const progress = u + depth * u * (u - 1);
    const x = (width + span * 1.3) * (dir > 0 ? progress : 1 - progress) - span * .65;
    const distance = (x / width - .5) * 2;
    const low = bird.low && lower < horizon - 5;
    const center = low ? (lower + horizon) * .5 : upper;
    const edge = (distance < 0 ? bird.left : bird.right) * horizon;
    const bend = smooth((Math.abs(distance) - margin) / (1.05 - margin));
    const drift = Math.sin(t * 1.26 + phase);
    const rise = width * .18 * (1 - margin);
    const y = center + bend * Math.max(-rise, Math.min(rise, edge - center))
      + span * (.12 * drift + .15 * Math.cos(phase) + .09 * wind);
    const yaw = bird.yaw + .15 * Math.sin(t * .73 + phase);
    const bank = .21 * Math.cos(t * .9 + phase) + wind * .1 * drift;
    const scale = span * size * (1 + depth * (u - .5)) / 100;
    let beat = 0, power = 0;
    for (const burst of bird.bursts) {
      const n = (t - burst.at) * burst.hz;
      if (n < 0 || n > burst.count) continue;
      beat = n * Math.PI * 2;
      power = smooth(n * 1.45) * smooth((burst.count - n) * 1.45);
    }
    canvas.style.transform = `translate3d(${x - 44}px,${y - 44}px,0)`;
    ctx.clearRect(0, 0, 176, 176);
    ctx.save();
    ctx.translate(88, 88);
    ctx.scale(dir * scale * 2, scale * 2);
    ctx.translate(0, power * Math.sin(beat) * 1.4);
    ctx.rotate(.07 * drift - .05 * power);
    wing(ctx, 1, yaw, bank, beat, power);
    ctx.save();
    ctx.scale(Math.cos(yaw), 1);
    const shade = ctx.createLinearGradient(0, -5, 0, 5);
    shade.addColorStop(0, "#fffefa");
    shade.addColorStop(.5, "#edf2f4");
    shade.addColorStop(1, "#7990a3");
    ctx.fillStyle = shade;
    ctx.fill(body);
    ctx.fillStyle = "#d99b40";
    ctx.fill(bill);
    ctx.fillStyle = "#182639";
    ctx.beginPath();
    ctx.arc(15.5, -4.6, .84, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
    wing(ctx, -1, yaw, bank, beat, power);
    ctx.restore();
  }

  function draw(t, wind) {
    if (t >= next && width) {
      const dir = Math.random() < .5 ? 1 : -1;
      const low = Math.random() < .45;
      const duration = random(6.8, 11.6) * Math.min(1.2, Math.max(.68, width / 1300));
      launch(t, dir, low, duration, false);
      if (Math.random() < .26) launch(t + random(.75, 1.6), dir, low, duration * 1.09, true);
      next = t + duration + random(7, 34);
    }
    for (let i = birds.length - 1; i >= 0; i--) {
      const bird = birds[i];
      if (t < bird.start) continue;
      if (t <= bird.start + bird.duration) paint(bird, t - bird.start, wind);
      else {
        bird.canvas.remove();
        birds.splice(i, 1);
      }
    }
  }

  return { resize, draw };
}
