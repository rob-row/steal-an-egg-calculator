"use strict";

const recipes = [
  { id: "equinox", en: "Equinox", jp: "エクイノックス", place: "天国と地獄", accent: "#f6bc82",
    materials: [["pegasus", "Pegasus", "ペガサス"], ["skeleton-horse", "Skeleton Horse", "スケルトンホース"]] },
  { id: "aetheron", en: "Aetheron", jp: "エーテロン", place: "天国と地獄", accent: "#ffad96",
    materials: [["archangel", "ArchAngel", "アークエンジェル"], ["world-burner", "World Burner", "ワールドバーナー"]] },
  { id: "spirit-world-guardian", en: "Spirit World Guardian", jp: "スピリットワールドガーディアン", place: "魔法の森", accent: "#a8edac", eachNeedsBoth: true,
    materials: [["celestial-sunlion", "Celestial Sunlion", "セレスティアル・サンライオン"], ["royal-skywhale", "Royal Skywhale", "ロイヤル・スカイホエール"]] },
  { id: "xenorath", en: "Xenorath", jp: "ゼノラス", place: "エイリアン惑星", accent: "#c3adff",
    materials: [["obsidian-rex", "Obsidian Rex", "オブシディアン・レックス"], ["nebuloth-kraken", "Nebuloth Kraken", "ネビュロス・クラーケン"]] },
  { id: "prismatic-behemoth", en: "Prismatic Behemoth", jp: "プリズマティック・ベヒーモス", place: "ツンドラ", accent: "#83e5ff",
    materials: [["the-abominable", "The Abominable", "アボミナブル"], ["king-prismtusk", "King Prismtusk", "キング・プリズムタスク"]] }
];

function element(tag, className, content) {
  const node = document.createElement(tag);
  node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function portraitImage(image) {
  const photo = element("img", "portrait-image");
  photo.alt = "";
  photo.loading = "lazy";
  photo.decoding = "async";
  const [width, height] = image.size;
  const [left, top, right, bottom] = image.bounds;
  // Fit the visible character instead of the original image's transparent margins.
  const scale = 84 / Math.max(right - left, bottom - top);
  photo.style.width = width * scale + "%";
  photo.style.left = 50 - (left + right) * scale / 2 + "%";
  photo.style.top = 50 - (top + bottom) * scale / 2 + "%";
  photo.src = image.path;
  return photo;
}

async function readData(file) {
  const response = await fetch("./" + file);
  if (!response.ok) throw new Error(file);
  return response.json();
}

renderFusionRecipes(recipes);
