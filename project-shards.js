(() => {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("2d");
  const source = document.createElement("canvas");
  const sourceContext = source.getContext("2d");
  if (!context || !sourceContext) return;

  let activeCover;
  let tiles = [];
  let width = 0;
  let height = 0;
  let density = 1;
  let frame = 0;
  let lastTime = 0;
  let cursor = null;

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    cursor = null;
    activeCover?.classList.remove("is-shattering");
    activeCover = null;
    canvas.remove();
  }

  function mount(cover, image, bounds) {
    reset();
    width = bounds.width;
    height = bounds.height;
    density = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = source.width = Math.round(width * density);
    canvas.height = source.height = Math.round(height * density);
    const scale = Math.max(source.width / image.naturalWidth, source.height / image.naturalHeight);
    const imageWidth = image.naturalWidth * scale;
    const imageHeight = image.naturalHeight * scale;
    sourceContext.drawImage(image, (source.width - imageWidth) / 2, (source.height - imageHeight) / 2, imageWidth, imageHeight);

    const step = Math.max(12, Math.round(Math.min(width, height) / 13));
    tiles = [];
    for (let row = 0; row < height / step; row++) {
      const y = row * step;
      for (let x = row % 2 ? -step * .5 : 0; x < width; x += step) {
        const left = Math.max(0, x);
        const right = Math.min(width, x + step);
        const noise = Math.sin(x * 13.7 + y * 27.1 + 1) * .5 + .5;
        tiles.push({
          x: left, y, width: right - left, height: Math.min(step, height - y),
          noise, damage: 0, dx: 0, dy: 0
        });
      }
    }

    activeCover = cover;
    cover.append(canvas);
    context.setTransform(density, 0, 0, density, 0, 0);
    context.drawImage(source, 0, 0, width, height);
    cover.classList.add("is-shattering");
  }

  function render(now) {
    frame = 0;
    if (!activeCover?.getClientRects().length || motion.matches) {
      reset();
      return;
    }

    const dt = Math.min(now - (lastTime || now - 16), 42);
    lastTime = now;
    const radius = Math.min(155, Math.max(70, Math.min(width, height) * .55));
    const broken = [];
    let moving = false;
    for (const tile of tiles) {
      let target = 0;
      if (cursor) {
        const dx = tile.x + tile.width / 2 - cursor.x;
        const dy = tile.y + tile.height / 2 - cursor.y;
        const distance = Math.hypot(dx, dy);
        target = Math.min(1, Math.max(0, (1 - distance / radius) * 1.8));
        if (target > tile.damage && distance) {
          const shove = 27 + tile.noise * 40;
          tile.dx = dx / distance * shove;
          tile.dy = dy / distance * shove - 14;
        }
      }
      const response = target > tile.damage ? 52 : 200;
      tile.damage += (target - tile.damage) * (1 - Math.exp(-dt / response));
      if (Math.abs(target - tile.damage) > .012) moving = true;
      if (tile.damage > .025) broken.push(tile);
    }

    if (!cursor && !broken.length) {
      reset();
      return;
    }

    context.clearRect(0, 0, width, height);
    context.drawImage(source, 0, 0, width, height);
    context.globalCompositeOperation = "destination-out";
    for (const tile of broken) {
      context.globalAlpha = Math.min(1, tile.damage * 1.8);
      context.fillRect(tile.x, tile.y, tile.width, tile.height);
    }
    context.globalCompositeOperation = "source-over";
    for (const tile of broken) {
      const damage = tile.damage;
      const scale = 1 - damage * (.35 + tile.noise * .35);
      context.save();
      context.globalAlpha = 1 - damage * (.44 + tile.noise * .4);
      context.translate(tile.x + tile.width / 2 + tile.dx * damage, tile.y + tile.height / 2 + tile.dy * damage);
      context.rotate((tile.noise - .5) * damage * 2.2);
      context.scale(scale, scale);
      context.drawImage(source,
        tile.x / width * source.width, tile.y / height * source.height,
        tile.width / width * source.width, tile.height / height * source.height,
        -tile.width / 2, -tile.height / 2, tile.width, tile.height);
      context.restore();
    }
    context.globalAlpha = 1;
    if (moving) frame = requestAnimationFrame(render);
    else lastTime = 0;
  }

  for (const cover of document.querySelectorAll("[data-project-cover]")) {
    const image = cover.querySelector("img");
    cover.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch" || motion.matches || !image.naturalWidth) return;
      const bounds = image.getBoundingClientRect();
      if (bounds.width < 2 || bounds.height < 2) return;
      if (activeCover !== cover) mount(cover, image, bounds);
      cursor = {x: event.clientX - bounds.left, y: event.clientY - bounds.top};
      if (!frame) frame = requestAnimationFrame(render);
    }, {passive: true});
    for (const type of ["pointerleave", "pointercancel"]) {
      cover.addEventListener(type, () => {
        if (cover !== activeCover) return;
        cursor = null;
        if (!frame) frame = requestAnimationFrame(render);
      });
    }
  }
  window.addEventListener("resize", reset, {passive: true});
  motion.addEventListener("change", reset);
})();
