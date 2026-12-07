"use strict";

const mix = (a, b, fraction) => a + (b - a) * fraction;

async function samplePortrait(icon) {
  const image = new Image();
  image.src = icon.path;
  await image.decode();
  const size = 40;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, size, size);
  const rgba = context.getImageData(0, 0, size, size).data;
  const [width, height] = icon.size;
  const [left, top, right, bottom] = icon.bounds;
  const scale = .84 / Math.max(right - left, bottom - top);
  const points = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const offset = 4 * (x + y * size);
      const light = (rgba[offset] + rgba[offset + 1] + rgba[offset + 2]) / 765;
      if (rgba[offset + 3] < 150 || light < .23) continue;
      points.push({
        x: ((x + .5) / size * width - (left + right) / 2) * scale,
        y: ((y + .5) / size * height - (top + bottom) / 2) * scale,
        light
      });
    }
  }
  return points.length ? points : [{ x: 0, y: 0, light: .5 }];
}

const filamentSeeds = Array.from({ length: 38 }, (_, i) => {
  const phase = i * 2.39996;
  const tilt = Math.sin(i * 1.438 + .1) * 1.36;
  return {
    phase,
    tiltCos: Math.cos(tilt),
    tiltSin: Math.sin(tilt),
    latitude: Math.sin(1.77 * i + .2) * .58,
    span: 1.05 + i % 6 * .24,
    speed: (i % 2 === 0 ? 1 : -1) * (.52 + i % 4 * .15)
  };
});

function auraPoint(orb, strand, t, seconds) {
  const wave = Math.sin(t * 15 + strand.phase - seconds * 3.7);
  const fold = Math.sin(t * 29 - strand.phase + seconds * 2.8);
  const latitude = strand.latitude + (t - .5) * .39 + .101 * wave + .04 * fold;
  const radial = Math.sqrt(Math.max(0, 1 - latitude * latitude)) * (.94 + .045 * fold);
  const longitude = strand.phase + t * strand.span + seconds * strand.speed + .13 * wave;
  const horizontal = Math.cos(longitude) * radial;
  const depth = Math.sin(longitude) * radial;
  const x = horizontal * strand.tiltCos - latitude * strand.tiltSin;
  const y = horizontal * strand.tiltSin + latitude * strand.tiltCos;
  return { x: orb.x + orb.rx * x, y: orb.y + orb.ry * y, depth,
    hue: Math.atan2(y, x) * 180 / Math.PI + 210 + seconds * 10 };
}

function auraColor(point, lightness, alpha) {
  return "hsla(" + point.hue + ",100%," + lightness + "%," + alpha + ")";
}

function drawFilament(context, orb, strand, seconds) {
  const points = [];
  for (let step = 0; step <= 25; step++) points.push(auraPoint(orb, strand, step / 25, seconds));
  const first = points[0];
  const last = points.at(-1);
  const center = points[12];
  const gradient = context.createLinearGradient(first.x, first.y, last.x, last.y);
  gradient.addColorStop(0, auraColor(first, 51, 0));
  gradient.addColorStop(.20, auraColor(points[5], 57, .68));
  gradient.addColorStop(.51, auraColor(center, 65, .86));
  gradient.addColorStop(.81, auraColor(points[20], 56, .62));
  gradient.addColorStop(1, auraColor(last, 50, 0));
  const front = (center.depth + 1) / 2;
  const pulse = .74 + .26 * Math.sin(seconds * 3.65 + strand.phase);
  context.beginPath();
  for (const point of points) context.lineTo(point.x, point.y);
  context.strokeStyle = gradient;
  context.shadowColor = auraColor(center, 58, .8);
  context.shadowBlur = 5;
  context.globalAlpha = (.12 + front * .21) * pulse;
  context.lineWidth = 2 + front * 1.6;
  context.stroke();
  context.shadowBlur = 3;
  context.globalAlpha = (.29 + front * .57) * pulse;
  context.lineWidth = .62 + front * .49;
  context.stroke();
}

