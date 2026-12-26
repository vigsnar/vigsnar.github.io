// Background: phase portrait of a pendulum, x' = y, y' = -sin(x).
// Every orbit is drawn in full and colored by its energy; bright pulses
// travel along the orbits at the speed of the actual flow.
(() => {
  const DT = 0.02;          // time step between orbit samples
  const SPEED = 0.22;       // simulated seconds per real second
  const ORBIT_ALPHA = 0.22; // brightness of the full orbits
  const PULSE_ALPHA = 0.65; // brightness at the head of a pulse
  const TRAIL = 70, PARTS = 10; // pulse length in samples, and fade steps
  const TURN = 2 * Math.PI;

  const canvas = document.getElementById('background');
  const button = document.getElementById('motion');
  const ctx = canvas.getContext('2d');
  const still = document.createElement('canvas');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let w, h, ratio, scale, cells, frame = 0, last = 0, time = 0;

  // One period of the orbit through (x, y), sampled uniformly in time (RK4).
  // `shift` is how far x advances per period: 0 for swinging orbits.
  function orbit(x, y, shift) {
    const points = [];
    let turned = 0;
    while (turned < TURN && points.length < 5000) {
      points.push([x, y]);
      const k1 = [y, -Math.sin(x)];
      const k2 = [y + k1[1] * DT / 2, -Math.sin(x + k1[0] * DT / 2)];
      const k3 = [y + k2[1] * DT / 2, -Math.sin(x + k2[0] * DT / 2)];
      const k4 = [y + k3[1] * DT, -Math.sin(x + k3[0] * DT)];
      const nx = x + (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]) * DT / 6;
      const ny = y + (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]) * DT / 6;
      turned += shift ? Math.abs(nx - x)
        : Math.abs(Math.atan2(x * ny - y * nx, x * nx + y * ny));
      x = nx; y = ny;
    }
    const energy = points[0][1] ** 2 / 2 - Math.cos(points[0][0]);
    const hue = 165 + 175 * Math.min(1, (energy + 1) / 5.4); // teal to pink
    return { points, shift, color: `hsl(${hue} 85% 66%)`, phase: Math.random() };
  }

  const orbits = [
    ...[0.2, 0.42, 0.64, 0.86, 1.08, 1.3, 1.52, 1.74, 1.96, 2.18, 2.4, 2.6, 2.78, 2.94].map(a => orbit(a, 0, 0)),
    ...[0.25, 0.5, 0.75, 1, 1.22, 1.44, 1.66, 1.88, 2.1, 2.32, 2.54, 2.76].flatMap(v =>
      [orbit(-Math.PI, v, TURN), orbit(Math.PI, -v, -TURN)])
  ];

  // Add the point at fractional sample u, in the given cell, to the path.
  function lineTo(c, o, u, cell) {
    const n = o.points.length, i = Math.floor(u), f = u - i;
    const at = j => {
      const lap = Math.floor(j / n), p = o.points[j - lap * n];
      return [p[0] + lap * o.shift, p[1]];
    };
    const a = at(i), b = at(i + 1);
    c.lineTo(w / 2 + (a[0] + (b[0] - a[0]) * f + cell * TURN) * scale,
             h / 2 - (a[1] + (b[1] - a[1]) * f) * scale);
  }

  function drawOrbits() {
    still.width = canvas.width; still.height = canvas.height;
    const c = still.getContext('2d');
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.lineWidth = 1.3;
    c.globalAlpha = ORBIT_ALPHA;
    for (const o of orbits) {
      c.strokeStyle = o.color;
      for (let cell = -cells; cell <= cells; cell++) {
        c.beginPath();
        for (let u = 0; u <= o.points.length; u += 2) lineTo(c, o, u, cell);
        lineTo(c, o, o.points.length, cell);
        c.stroke();
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(still, 0, 0, w, h);
    const size = TRAIL / PARTS;
    for (const o of orbits) {
      const n = o.points.length;
      ctx.strokeStyle = o.color;
      for (let cell = -cells; cell <= cells; cell++) {
        // Neighboring swinging orbits are offset so they don't move in step
        const drift = o.shift ? 0 : cell * 0.3;
        const head = ((time / DT / n + o.phase + drift) % 1 + 1) % 1 * n;
        for (let k = 0; k < PARTS; k++) {
          ctx.globalAlpha = PULSE_ALPHA * ((k + 1) / PARTS) ** 2;
          ctx.beginPath();
          for (let j = 0; j <= 3; j++)
            lineTo(ctx, o, head - TRAIL + (k + j / 3) * size, cell);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function resize() {
    if (innerWidth === w && innerHeight === h) return;
    ratio = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * ratio; canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineWidth = 2;
    scale = Math.max(h / 6, w / 14);
    cells = Math.ceil(w / 2 / scale / TURN);
    drawOrbits();
    draw();
  }

  function tick(now) {
    time += Math.min((now - last) / 1000, 0.05) * SPEED;
    last = now;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function setMoving(on) {
    cancelAnimationFrame(frame);
    frame = 0;
    if (on) { last = performance.now(); frame = requestAnimationFrame(tick); }
    button.textContent = on ? 'Pause background' : 'Play background';
  }

  addEventListener('resize', resize);
  reduced.addEventListener('change', () => setMoving(!reduced.matches));
  button.addEventListener('click', () => setMoving(!frame));
  button.hidden = false;
  resize();
  setMoving(!reduced.matches);
})();
