(() => {
  const covers = document.querySelectorAll("[data-project-cover]");
  if (!covers.length) return;

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  let renderer;
  let activeCover;
  let geometry;
  let fit;
  let frame = 0;
  let previousTime = 0;
  let strength = 0;
  let hovering = false;
  let x = 0;
  let y = 0;
  let targetX = 0;
  let targetY = 0;

  function createRenderer() {
    const gl = canvas.getContext("webgl", {antialias: false, depth: false});
    if (!gl) return null;

    const sources = [
      [gl.VERTEX_SHADER, `
        attribute vec2 position;
        varying vec2 uv;
        void main() {
          gl_Position = vec4(position, 0.0, 1.0);
          uv = position * vec2(.5, -.5) + .5;
        }`],
      [gl.FRAGMENT_SHADER, `
        precision mediump float;
        varying vec2 uv;
        uniform sampler2D coverImage;
        uniform vec2 size;
        uniform vec2 pointer;
        uniform vec2 fit;
        uniform float strength;
        void main() {
          vec2 coverUV = (uv - .5) * fit + .5;
          vec2 edge = min(coverUV, 1.0 - coverUV);
          if (min(edge.x, edge.y) < 0.0) {
            gl_FragColor = vec4(0.0);
            return;
          }
          vec2 delta = uv * size - pointer;
          float radius = clamp(min(size.x, size.y) * .58, 72.0, 130.0);
          float distanceToPointer = length(delta / radius);
          float influence = 1.0 - smoothstep(0.0, 1.0, distanceToPointer);
          float anchored = smoothstep(0.0, .07, min(edge.x, edge.y));
          vec2 flex = (delta * .23 + vec2(2.0, 7.0)) * influence * strength * anchored;
          vec4 ink = texture2D(coverImage, clamp(coverUV - flex / size * fit, 0.0, 1.0));
          float paperShade = clamp(delta.y / radius, -1.0, 1.0) * influence * strength * .12;
          gl_FragColor = vec4(ink.rgb * (1.0 + paperShade), ink.a);
        }`]
    ];
    const program = gl.createProgram();
    if (!program) return null;
    const shaders = sources.map(([type, source]) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      return shader;
    });
    gl.linkProgram(program);
    shaders.forEach(shader => { if (shader) gl.deleteShader(shader); });
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program, "coverImage"), 0);
    const uniforms = Object.fromEntries(
      ["size", "pointer", "fit", "strength"].map(name => [name, gl.getUniformLocation(program, name)])
    );
    return {gl, uniforms};
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
    strength = 0;
    hovering = false;
    activeCover?.classList.remove("is-warping");
    activeCover = null;
    canvas.remove();
  }

  function render(now) {
    frame = 0;
    if (!activeCover || motion.matches || !activeCover.getClientRects().length) {
      reset();
      return;
    }

    const gain = 1 - Math.exp(-Math.min(now - (previousTime || now - 16), 40) / 65);
    previousTime = now;
    strength += ((hovering ? 1 : 0) - strength) * gain;
    x += (targetX - x) * gain;
    y += (targetY - y) * gain;
    if (!hovering && strength < .012) {
      reset();
      return;
    }

    const {gl, uniforms} = renderer;
    gl.uniform2f(uniforms.size, geometry.width, geometry.height);
    gl.uniform2f(uniforms.pointer, x, y);
    gl.uniform2f(uniforms.fit, ...fit);
    gl.uniform1f(uniforms.strength, strength);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (hovering && 1 - strength < .012 && Math.hypot(targetX - x, targetY - y) < .3) {
      previousTime = 0;
      return;
    }
    frame = requestAnimationFrame(render);
  }

  function move(event, cover) {
    if (event.pointerType === "touch" || motion.matches) return;
    const image = cover.querySelector("img");
    if (!image.complete || !image.naturalWidth) return;
    const bounds = image.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    targetX = event.clientX - bounds.left;
    targetY = event.clientY - bounds.top;

    if (activeCover !== cover) {
      reset();
      if (renderer === undefined) renderer = createRenderer();
      if (!renderer || renderer.gl.isContextLost()) return;
      const {gl} = renderer;
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(bounds.width * ratio);
      canvas.height = Math.round(bounds.height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      const scale = (cover.dataset.fit === "contain" ? Math.min : Math.max)(
        bounds.width / image.naturalWidth, bounds.height / image.naturalHeight
      );
      fit = [bounds.width / (image.naturalWidth * scale), bounds.height / (image.naturalHeight * scale)];
      geometry = bounds;
      activeCover = cover;
      x = targetX;
      y = targetY;
      cover.append(canvas);
      cover.classList.add("is-warping");
    }
    hovering = true;
    if (!frame) frame = requestAnimationFrame(render);
  }

  for (const cover of covers) {
    cover.addEventListener("pointermove", event => move(event, cover), {passive: true});
    for (const type of ["pointerleave", "pointercancel"]) {
      cover.addEventListener(type, () => {
        if (cover !== activeCover) return;
        hovering = false;
        if (!frame) frame = requestAnimationFrame(render);
      });
    }
  }
  canvas.addEventListener("webglcontextlost", reset);
  window.addEventListener("resize", reset, {passive: true});
  motion.addEventListener("change", reset);
})();