function drawEnergyAura(context, width, height, result, time) {
  const seconds = (time ?? 1230) * .001;
  const ry = Math.min(result.width * .51, (result.bottom - 6) / 2);
  const orb = { x: result.x, y: result.bottom - ry - 2, rx: result.width * .665, ry };
  context.clearRect(0, 0, width, height);
  context.save();
  context.globalCompositeOperation = "lighter";
  context.lineJoin = "round";
  context.lineCap = "round";
  for (const side of [-1, 1]) {
    const x = orb.x + side * orb.rx * (.70 + .05 * Math.sin(seconds * 1.8));
    const y = orb.y + orb.ry * (.19 + .13 * Math.sin(seconds * 2.3 + side));
    const radius = orb.rx * .38;
    const point = { hue: (side === 1 ? 30 : 188) + seconds * 10 };
    const glow = context.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, auraColor(point, 61, .21));
    glow.addColorStop(.56, auraColor(point, 52, .09));
    glow.addColorStop(1, auraColor(point, 50, 0));
    context.fillStyle = glow;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  for (const strand of filamentSeeds) drawFilament(context, orb, strand, seconds);
  for (let i = 0; i < 14; i++) {
    const phase = (seconds * (.54 + i % 4 * .16) + i * .238) % 1;
    const bearing = i * 2.39996 + seconds * (.33 + i % 3 * .06);
    const spread = .72 + .20 * Math.sin(Math.PI * phase);
    const point = { x: orb.x + Math.cos(bearing) * orb.rx * spread,
      y: orb.y + Math.sin(bearing) * orb.ry * spread,
      hue: bearing * 180 / Math.PI + 210 + seconds * 10 };
    const pulse = Math.sin(Math.PI * phase) ** 3;
    const size = (1 + i % 4 * .53) * (.68 + pulse * .52);
    const angle = i * 2.2 + seconds * .46;
    const tipX = Math.cos(angle) * size;
    const tipY = Math.sin(angle) * size;
    context.globalAlpha = pulse * .92;
    context.fillStyle = auraColor(point, 72, 1);
    context.shadowColor = auraColor(point, 55, .92);
    context.shadowBlur = 5;
    context.beginPath();
    context.moveTo(point.x + tipX, point.y + tipY);
    context.lineTo(point.x - tipY * .52, point.y + tipX * .52);
    context.lineTo(point.x - tipX * .68, point.y - tipY * .68);
    context.lineTo(point.x + tipY * .27, point.y - tipX * .27);
    context.closePath();
    context.fill();
  }
  context.restore();
}

function drawCage(context, receiver, height, time) {
  const levels = [
    [.16, .49, .18], [.37, .65, .23], [.60, .82, .29], [.84, 1, .34]
  ];
  const { x, y, span } = receiver;
  const depth = height * .12;
  context.strokeStyle = "#b1dded";
  context.globalAlpha = .36;
  context.lineWidth = .75;
  for (const [level, size, tilt] of levels) {
    context.beginPath();
    context.ellipse(x, y + depth * level, span * size, depth * tilt, 0, 0, 2 * Math.PI);
    context.stroke();
  }
  for (let line = 0; line < 10; line++) {
    const angle = line * Math.PI / 5;
    context.beginPath();
    for (const [level, size, tilt] of levels) {
      context.lineTo(x + span * size * Math.cos(angle), y + depth * (level + tilt * Math.sin(angle)));
    }
    context.stroke();
  }
  if (time === null) return;
  const phase = (time / 1600) % 1;
  context.strokeStyle = "#e1f9ff";
  context.globalAlpha = .63 * Math.sin(Math.PI * phase);
  context.lineWidth = 1.4;
  context.beginPath();
  context.ellipse(x, y + depth * mix(.84, .16, phase), span * mix(1, .49, phase),
    depth * mix(.34, .18, phase), 0, 0, 2 * Math.PI);
  context.stroke();
}

function flowPoint(figure, receiver, t, laneOffset = 0) {
  const spread = (1 - t) ** 1.36;
  return [mix(receiver.x + laneOffset * t, figure.x, spread), mix(figure.y, receiver.y, t)];
}

