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
    // Hero X's narrow stare and angular glasses, drawn for the interactive cutaway.
    const eyeShape = new Path2D("M-105 -19 C-71 -26 -41 -27 -14 -22 L40 -10 L96 12 C68 26 44 30 12 28 C-35 26 -77 9 -105 -19 Z");
    const liner = new Path2D("M-117 -25 L-73 -34 L-35 -32 L-9 -28 L42 -14 L100 11 L95 16 L36 -4 L-15 -15 L-60 -18 L-108 -15 Z");
    const eyebrow = new Path2D("M-116 -52 L-75 -52 L-25 -43 L30 -24 L79 -5 L59 -3 L17 -15 L-34 -30 L-74 -39 L-108 -42 Z");
    const lidCrease = new Path2D("M-92 12 C-57 33 -5 42 39 34 M-60 34 l11 8 M-48 38 l10 7 M-36 41 l9 5");
    const lens = new Path2D("M-134 -40 Q-137 -47 -125 -46 L91 -23 Q108 -21 104 -8 L90 44 Q87 59 71 63 L-82 52 Q-106 50 -116 29 Z");
    const lensGlint = new Path2D("M-120 -35 L-89 -31 L-111 7 Z M-96 -32 L-88 -31 L-108 16 L-112 11 Z");
    let pointer = null;

    function drawEye(centerX, mirror, gazeX, gazeY, openness) {
      context.save();
      context.translate(centerX, eyeY);
      context.scale(mirror, 1);
      context.fillStyle = "#e9eaeb";
      context.fill(eyebrow);
      context.strokeStyle = "#8c8580";
      context.lineWidth = 1.4;
      context.stroke(lidCrease);
      context.save();
      context.scale(1, openness);
      context.fillStyle = "#f7f6f2";
      context.fill(eyeShape);
      context.save();
      context.clip(eyeShape);

      const irisX = 2 + gazeX * mirror;
      const irisY = 2 + gazeY;
      const iris = context.createRadialGradient(irisX, irisY + 12, 3, irisX, irisY, 31);
      iris.addColorStop(0, "#ffae56");
      iris.addColorStop(.57, "#e97626");
      iris.addColorStop(.9, "#76371e");
      iris.addColorStop(1, "#201715");
      context.beginPath();
      context.ellipse(irisX, irisY, 29, 35, 0, 0, Math.PI * 2);
      context.fillStyle = iris;
      context.fill();
      context.strokeStyle = "#73351ba8";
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
      context.fillStyle = "#ff7b24";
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
      context.restore();

      const tint = context.createLinearGradient(0, -48, 0, 64);
      tint.addColorStop(0, "#d88c424f");
      tint.addColorStop(1, "#d88c420d");
      context.fillStyle = tint;
      context.fill(lens);
      context.strokeStyle = "#e1aa6b";
      context.lineWidth = 2.8;
      context.stroke(lens);
      context.fillStyle = "#fff1dc50";
      context.fill(lensGlint);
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
      context.strokeStyle = "#e1aa6b";
      context.lineWidth = 3;
      context.stroke(new Path2D("M271 92 C294 84 326 84 349 92"));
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
})();
