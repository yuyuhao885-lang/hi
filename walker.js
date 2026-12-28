"use strict";

(() => {
  const walker = document.querySelector(".walker");
  const slider = document.querySelector("#person-size");
  const value = document.querySelector("#size-value");
  const hide = document.querySelector("#hide-person");
  const key = "coast.personSize";
  let lastVisible = Number(slider.defaultValue);

  // 在竖屏下为操作按钮留出空间，最大比例时也能看到整个人物。
  const controls = document.querySelector(".controls");
  const coast = document.querySelector(".coast");
  const fit = new ResizeObserver(() => {
    const scene = coast.getBoundingClientRect();
    const room = scene.top + scene.height * .86 - controls.getBoundingClientRect().bottom - 12;
    walker.style.setProperty("--available", Math.max(0, room * 100 / slider.max) + "px");
  });
  fit.observe(coast);
  fit.observe(document.querySelector("main"));

  function render() {
    const size = slider.valueAsNumber;
    if (size > 0) lastVisible = size;
    walker.style.setProperty("--scale", size / 100);
    value.value = size + "%";
    slider.setAttribute("aria-valuetext", size ? value.value : "隐藏");
    hide.textContent = size ? "隐藏人物" : "显示人物";
  }

  function save() {
    try {
      localStorage.setItem(key, slider.value);
    } catch { /* 本地存储不可用时，本次调整仍然生效。 */ }
  }

  function setSize(size) {
    slider.value = size;
    render();
    save();
  }

  try {
    const saved = localStorage.getItem(key);
    if (saved !== null && Number.isFinite(Number(saved))) slider.value = saved;
  } catch { /* 使用默认比例。 */ }
  render();
  slider.addEventListener("input", render);
  slider.addEventListener("change", save);
  hide.addEventListener("click", () => setSize(slider.valueAsNumber ? 0 : lastVisible));
  document.querySelector("#default-size").addEventListener("click", () => setSize(slider.defaultValue));
})();