function drawStream(context, figure, receiver, { points, color }, side, time) {
  const laneOffset = side * 3;
  context.strokeStyle = color;
  context.globalAlpha = .39;
  context.lineWidth = .85;
  context.setLineDash([3, 5]);
  context.beginPath();
  for (let step = 0; step <= 24; step++) {
    const [x, y] = flowPoint(figure, receiver, step / 24, laneOffset);
    context.lineTo(x, y);
  }
  context.stroke();
  context.setLineDash([]);
  if (time === null) return;
  context.fillStyle = color;
  context.shadowColor = color;
  context.shadowBlur = 4;
  for (let i = 0; i < 34; i++) {
    const t = (time / (1490 + (i % 7) * 51) + i / 34) % 1;
    const point = points[(i * 31) % points.length];
    const falloff = (1 - t) ** 3;
    const radius = (1 + (i % 5) * .22) * (.75 + .35 * point.light);
    const [pathX, pathY] = flowPoint(figure, receiver, t, laneOffset);
    const wander = Math.sin(i * 2.39 + t * 12) * Math.sin(Math.PI * t) * 3.6;
    const x = pathX + point.x * figure.width * falloff + wander;
    const y = Math.max(receiver.y, pathY + point.y * figure.width * falloff);
    context.globalAlpha = Math.min(1, t * 9, (1 - t) * 11) * (.74 + (i % 3) / 10);
    context.beginPath();
    context.arc(x, y, radius, 0, 2 * Math.PI);
    context.fill();
  }
  context.shadowBlur = 0;
}

function mountParticleEffect(canvas, aura, resultIcon, sources) {
  const stage = canvas.parentElement;
  const actors = Array.from(stage.querySelectorAll(".fusion-actor"));
  const context = canvas.getContext("2d");
  const auraContext = aura.getContext("2d");
  let frame = 0;
  let geometry;
  let auraFrame;

  function draw(time = null) {
    const { width, height, figures, receiver, result } = geometry;
    const auraStep = time === null ? -1 : Math.floor(time / 33);
    if (auraStep !== auraFrame) {
      drawEnergyAura(auraContext, width, height, result, time);
      auraFrame = auraStep;
    }
    context.clearRect(0, 0, width, height);
    context.globalAlpha = 1;
    // The colored streams and wireframe share a hard ceiling below the result's silhouette.
    context.save();
    context.beginPath();
    context.rect(0, receiver.y - 1, width, height - receiver.y + 1);
    context.clip();
    drawCage(context, receiver, height, time);
    for (const [index, source] of sources.entries()) {
      drawStream(context, figures[index], receiver, source, index * 2 - 1, time);
    }
    context.restore();
  }

  function resize() {
    const width = Math.max(1, stage.clientWidth);
    const height = Math.max(1, stage.clientHeight);
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    aura.width = canvas.width;
    aura.height = canvas.height;
    auraFrame = undefined;
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    auraContext.setTransform(aura.width / width, 0, 0, aura.height / height, 0, 0);
    const origin = canvas.getBoundingClientRect();
    const figures = actors.map((actor) => {
      const rect = actor.getBoundingClientRect();
      return { x: rect.left - origin.left + rect.width / 2, y: rect.top - origin.top + rect.height / 2, width: rect.width };
    });
    const result = figures[2];
    const [left, top, right, bottom] = resultIcon.bounds;
    result.bottom = result.y + .42 * result.width * (bottom - top) / Math.max(right - left, bottom - top);
    const receiver = { x: result.x, y: result.bottom + Math.max(5, width * .014), span: width * .173 };
    geometry = { width, height, figures, receiver, result };
    draw();
  }

  function tick(now) {
    draw(now);
    frame = requestAnimationFrame(tick);
  }

  function setRunning(running) {
    if (running === Boolean(frame)) return;
    stage.toggleAttribute("data-playing", running);
    if (running) {
      frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      draw();
    }
  }

  new ResizeObserver(resize).observe(stage);
  resize();
  return setRunning;
}
