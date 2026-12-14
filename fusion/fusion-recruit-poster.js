(() => {
  "use strict";

  const width = 1080;
  const bannerOffset = 126;
  const meetingExtra = 36;
  const height = 1350 + bannerOffset + meetingExtra;
  const font = '"Hiragino Sans","Yu Gothic UI",Meiryo,system-ui,sans-serif';
  const white = "#f3fbff";
  const muted = "#aec4d7";
  const aqua = "#7aeeed";
  const peach = "#ffbea4";

  function tint(hex, opacity) {
    const rgb = Number.parseInt(hex.slice(1), 16);
    return "rgba(" + [(rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255, opacity].join(",") + ")";
  }

  function label(value, fallback = "") {
    return typeof value === "string" ? value.replace(/\s+/g, " ").trim() || fallback : fallback;
  }

  function write(ctx, value, x, y, options) {
    const { maxWidth, size, minSize = Math.floor(size * .72), fill = white,
      align = "left", baseline = "middle", weight = 700 } = options;
    if (!value) return;
    let fittingSize = size;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.font = weight + " " + fittingSize + "px " + font;
    let metrics = ctx.measureText(value);
    while (fittingSize > minSize &&
      Math.max(metrics.width, metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight) > maxWidth) {
      fittingSize -= 1;
      ctx.font = weight + " " + fittingSize + "px " + font;
      metrics = ctx.measureText(value);
    }
    ctx.fillStyle = fill;
    ctx.fillText(value, x, y, maxWidth);
  }

  function panel(ctx, x, y, w, h, radius, fill, edge) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function rule(ctx, x1, y1, x2, y2, fill, thickness = 1) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = fill;
    ctx.lineWidth = thickness;
    ctx.stroke();
  }

  function diamond(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * .74, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * .74, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function shine(ctx, x, y, radius, color, opacity) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, tint(color, opacity));
    glow.addColorStop(1, tint(color, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function drawPortrait(ctx, portrait, cx, cy, maxWidth, maxHeight) {
    if (!portrait?.image) return;
    const { image, icon } = portrait;
    const naturalWidth = image.naturalWidth;
    const naturalHeight = image.naturalHeight;
    if (!naturalWidth || !naturalHeight) return;
    const [baseWidth, baseHeight] = icon?.size || [naturalWidth, naturalHeight];
    const [left, top, right, bottom] = icon?.bounds || [0, 0, baseWidth, baseHeight];
    const xRatio = naturalWidth / baseWidth;
    const yRatio = naturalHeight / baseHeight;
    const subjectWidth = (right - left) * xRatio;
    const subjectHeight = (bottom - top) * yRatio;
    if (!(subjectWidth > 0 && subjectHeight > 0)) return;
    const scale = Math.min(maxWidth / subjectWidth, maxHeight / subjectHeight);
    const x = cx - (left + right) * xRatio * scale / 2;
    const y = cy - (top + bottom) * yRatio * scale / 2;
    // The bounds position the subject. Drawing the entire original retains its alpha and glow.
    ctx.drawImage(image, x, y, naturalWidth * scale, naturalHeight * scale);
  }

  function background(ctx, accent) {
    const sky = ctx.createLinearGradient(0, 0, width, height);
    sky.addColorStop(0, "#081729");
    sky.addColorStop(.46, "#122039");
    sky.addColorStop(1, "#08111d");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    shine(ctx, 930, 98, 540, accent, .16);
    shine(ctx, 64, 960, 650, aqua, .08);

    panel(ctx, 30, 29, 1020, height - 58, 35, null, tint(aqua, .26));
    rule(ctx, 65, 29, 264, 29, tint(aqua, .85), 3);
    rule(ctx, 815, height - 29, 1015, height - 29, tint(accent, .7), 3);
  }

  function recruitBanner(ctx, art) {
    const x = 64;
    const y = 54;
    const w = 952;
    const h = 142;
    ctx.save();
    panel(ctx, x, y, w, h, 25, "#101d35");
    ctx.clip();
    if (art?.naturalWidth) {
      const scale = Math.max(w / art.naturalWidth, h / art.naturalHeight);
      const sourceWidth = w / scale;
      const sourceHeight = h / scale;
      ctx.drawImage(art, (art.naturalWidth - sourceWidth) / 2, (art.naturalHeight - sourceHeight) / 2,
        sourceWidth, sourceHeight, x, y, w, h);
    }
    write(ctx, "儀式募集", 540, 125, { maxWidth: 660, size: 88, align: "center", weight: 900 });
    ctx.restore();
    panel(ctx, x, y, w, h, 25, null, tint(aqua, .6));
  }

  function header(ctx, recipe, accent) {
    write(ctx, label(recipe.jp, "儀式"), 540, 145,
      { maxWidth: 912, size: 64, minSize: 42, align: "center", weight: 850 });
    write(ctx, label(recipe.en), 540, 200,
      { maxWidth: 520, size: 28, align: "center", fill: muted, weight: 650 });
    write(ctx, label(recipe.place, "集合場所は相談"), 996, 200,
      { maxWidth: 188, size: 27, fill: accent, align: "right" });
  }

  function result(ctx, portrait, accent) {
    panel(ctx, 64, 247, 952, 336, 26, "#0b1728", tint(accent, .58));
    ctx.save();
    panel(ctx, 64, 247, 952, 336, 26);
    ctx.clip();
    shine(ctx, 540, 414, 360, accent, .31);
    shine(ctx, 540, 454, 260, aqua, .12);

    for (const [rx, ry, opacity] of [[114, 118, .31], [165, 131, .23], [223, 147, .14], [280, 160, .1]]) {
      ctx.beginPath();
      ctx.ellipse(540, 415, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = tint(accent, opacity);
      ctx.stroke();
    }
    rule(ctx, 109, 415, 971, 415, tint(accent, .14));
    const details = [[152, 402, 8], [210, 488, 5], [260, 352, 8], [283, 532, 4],
      [807, 333, 6], [835, 448, 4], [910, 400, 10], [938, 493, 4]];
    for (const [x, y, r] of details) diamond(ctx, x, y, r, tint(accent, .64));
    drawPortrait(ctx, portrait, 540, 415, 501, 288);
    ctx.restore();

    panel(ctx, 83, 266, 129, 41, 13, "#18303f", tint(accent, .42));
    write(ctx, "融合後", 147.5, 286.5, { maxWidth: 106, size: 24, fill: accent, align: "center", weight: 800 });
  }

  function material(ctx, x, index, portrait, name, accent) {
    const y = 607;
    const boxWidth = 464;
    panel(ctx, x, y, boxWidth, 253, 23, "#101e32", tint(accent, .41));
    ctx.save();
    panel(ctx, x, y, boxWidth, 253, 23);
    ctx.clip();
    shine(ctx, x + boxWidth / 2, y + 94, 198, accent, .19);
    rule(ctx, x + 18, y + 197, x + boxWidth - 18, y + 197, tint(accent, .22));
    drawPortrait(ctx, portrait, x + boxWidth / 2, y + 102, 275, 168);
    ctx.restore();

    write(ctx, "素材 " + index, x + 20, y + 28, { maxWidth: 102, size: 22, fill: accent });
    write(ctx, name, x + boxWidth / 2, y + 225,
      { maxWidth: boxWidth - 44, size: 33, minSize: 23, align: "center", weight: 800 });
  }

  function role(ctx, x, title, values, accent, badge = "") {
    const y = 881;
    const boxWidth = 464;
    const names = Array.isArray(values) ? values.map(value => label(value)).filter(Boolean).slice(0, 2) : [];
    if (!names.length) names.push("相談して決める");
    panel(ctx, x, y, boxWidth, 149, 23, "#122236", tint(accent, .47));
    diamond(ctx, x + 26, y + 35, 6, accent);
    write(ctx, title, x + 45, y + 35, { maxWidth: badge ? 184 : boxWidth - 67, size: 28, fill: accent, weight: 800 });
    if (badge) {
      const badgeWidth = 196;
      const badgeX = x + boxWidth - badgeWidth - 18;
      panel(ctx, badgeX, y + 16, badgeWidth, 38, 12, tint(accent, .12), tint(accent, .47));
      write(ctx, badge, badgeX + badgeWidth / 2, y + 35,
        { maxWidth: badgeWidth - 20, size: 24, fill: accent, align: "center", weight: 800 });
    }
    rule(ctx, x + 20, y + 60, x + boxWidth - 20, y + 60, tint(accent, .24));

    const lineGap = 34;
    const firstLine = y + 105 - (names.length - 1) * lineGap / 2;
    names.forEach((name, index) => write(ctx, name, x + 31, firstLine + index * lineGap,
      { maxWidth: boxWidth - 60, size: 31, minSize: 22, weight: 720 }));
  }

  function writeComment(ctx, comment, x, y, maxWidth) {
    const size = 28;
    const weight = 650;
    ctx.font = weight + " " + size + "px " + font;
    let firstLine = comment[0];
    let next = 1;
    while (next < comment.length && ctx.measureText(firstLine + comment[next]).width <= maxWidth) {
      firstLine += comment[next];
      next += 1;
    }
    const secondLine = comment.slice(next).join("").trimStart();
    write(ctx, firstLine.trimEnd(), x, y - (secondLine ? 16 : 0), { maxWidth, size, weight });
    if (secondLine) write(ctx, secondLine, x, y + 16, { maxWidth, size, weight });
  }

  function meeting(ctx, data, accent) {
    const x = 64;
    const y = 1051;
    const w = 952;
    panel(ctx, x, y, w, 151 + meetingExtra, 24, "#0a192b", tint(aqua, .48));
    const hasComment = Boolean(data.comment?.length);
    const firstRule = y + (hasComment ? 55 : 93.5);
    rule(ctx, x + 25, firstRule, x + w - 25, firstRule, tint(aqua, .22));
    const fields = [
      ["Robloxユーザー名", label(data.playerId, "未入力"), hasComment ? 29 : 47, aqua],
      ["希望日時（JST）", label(data.when, "応相談"), hasComment ? 82 : 140, accent]
    ];
    for (const [name, value, row, color] of fields) {
      write(ctx, name, x + 28, y + row, { maxWidth: 229, size: 27, fill: color });
      write(ctx, value, x + 265, y + row, { maxWidth: 658, size: 36, minSize: 23, weight: 750 });
    }
    if (hasComment) {
      rule(ctx, x + 25, y + 109, x + w - 25, y + 109, tint(aqua, .22));
      write(ctx, "コメント", x + 28, y + 145, { maxWidth: 229, size: 27, fill: aqua });
      writeComment(ctx, data.comment, x + 265, y + 145, 658);
    }
  }

  function footerIcon(ctx, image, x, y, size) {
    if (!image?.naturalWidth) return;
    ctx.save();
    panel(ctx, x, y, size, size, size / 2, "#122236", tint(aqua, .42));
    ctx.clip();
    ctx.drawImage(image, x, y, size, size);
    ctx.restore();
  }

  function footer(ctx, communityLogo, creatorIcon) {
    const seam = ctx.createLinearGradient(64, 0, 1016, 0);
    seam.addColorStop(0, tint(aqua, .48));
    seam.addColorStop(.6, tint(aqua, .18));
    seam.addColorStop(1, tint(aqua, .04));
    rule(ctx, 64, 1220, 1016, 1220, seam, 2);

    const communityX = communityLogo?.naturalWidth ? 155 : 84;
    write(ctx, "LINE OPENCHAT", communityX, 1247,
      { maxWidth: 230, size: 20, fill: tint(muted, .58), weight: 700 });
    footerIcon(ctx, communityLogo, 84, 1240, 54);
    const baseline = "alphabetic";
    const nameY = 1287;
    write(ctx, "卵を盗む攻略・速報｜Steal an Egg", communityX, nameY,
      { maxWidth: 589, size: 31, baseline, weight: 750 });
    footerIcon(ctx, creatorIcon, 775, 1260, 38);
    write(ctx, "Powered by ロブ老", 996, nameY,
      { maxWidth: 175, size: 22, fill: muted, align: "right", baseline, weight: 650 });
  }

  window.drawFusionRecruitPoster = function drawFusionRecruitPoster(canvas, data = {}) {
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingQuality = "high";
    const { recipe = {}, portraits = [] } = data;
    const accent = /^#[\da-f]{6}$/i.test(recipe.accent || "") ? recipe.accent : aqua;
    const partnerAccent = accent === aqua || accent.toLowerCase() === "#83e5ff" ? peach : accent;
    const materials = recipe.materials?.map(material => label(material[2])) || [];
    const ownIndex = !recipe.eachNeedsBoth && materials[1] && label(data.own?.[0]) === materials[1] ? 1 : 0;
    const partnerIndex = 1 - ownIndex;

    background(ctx, accent);
    recruitBanner(ctx, data.bannerArt);
    ctx.save();
    ctx.translate(0, bannerOffset);
    header(ctx, recipe, accent);
    result(ctx, portraits[0], accent);
    material(ctx, 64, ownIndex + 1, portraits[ownIndex + 1], materials[ownIndex] || "素材 1", aqua);
    material(ctx, 552, partnerIndex + 1, portraits[partnerIndex + 1], materials[partnerIndex] || "素材 2", partnerAccent);
    role(ctx, 64, "募集主が出す素材", data.own, aqua);
    role(ctx, 552, "相手にお願い", data.partner, partnerAccent, "出せる人を募集");
    meeting(ctx, data, accent);
    ctx.translate(0, meetingExtra);
    footer(ctx, data.communityLogo, data.creatorIcon);
    ctx.restore();
  };
})();
