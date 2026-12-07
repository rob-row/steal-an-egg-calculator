"use strict";

// Each stream takes its strongest color from a feature of the original sprite.
const fusionColors = {
  pegasus: "#ffd75a",
  "skeleton-horse": "#ff7426",
  archangel: "#ffdf66",
  "world-burner": "#f65357",
  "celestial-sunlion": "#ab80ff",
  "royal-skywhale": "#77d56a",
  "obsidian-rex": "#b6a5d2",
  "nebuloth-kraken": "#b9f64e",
  "the-abominable": "#48dff7",
  "king-prismtusk": "#8d79ff"
};

function fusionActor(role, id, icon) {
  const piece = element("div", "fusion-actor fusion-" + role);
  piece.dataset.monster = id;
  piece.append(portraitImage(icon));
  return piece;
}

function fusionRecipeCard(recipe, icons, openRecruitDialog) {
  const card = element("article", "fusion-trial");
  card.id = recipe.id;
  card.style.setProperty("--trial", recipe.accent);
  const title = element("h2", "fusion-trial-title", recipe.jp);
  title.id = recipe.id + "-title";
  card.setAttribute("aria-labelledby", title.id);
  const heading = element("header", "fusion-trial-heading");
  heading.append(title, element("p", "fusion-place", recipe.place));

  const stage = element("div", "fusion-stage");
  stage.setAttribute("aria-hidden", "true");
  const aura = element("canvas", "fusion-aura");
  const canvas = element("canvas", "fusion-particles");
  const [left, right] = recipe.materials.map(([id]) => id);
  stage.append(
    aura,
    canvas,
    fusionActor("left", left, icons[left]),
    fusionActor("right", right, icons[right]),
    fusionActor("result", recipe.id, icons[recipe.id])
  );

  const legend = element("ul", "fusion-ingredients");
  legend.setAttribute("aria-label", "融合素材と粒子の色");
  for (const [id, , name] of recipe.materials) {
    const entry = element("li", "fusion-ingredient");
    const dot = element("span", "fusion-color");
    dot.style.setProperty("--particle-color", fusionColors[id]);
    dot.setAttribute("aria-hidden", "true");
    entry.append(dot, element("span", "", name));
    legend.append(entry);
  }
  const recruit = element("button", "control fusion-recruit", recipe.jp + "の儀式を募集");
  recruit.type = "button";
  recruit.setAttribute("aria-haspopup", "dialog");
  recruit.addEventListener("click", () => openRecruitDialog(recipe, recruit));
  card.append(heading, stage, legend, recruit);
  return { card, stage, canvas, aura };
}

async function renderFusionRecipes(recipes) {
  const container = document.getElementById("recipes");
  const jump = document.getElementById("jump");
  jump.after(element("p", "fusion-reduced-note", "動きを減らす設定に合わせ、背景と粒子を静止表示しています。"));
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let icons;
  let samples;
  try {
    icons = await readData("icons.json");
    const ids = Object.keys(fusionColors);
    samples = new Map(await Promise.all(ids.map(async (id) => [id, await samplePortrait(icons[id])])));
  } catch {
    document.getElementById("load-status").textContent = "儀式募集ジェネレータを読み込めませんでした。ページを開き直してください。";
    document.body.classList.add("fusion-motion-paused");
    return;
  }

  const recruitDialog = document.getElementById("fusion-recruit-dialog");
  const openRecruitDialog = createFusionRecruitDialog(icons, syncMotion);
  const cards = recipes.slice().reverse().map((recipe) => {
    const link = element("a", "", recipe.jp);
    link.href = "#" + recipe.id;
    jump.append(link);
    const entry = fusionRecipeCard(recipe, icons, openRecruitDialog);
    container.append(entry.card);
    return { ...entry, recipe };
  });
  const effects = new Map();
  const visible = new Set();
  function syncMotion() {
    const allowed = !preference.matches && !document.hidden && !recruitDialog.open;
    document.body.classList.toggle("fusion-motion-paused", !allowed);
    for (const [stage, setRunning] of effects) setRunning(allowed && visible.has(stage));
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    syncMotion();
  });
  for (const { stage, canvas, aura, recipe } of cards) {
    const sources = recipe.materials.map(([id]) => ({ points: samples.get(id), color: fusionColors[id] }));
    effects.set(stage, mountParticleEffect(canvas, aura, icons[recipe.id], sources));
    observer.observe(stage);
  }
  preference.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncMotion);
  syncMotion();
  const hash = location.hash.slice(1);
  if (hash) document.getElementById(hash === "xray" ? "xenorath" : hash)?.scrollIntoView();
}
