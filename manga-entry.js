(() => {
  const root = document.documentElement;
  const entry = document.querySelector(".manga-entry");
  const shouldOpen = root.classList.contains("manga-entry-pending");
  if (typeof entry?.showModal !== "function") {
    root.classList.remove("manga-entry-pending");
    return;
  }

  function showEntry() {
    if (entry.open) return;
    const trigger = entry.querySelector(".manga-entry-trigger");
    const canvas = entry.querySelector(".manga-entry-eyes");
    const panel = entry.querySelector(".manga-entry-panel-top");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const listeners = new AbortController();
    let opening = false;
    let frame = 0;
    let fallback = 0;
    let blinkTimer = 0;
    let blinkStart = null;

    entry.classList.remove("is-opening");
    entry.showModal();
    root.classList.add("manga-entry-open");
    root.classList.remove("manga-entry-pending");

    const finish = () => {
      clearTimeout(fallback);
      clearTimeout(blinkTimer);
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
      clearTimeout(blinkTimer);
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
    const eyeShape = new Path2D("M-111 -14 C-80 -38 -40 -44 -2 -36 C43 -28 76 -6 102 12 C79 31 43 40 5 38 C-45 38 -85 16 -111 -14 Z");
    const liner = new Path2D("M-143 -58 C-119 -43 -102 -41 -82 -47 C-44 -56 -12 -49 22 -39 C64 -26 86 -4 103 13 C64 -9 25 -25 -5 -28 C-49 -35 -83 -31 -110 -13 C-120 -41 -133 -50 -143 -58 Z");
    const eyebrow = new Path2D("M-112 -70 C-75 -89 -25 -85 11 -71 C44 -60 69 -41 82 -28 C47 -47 16 -60 -14 -65 C-50 -72 -80 -73 -112 -70 Z");
    const lidCrease = new Path2D("M-93 -55 C-51 -74 9 -61 52 -33 M-89 27 C-53 50 4 55 47 44 M-83 34 l10 10 M-74 37 l10 11 M-64 41 l11 10 M-52 45 l9 9");
    const outerLashes = new Path2D("M-119 -30 Q-138 -31 -147 -49 Q-133 -38 -117 -42 Z M-108 -36 Q-123 -44 -128 -64 Q-119 -50 -99 -47 Z M-93 -41 Q-105 -51 -105 -65 Q-98 -54 -83 -48 Z M-79 -44 Q-86 -55 -83 -65 Q-78 -55 -69 -48 Z M-103 5 Q-110 17 -120 17 Q-109 9 -111 -1 Z");
    let pointer = null;

    function drawEye(centerX, mirror, gazeX, gazeY, openness) {
      context.save();
      context.translate(centerX, eyeY);
      context.scale(mirror, 1);
      context.fillStyle = "#dfded8";
      context.fill(eyebrow);
      context.strokeStyle = "#aeada7";
      context.lineWidth = 1.4;
      context.stroke(lidCrease);
      context.scale(1, openness);
      context.fillStyle = "#f7f6f2";
      context.fill(eyeShape);
      context.save();
      context.clip(eyeShape);

      const irisX = 2 + gazeX * mirror;
      const irisY = 2 + gazeY;
      const iris = context.createRadialGradient(irisX, irisY + 12, 3, irisX, irisY, 31);
      iris.addColorStop(0, "#d8d6cf");
      iris.addColorStop(.57, "#85847e");
      iris.addColorStop(.9, "#41403c");
      iris.addColorStop(1, "#151514");
      context.beginPath();
      context.ellipse(irisX, irisY, 29, 35, 0, 0, Math.PI * 2);
      context.fillStyle = iris;
      context.fill();
      context.strokeStyle = "#242423ad";
      context.lineWidth = 1;
      for (let index = 0; index < 24; index++) {
        const angle = index * Math.PI / 12;
        context.beginPath();
        context.moveTo(irisX + Math.cos(angle) * (17 + index % 4), irisY + Math.sin(angle) * 19);
        context.lineTo(irisX + Math.cos(angle) * 27, irisY + Math.sin(angle) * 32);
        context.stroke();
      }
      context.beginPath();
      context.ellipse(irisX, irisY, 12, 16, 0, 0, Math.PI * 2);
      context.fillStyle = "#111";
      context.fill();
      context.beginPath();
      context.ellipse(irisX - 9, irisY - 10, 5, 2.5, -.4, 0, Math.PI * 2);
      context.fillStyle = "#faf9f5";
      context.fill();
      context.fillStyle = "#0002";
      context.fillRect(-145, -55, 250, 47);
      context.restore();

      context.fillStyle = "#000";
      context.fill(liner);
      context.strokeStyle = "#dedcd5";
      context.lineWidth = 2;
      context.stroke(liner);
      context.fillStyle = "#e8e6df";
      context.fill(outerLashes);
      context.restore();
    }

    function draw(now = performance.now()) {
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
      const blinkProgress = blinkStart === null ? 1 : Math.min((now - blinkStart) / 190, 1);
      const openness = motion.matches ? 1 : 1 - .92 * Math.sin(Math.PI * blinkProgress) ** 2;
      for (const [centerX, mirror] of [[170, 1], [450, -1]]) {
        const eyeX = bounds.left + bounds.width * centerX / frameWidth;
        const centerY = bounds.top + bounds.height * eyeY / frameHeight;
        const gazeX = pointer ? 26 * Math.tanh((pointer.x - eyeX) / 220) : 0;
        const gazeY = pointer ? 13 * Math.tanh((pointer.y - centerY) / 170) : 0;
        drawEye(centerX, mirror, gazeX, gazeY, openness);
      }
      if (blinkProgress < 1) queueDraw();
      else blinkStart = null;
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
    const scheduleBlink = (delay) => {
      blinkTimer = setTimeout(() => {
        if (opening) return;
        if (!motion.matches && !document.hidden) {
          blinkStart = performance.now();
          queueDraw();
        }
        scheduleBlink(3100 + Math.random() * 2300);
      }, delay);
    };
    scheduleBlink(1700);
    draw();
  }

  if (shouldOpen) showEntry();
  else root.classList.remove("manga-entry-pending");
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && window.scrollY < 80 && (!location.hash || location.hash === "#inicio")) {
      showEntry();
    }
  });
})();
