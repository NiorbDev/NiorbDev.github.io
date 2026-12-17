(() => {
  // Shatters the decorative background of a project card under a mouse cursor.
  // The SVG art stays as the static version (touch, reduced motion, no JS);
  // on hover it is rasterized once per size into a canvas that breaks apart
  // and reassembles. The copy layer sits above and never moves.
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("2d");
  const source = document.createElement("canvas");
  const sourceContext = source.getContext("2d");
  if (!context || !sourceContext || !window.XMLSerializer || !window.URL?.createObjectURL) return;

  const rasterCache = new WeakMap();
  let activeArt = null;
  let ready = false;
  let token = 0;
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
    ready = false;
    token++;
    activeArt?.classList.remove("is-shattering");
    activeArt = null;
    canvas.remove();
  }

  function rasterize(art) {
    const key = `${width}x${height}@${density}`;
    const cached = rasterCache.get(art);
    if (cached?.key === key) return cached.promise;

    const clone = art.querySelector("svg").cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", Math.round(width * density));
    clone.setAttribute("height", Math.round(height * density));
    const blob = new Blob([new XMLSerializer().serializeToString(clone)], {type: "image/svg+xml"});
    const url = URL.createObjectURL(blob);
    const promise = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
      image.onerror = () => { URL.revokeObjectURL(url); rasterCache.delete(art); reject(); };
      image.src = url;
    });
    rasterCache.set(art, {key, promise});
    return promise;
  }

  function buildTiles() {
    const step = Math.max(14, Math.round(Math.min(width, height) / 12));
    tiles = [];
    for (let row = 0; row < height / step; row++) {
      const y = row * step;
      for (let x = row % 2 ? -step * .5 : 0; x < width; x += step) {
        const left = Math.max(0, x);
        const right = Math.min(width, x + step);
        tiles.push({
          x: left, y, width: right - left, height: Math.min(step, height - y),
          noise: Math.sin(x * 13.7 + y * 27.1 + 1) * .5 + .5,
          damage: 0, dx: 0, dy: 0
        });
      }
    }
  }

  function activate(art) {
    reset();
    const bounds = art.getBoundingClientRect();
    if (bounds.width < 2 || bounds.height < 2) return;
    activeArt = art;
    width = bounds.width;
    height = bounds.height;
    density = Math.min(devicePixelRatio || 1, 1.5);
    const current = token;
    rasterize(art).then((image) => {
      if (current !== token || activeArt !== art) return;
      canvas.width = source.width = Math.round(width * density);
      canvas.height = source.height = Math.round(height * density);
      sourceContext.clearRect(0, 0, source.width, source.height);
      sourceContext.drawImage(image, 0, 0, source.width, source.height);
      buildTiles();
      art.append(canvas);
      context.setTransform(density, 0, 0, density, 0, 0);
      context.clearRect(0, 0, width, height);
      context.drawImage(source, 0, 0, width, height);
      art.classList.add("is-shattering");
      ready = true;
      if (!frame) frame = requestAnimationFrame(render);
    }, () => {
      if (current === token) reset();
    });
  }

  function render(now) {
    frame = 0;
    if (!ready) return;
    if (!activeArt?.getClientRects().length || motion.matches) {
      reset();
      return;
    }

    const dt = Math.min(now - (lastTime || now - 16), 42);
    lastTime = now;
    const radius = Math.min(170, Math.max(80, Math.min(width, height) * .42));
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
      const response = target > tile.damage ? 52 : 220;
      tile.damage += (target - tile.damage) * (1 - Math.exp(-dt / response));
      if (Math.abs(target - tile.damage) > .012) moving = true;
      if (tile.damage > .025) broken.push(tile);
    }

    // Fully recomposed and the cursor is gone: hand back to the static SVG.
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

  for (const card of document.querySelectorAll("[data-project-shatter]")) {
    const art = card.querySelector("[data-project-art]");
    if (!art?.querySelector("svg")) continue;
    // Listening on the card (not the art) keeps the effect alive over the copy.
    card.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch" || motion.matches) return;
      if (activeArt !== art) activate(art);
      if (activeArt !== art) return;
      const bounds = art.getBoundingClientRect();
      cursor = {x: event.clientX - bounds.left, y: event.clientY - bounds.top};
      if (ready && !frame) frame = requestAnimationFrame(render);
    }, {passive: true});
    for (const type of ["pointerleave", "pointercancel"]) {
      card.addEventListener(type, () => {
        if (art !== activeArt) return;
        cursor = null;
        if (!ready) reset();
        else if (!frame) frame = requestAnimationFrame(render);
      });
    }
  }
  window.addEventListener("resize", reset, {passive: true});
  motion.addEventListener("change", reset);
})();
