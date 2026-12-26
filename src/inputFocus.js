document.addEventListener("pointerdown", () => {
  document.documentElement.setAttribute("data-pointer-focus", "");
}, true);
document.addEventListener("keydown", () => {
  document.documentElement.removeAttribute("data-pointer-focus");
}, true);
