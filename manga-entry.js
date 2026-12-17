(() => {
  const root = document.documentElement;
  const entry = document.querySelector(".manga-entry");
  const shouldOpen = root.classList.contains("manga-entry-pending");
  if (!shouldOpen || typeof entry?.showModal !== "function") {
    root.classList.remove("manga-entry-pending");
    return;
  }

  const trigger = entry.querySelector(".manga-entry-trigger");
  const canvas = entry.querySelector(".manga-entry-eyes");
  const panel = entry.querySelector(".manga-entry-panel-top");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const listeners = new AbortController();
  let opening = false;
  let frame = 0;
  let fallback = 0;

  entry.showModal();
  root.classList.add("manga-entry-open");
  root.classList.remove("manga-entry-pending");

  const finish = () => {
    clearTimeout(fallback);
    cancelAnimationFrame(frame);
    listeners.abort();
    if (entry.open) entry.close();
    root.classList.remove("manga-entry-open");
    const title = document.getElementById("hero-title");
    title?.setAttribute("tabindex", "-1");
    title?.focus({preventScroll: true});
  };

  const openPortfolio = () => {
    if (opening) return;
    opening = true;
    try {
      localStorage.setItem("niorbdev-manga-entry", "opened");
      sessionStorage.setItem("niorbdev-print-intro", "played");
    } catch {
      // The animation still works when browser storage is unavailable.
    }
    if (motion.matches) {
      finish();
      return;
    }
    entry.classList.add("is-opening");
    panel.addEventListener("transitionend", finish, {once: true, signal: listeners.signal});
    fallback = setTimeout(finish, 900);
  };

  trigger.addEventListener("click", openPortfolio, {signal: listeners.signal});
  entry.addEventListener("cancel", (event) => {
    event.preventDefault();
    openPortfolio();
  }, {signal: listeners.signal});

  const context = canvas.getContext("2d");
  if (!context) return;

  const frameWidth = 620;
  const frameHeight = 200;
  const eyeY = 106;
  const openEye = new Path2D("M-126 -36 C-93 -25 -69 -25 -37 -23 C16 -20 65 -3 102 12 C86 28 57 43 24 47 C-40 55 -98 28 -126 -36 Z");
  const upperInk = new Path2D("M-131 -51 C-102 -39 -70 -34 -34 -34 C24 -32 73 -8 105 10 L96 21 C47 0 4 -13 -39 -14 C-76 -15 -108 -25 -131 -51 Z");
  const eyebrow = new Path2D("M-121 -71 C-70 -81 -26 -69 9 -55 C37 -43 71 -24 98 -3 C49 -24 9 -42 -33 -51 C-72 -61 -97 -63 -121 -71 Z");
  let pointer = null;

  function drawEye(centerX, mirror, gazeX, gazeY) {
    context.save();
    context.translate(centerX, eyeY);
    context.scale(mirror, 1);
    context.fillStyle = "#f7f4ee";
    context.fill(eyebrow);
    context.fill(openEye);
    context.save();
    context.clip(openEye);

    const irisX = 5 + gazeX * mirror;
    const irisY = 7 + gazeY;
    const iris = context.createRadialGradient(irisX, irisY + 16, 3, irisX, irisY, 39);
    iris.addColorStop(0, "#ffd17c");
    iris.addColorStop(.55, "#e89238");
    iris.addColorStop(.86, "#774019");
    iris.addColorStop(1, "#15100e");
    context.beginPath();
    context.ellipse(irisX, irisY, 38, 48, 0, 0, Math.PI * 2);
    context.fillStyle = iris;
    context.fill();
    context.strokeStyle = "#ffdb9a85";
    context.lineWidth = 1;
    for (let index = 0; index < 24; index++) {
      const angle = index * Math.PI / 12;
      context.beginPath();
      context.moveTo(irisX + Math.cos(angle) * 24, irisY + Math.sin(angle) * 26);
      context.lineTo(irisX + Math.cos(angle) * 34, irisY + Math.sin(angle) * 42);
      context.stroke();
    }
    context.beginPath();
    context.ellipse(irisX, irisY, 17, 25, 0, 0, Math.PI * 2);
    context.fillStyle = "#100c0b";
    context.fill();
    context.beginPath();
    context.ellipse(irisX - 11, irisY - 12, 8, 4, -.4, 0, Math.PI * 2);
    context.ellipse(irisX + 11, irisY + 14, 3, 2, 0, 0, Math.PI * 2);
    context.fillStyle = "#fff9eb";
    context.fill();
    context.restore();

    context.fillStyle = "#000";
    context.fill(upperInk);
    context.strokeStyle = "#e4ded0";
    context.lineWidth = 1.5;
    context.stroke(new Path2D("M-113 -42 C-83 -34 -62 -36 -35 -33 C23 -30 69 -8 99 8"));
    context.strokeStyle = "#b9ad9e90";
    context.stroke(new Path2D("M-108 11 L-97 23 M-98 15 L-84 29 M-86 21 L-72 36 M-61 46 Q-19 61 20 53"));
    context.restore();
  }

  function draw() {
    frame = 0;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(bounds.width * ratio);
    const height = Math.round(bounds.height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.setTransform(width / frameWidth, 0, 0, height / frameHeight, 0, 0);
    context.clearRect(0, 0, frameWidth, frameHeight);
    for (const [centerX, mirror] of [[170, 1], [450, -1]]) {
      const eyeX = bounds.left + bounds.width * centerX / frameWidth;
      const centerY = bounds.top + bounds.height * eyeY / frameHeight;
      const gazeX = pointer ? 26 * Math.tanh((pointer.x - eyeX) / 220) : 0;
      const gazeY = pointer ? 13 * Math.tanh((pointer.y - centerY) / 170) : 0;
      drawEye(centerX, mirror, gazeX, gazeY);
    }
  }

  const queueDraw = () => {
    if (!opening && !frame) frame = requestAnimationFrame(draw);
  };
  entry.addEventListener("pointermove", (event) => {
    if (motion.matches || event.pointerType === "touch") return;
    pointer = {x: event.clientX, y: event.clientY};
    queueDraw();
  }, {passive: true, signal: listeners.signal});
  entry.addEventListener("pointerleave", () => {
    pointer = null;
    queueDraw();
  }, {signal: listeners.signal});
  window.addEventListener("resize", queueDraw, {signal: listeners.signal});
  draw();
})();
