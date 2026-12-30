"use strict";

function createSky(coast, photo) {
  const sky = document.createElement("div");
  const boat = document.createElement("div");
  const shade = document.createElement("div");
  const light = document.createElement("div");
  sky.id = "sky-weather";
  boat.id = "sailboat";
  shade.id = "cloud-shadow";
  light.id = "mast-light";
  coast.querySelector("#pines").before(sky);
  coast.querySelector("#reflections").after(shade, boat);
  // 顶灯独立发光，避免夜景滤镜将它压暗。
  coast.parentElement.append(light);

  function canvas(width, height) {
    const layer = document.createElement("canvas");
    layer.width = width;
    layer.height = height;
    return layer;
  }

  const ship = canvas(256, 208);
  boat.append(ship);
  const ctx = ship.getContext("2d");
  const sail = canvas(128, 144);
  const sin = Math.sin;
  let banks, cape, course, lastT = 0, lastWind = 0, lightTime = -1, source;

  function feather(c, x0, y0, x1, y1) {
    const gradient = c.createLinearGradient(x0, y0, x1, y1);
    gradient.addColorStop(0, "black");
    gradient.addColorStop(1, "transparent");
    c.globalCompositeOperation = "destination-in";
    c.fillStyle = gradient;
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  }

  function prepareSky(portrait) {
    // 用左、右相邻的同高度天空接回船帆原位。海平线下的船底由实拍水面覆盖。
    const [sx, sy, ratio] = portrait ? [121, 1108, .74] : [275, 506, 1];
    const c = sail.getContext("2d");
    c.clearRect(0, 0, sail.width, sail.height);
    c.save();
    c.translate(64, 140);
    c.scale(2, 2);
    const outline = new Path2D("M-27 -7 L-21 -8 L-20 -10 L-2 -62 L-2 -66 L-1 -66 L0 -61 L22 -9 L18 -8 L27 -7 L27 -5 L23 0 L-24 0 Z");
    c.clip(outline);
    c.scale(1 / ratio, 1 / ratio);
    c.drawImage(photo, -sx, -sy);
    c.restore();

    const patch = canvas(88, 80);
    const p = patch.getContext("2d");
    p.drawImage(photo, sx - 46, sy - 80, 15, 80, 0, 0, 88, 80);
    feather(p, 7, 0, 81, 0);
    p.globalCompositeOperation = "destination-over";
    p.drawImage(photo, sx + 31, sy - 80, 15, 80, 0, 0, 88, 80);
    feather(p, 14, 0, 0, 0);
    feather(p, 74, 0, 88, 0);
    feather(p, 0, 12, 0, 0);

    // 各高度的云带各采样一次。边缘预留运动余量，远层视差更小。
    const layers = portrait ? [
      [705, 884, 157, 27], [862, 1046, 275, 25], [1027, 1103, 292, 11], [815, 1020, 268, 23]
    ] : [
      [50, 220, 292, 68], [195, 410, 538, 52], [387, 500, 490, 29], [70, 346, 532, 30]
    ];
    sky.replaceChildren();
    banks = layers.map(([y, end, width, distance], i) => {
      const right = i === 3;
      const h = end - y;
      const layer = canvas(width, h);
      const b = layer.getContext("2d");
      const x = right ? photo.naturalWidth - width : 0;
      b.drawImage(photo, -x, -y);
      if (i === 2) b.drawImage(patch, sx - 44 - x, sy - 80 - y);
      feather(b, 0, 19, 0, 0);
      if (i !== 2) feather(b, 0, h - 21, 0, h);
      if (right) {
        // 云底沿山脊收淡，保留树梢和岩石原位。
        const bottom = (portrait ? 904 : 201) - y;
        feather(b, 64, 0, 0, 0);
        feather(b, width - 13, bottom - 28, width, bottom);
      } else {
        feather(b, width - 74, 0, width, 0);
      }
      layer.style.left = x + "px";
      layer.style.top = y + "px";
      sky.append(layer);
      return { layer, distance, right };
    });
    cape = portrait
      ? [[527, 1109], [527, 1103], [545, 1098], [558, 1101], [583, 1087],
         [618, 1079], [634, 1054], [649, 1039]]
      : [[1006, 509], [1006, 500], [1026, 492], [1055, 497], [1103, 475],
         [1156, 465], [1177, 443], [1194, 412]];
  }

  function resize(portrait, scale, left, top, horizon, w) {
    if (source !== photo.currentSrc) {
      source = photo.currentSrc;
      prepareSky(portrait);
    }
    sky.style.width = photo.naturalWidth + "px";
    sky.style.height = (portrait ? 1103 : 500) + "px";
    sky.style.transform = `translate(${left}px,${top}px) scale(${scale})`;
    shade.style.top = horizon + "px";
    const size = (portrait ? .74 : 1) * scale;
    const origin = Math.max(w * .132, left + (portrait ? 121 : 275) * scale);
    const margin = 68 * size;
    const span = Math.min(w, left + cape.at(-1)[0] * scale) + 2 * margin;
    const start = (origin + margin) / span;
    course = { size, scale, left, top, horizon, span, margin, phase: start / (1.6 - .6 * start) };
    draw(lastT, lastWind);
  }

  function sailPast(t, wind) {
    const { size, scale, left, top, horizon, span, margin, phase } = course;
    // 帆船斜向远方驶去，视角下的速度和船身一起逐渐缩小，驶入岬角背后再离场。
    const u = (phase + t / 255) % 1;
    const distance = (1 + .6 * phase) / (1 + .6 * u);
    const s = size * distance;
    const x = span * u * 1.6 / (1 + .6 * u) - margin;
    const y = horizon + s * (7 + .9 * sin(t * 1.57) + .38 * sin(t * 2.6 + 1));
    const roll = .022 * sin(t * 1.57 - 1) + .009 * sin(t * 2.6) + .015 * wind;
    const position = `translate3d(${x - 64}px,${y - 76}px,0) scale(${s})`;
    boat.style.transform = light.style.transform = position;
    light.style.setProperty("--roll", roll + "rad");
    if (x + 70 * s > left + cape[0][0] * scale) {
      const edge = cape.map(([cx, cy]) =>
        `${64 + (left + cx * scale - x) / s}px ${76 + (top + cy * scale - y) / s}px`);
      const limit = 64 + (left + cape.at(-1)[0] * scale - x) / s;
      boat.style.clipPath = light.style.clipPath = `polygon(0 100%,${edge.join(",")},${limit}px 0,0 0)`;
    } else {
      boat.style.clipPath = light.style.clipPath = "";
    }
    ctx.setTransform(2, 0, 0, 2, 128, 152);
    ctx.clearRect(-64, -76, 128, 104);
    // 不同朝向的短波只反射一部分船帆，越远离船底反射越弱。
    for (let j = 0; j < 15; j++) {
      const ripple = sin(j * 1.7 + t * 3.9);
      const dx = (ripple + sin(j * 2.52 - t * 2.1)) * (1 + j * .34);
      ctx.globalAlpha = (.41 + .12 * ripple) * (1 - j / 15) ** 2;
      ctx.drawImage(sail, 0, 136 - j * 9, 128, 4, dx - 32, j, 64, 1);
    }
    ctx.globalAlpha = 1;
    ctx.rotate(roll);
    ctx.drawImage(sail, -32, -70, 64, 72);
  }

  function draw(t, wind) {
    if (!course) return;
    lastT = t;
    lastWind = wind;
    for (const [i, { layer, distance, right }] of banks.entries()) {
      const drift = .37 * sin(t * (.052 - .005 * i)) + .13 * sin(t * (.083 + .002 * i));
      const offset = distance * (drift + (right ? .5 : -.5));
      layer.style.transform = `translate3d(${offset}px,0,0)`;
    }
    const passing = (t / 73 + .27) % 1;
    shade.style.transform = `translate3d(${passing * 220 - 102}%,0,0)`;
    if (t - lightTime >= .25) {
      const brightness = .989 + .023 * sin(t * .25) + .012 * sin(t * .47 + 1.5);
      coast.style.setProperty("--cloud-light", brightness.toFixed(3));
      lightTime = t;
    }
    sailPast(t, wind);
  }

  return { resize, draw };
}
