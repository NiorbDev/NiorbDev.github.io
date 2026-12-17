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
      window.scrollTo({top: 0, behavior: "instant"});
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
    const eyeShape = new Path2D("M-106 -15 C-80 -35 -38 -41 -4 -32 C31 -23 66 -4 95 12 C72 28 41 35 6 32 C-42 28 -82 8 -106 -15 Z");
    const liner = new Path2D("M-122 -26 C-106 -21 -95 -29 -78 -36 C-52 -47 -21 -45 6 -36 C38 -26 70 -7 96 12 C70 1 37 -17 4 -27 C-28 -37 -58 -34 -80 -25 C-96 -19 -109 -13 -122 -26 Z");
    const eyebrow = new Path2D("M-112 -54 C-79 -65 -47 -61 -17 -49 C14 -37 41 -23 66 -11 C41 -17 13 -27 -19 -37 C-51 -47 -83 -53 -112 -54 Z");
    const lidCrease = new Path2D("M-91 9 C-65 29 -13 44 38 36 M-65 32 q5 5 10 7 M-54 36 q5 5 11 7 M-41 39 q4 4 10 6");
    const lens = new Path2D("M-133 -33 C-139 -48 -128 -52 -113 -50 C-45 -47 28 -38 86 -26 C107 -21 113 -13 106 5 L91 43 C86 58 76 65 59 64 L-77 51 C-101 49 -114 39 -120 19 Z");
    const lensGlint = new Path2D("M-120 -38 C-111 -38 -102 -37 -95 -36 C-104 -25 -111 -15 -116 -5 C-117 -17 -121 -29 -120 -38 Z");
    let pointer = null;

    function drawEye(centerX, mirror, gazeX, gazeY, openness) {
      context.save();
      context.translate(centerX, eyeY);
      context.scale(mirror, 1);
      context.fillStyle = "#e9eaeb";
      context.fill(eyebrow);
      context.strokeStyle = "#8c8580";
      context.lineWidth = 1.4;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.stroke(lidCrease);
      context.save();
      context.scale(1, openness);
      const sclera = context.createLinearGradient(0, -35, 0, 35);
      sclera.addColorStop(0, "#a8a093");
      sclera.addColorStop(.5, "#eee9dc");
      sclera.addColorStop(1, "#fffaf1");
      context.fillStyle = sclera;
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
      context.lineWidth = 2.2;
      context.stroke(lens);
      context.fillStyle = "#fff1dc36";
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
