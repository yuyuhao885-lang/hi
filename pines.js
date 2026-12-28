"use strict";

// 树干在岩壁上的支点、树冠中心和半径，坐标相对于各自山坡的左上角。
// 同一棵松树可以有多根主枝。迎风的枝梢比靠近树干的枝叶灵活。
function createPines(canvas, photo) {
  const forest = [
    [54, 218, 42, 196, 32, 23],
    [92, 218, 96, 189, 38, 23],
    [157, 186, 135, 153, 46, 28],
    [157, 186, 154, 141, 41, 28],
    [213, 175, 197, 133, 43, 35],
    [237, 162, 234, 121, 48, 32],
    [366, 119, 354, 68, 55, 40],
    [379, 92, 403, 40, 48, 38],
    [346, 144, 315, 105, 36, 28],
    [401, 153, 410, 97, 48, 50],
    [298, 200, 280, 164, 62, 31],
    [320, 178, 312, 139, 57, 36]
  ];
  const ctx = canvas.getContext("2d");
  let branches = [];
  let source;

  function resize(portrait, scale, left, top) {
    const [x, y, w, h] = portrait ? [620, 920, 243, 160] : [1160, 220, 426, 240];
    canvas.style.left = left + x * scale + "px";
    canvas.style.top = top + y * scale + "px";
    canvas.style.width = w * scale + "px";
    canvas.style.height = h * scale + "px";
    if (source === photo.currentSrc) return;
    source = photo.currentSrc;
    canvas.width = w;
    canvas.height = h;
    const sx = portrait ? .608 : 1;
    const sy = portrait ? .645 : 1;
    // 只在切换横竖构图时采样。保留树梢外侧的一小圈天空，避免留下双影。
    branches = forest.map(([bx, by, cx, cy, rx, ry], i) => {
      const layer = document.createElement("canvas");
      layer.width = Math.ceil(2 * rx * sx);
      layer.height = Math.ceil(2 * ry * sy);
      const c = layer.getContext("2d");
      const dx = Math.round((cx - rx) * sx);
      const dy = Math.round((cy - ry) * sy);
      c.drawImage(photo, -x - dx, -y - dy);
      c.scale(layer.width / 2, layer.height / 2);
      const mask = c.createRadialGradient(1, 1, .64, 1, 1, 1);
      mask.addColorStop(0, "#000");
      mask.addColorStop(1, "transparent");
      c.globalCompositeOperation = "destination-in";
      c.fillStyle = mask;
      c.fillRect(0, 0, 2, 2);
      return { layer, dx, dy, x: bx * sx, y: by * sy, delay: cx / 370,
        stiffness: 6 + 1.5 * Math.sin(i * 5), angle: 0, speed: 0 };
    });
  }

  // 阵风从海面经山脚向右传递，枝条受力后按各自的刚度和阻尼回弹。
  function breeze(t) {
    const swell = .48 + .23 * Math.sin(t * 1.26) + .18 * Math.cos(t * 2.57 + 2);
    return swell + .1 * Math.sin(4.4 * t + .4);
  }

  function draw(t, dt) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const branch of branches) {
      const { layer, dx, dy, x, y, delay, stiffness } = branch;
      const local = t - delay;
      const force = breeze(local) * (.076 + .023 * Math.sin(7.5 * local + stiffness))
        + .012 * Math.sin(3.7 * local + 11 * delay);
      const spring = (force - branch.angle) * stiffness ** 2;
      branch.speed += (spring - 1.25 * stiffness * branch.speed) * dt;
      branch.angle += branch.speed * dt;
      ctx.translate(x, y);
      ctx.rotate(branch.angle);
      ctx.drawImage(layer, dx - x, dy - y);
      ctx.resetTransform();
    }
    return breeze(t);
  }

  return { resize, draw };
}
