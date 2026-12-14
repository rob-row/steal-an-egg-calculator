"use strict";

function createFusionRecruitDialog(icons, onVisibilityChange) {
  const dialog = document.getElementById("fusion-recruit-dialog");
  const form = document.getElementById("fusion-recruit-form");
  const player = document.getElementById("fusion-recruit-player");
  const time = document.getElementById("fusion-recruit-time");
  const date = document.getElementById("fusion-recruit-date");
  const dateField = document.getElementById("fusion-recruit-date-field");
  const dateError = document.getElementById("fusion-recruit-date-error");
  const commentInput = document.getElementById("fusion-recruit-comment");
  const commentCount = document.getElementById("fusion-recruit-comment-count");
  const commentLimit = Number(commentInput.dataset.maxLength);
  const commentSegmenter = typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("ja", { granularity: "grapheme" }) : null;
  const roleField = document.getElementById("fusion-recruit-role-field");
  const roleOptions = document.getElementById("fusion-recruit-role-options");
  const both = document.getElementById("fusion-recruit-both");
  const canvas = document.getElementById("fusion-recruit-poster");
  const outputImage = document.getElementById("fusion-recruit-output-image");
  const previewState = document.getElementById("fusion-recruit-preview-state");
  const message = document.getElementById("fusion-recruit-message");
  const submit = document.getElementById("fusion-recruit-submit");
  const download = document.getElementById("fusion-recruit-download");
  const japanTime = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric", weekday: "short",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  });
  const loaded = new Map();
  let active;
  let downloadUrl;

  function loadImage(path) {
    if (!loaded.has(path)) {
      const image = new Image();
      image.src = path;
      const pending = image.decode().then(() => image).catch((error) => {
        loaded.delete(path);
        throw error;
      });
      loaded.set(path, pending);
    }
    return loaded.get(path);
  }

  async function loadPortrait(id) {
    const icon = icons[id];
    return { image: await loadImage(icon.path), icon };
  }

  function setMessage(text, error = false) {
    message.textContent = text;
    message.toggleAttribute("data-error", error);
  }

  function clearOutput() {
    outputImage.hidden = true;
    outputImage.removeAttribute("src");
    if (downloadUrl) {
      const previous = downloadUrl;
      window.setTimeout(() => URL.revokeObjectURL(previous), 30_000);
      downloadUrl = undefined;
    }
    download.hidden = true;
    download.removeAttribute("href");
  }

  function commentCharacters(value) {
    if (!commentSegmenter) return Array.from(value).slice(0, commentLimit);
    const characters = [];
    for (const { segment } of commentSegmenter.segment(value)) {
      characters.push(segment);
      if (characters.length === commentLimit) break;
    }
    return characters;
  }

  function validateDate() {
    const scheduled = time.value === "scheduled";
    dateField.hidden = !scheduled;
    date.disabled = !scheduled;
    date.required = scheduled;
    let error = "";
    if (scheduled) {
      // The picker uses wall-clock minutes. Always use Japan time, including on devices abroad.
      const now = Date.now();
      const nextMinute = (Math.floor(now / 60000) + 1) * 60000;
      date.min = new Date(nextMinute + 9 * 3600000).toISOString().slice(0, 16);
      if (date.value && !(Date.parse(date.value + "+09:00") > now)) {
        error = "今より後の日時を選んでね。すぐ遊ぶなら「今から」を選べます。";
      }
    }
    date.setCustomValidity(error);
    if (dateError) dateError.textContent = error;
    date.setAttribute("aria-invalid", String(Boolean(error)));
  }

  function updateInputs() {
    validateDate();
    const id = player.value.trim();
    player.setCustomValidity(player.value && !/^@?[A-Za-z0-9_]{3,20}$/.test(id)
      ? "Robloxのユーザー名を半角英数字とアンダースコアで3〜20文字入力してください。" : "");
    const characters = commentCharacters(commentInput.value);
    const limitedComment = characters.join("");
    if (commentInput.value !== limitedComment) commentInput.value = limitedComment;
    commentCount.textContent = characters.length + " / " + commentLimit + "文字";
  }

  function whenText() {
    if (time.value === "now") return "今から";
    if (time.value !== "scheduled") return "相談して決める";
    if (!date.value || !date.validity.valid) return "日時を選んでね";
    return japanTime.format(new Date(date.value + "+09:00")) + " JST";
  }

  function render(request) {
    const { recipe, portraits, communityLogo, creatorIcon, bannerArt } = request;
    const materials = recipe.materials.map(([, , name]) => name);
    const chosen = Number(roleOptions.querySelector("input:checked")?.value ?? 0);
    const own = recipe.eachNeedsBoth ? materials : [materials[chosen]];
    const partner = recipe.eachNeedsBoth ? materials : [materials[1 - chosen]];
    const user = player.value.trim().replace(/^@/, "");
    const playerId = user ? "@" + user : "";
    const when = whenText();
    const comment = commentCharacters(commentInput.value.trim().replace(/\s+/g, " "));
    drawFusionRecruitPoster(canvas, { recipe, portraits, communityLogo, creatorIcon, bannerArt, playerId, when, comment, own, partner });
    canvas.setAttribute("aria-label", "儀式募集。" + recipe.jp + "の募集画像。募集主が出す素材 " + own.join(" と ")
      + "。相手にお願いする素材 " + partner.join(" と ") + "。希望日時 " + when
      + "。Robloxユーザー名 " + (playerId || "入力待ち") + "。"
      + (comment.length ? "コメント " + comment.join("") + "。" : "")
      + "卵を盗む攻略・速報｜Steal an Egg。制作 ロブ老。");
  }

  function showImageError() {
    submit.disabled = true;
    canvas.hidden = true;
    previewState.hidden = false;
    previewState.textContent = "募集画像を表示できませんでした。画面を開き直してください。";
  }

  function useMaterials(recipe) {
    roleField.hidden = Boolean(recipe.eachNeedsBoth);
    both.hidden = !recipe.eachNeedsBoth;
    roleOptions.replaceChildren();
    if (recipe.eachNeedsBoth) return;
    for (const [index, [, , name]] of recipe.materials.entries()) {
      const radio = element("input", "");
      radio.type = "radio";
      radio.name = "material";
      radio.value = String(index);
      radio.checked = index === 0;
      const label = element("label", "fusion-recruit-role");
      label.append(radio, element("span", "", name));
      roleOptions.append(label);
    }
  }

  document.getElementById("fusion-recruit-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    const trigger = active?.trigger;
    active = undefined;
    canvas.hidden = true;
    canvas.removeAttribute("aria-label");
    form.reset();
    clearOutput();
    onVisibilityChange();
    trigger?.focus({ preventScroll: true });
  });

  function updatePreview(event) {
    if (!active || event.isComposing) return;
    updateInputs();
    active.revision++;
    clearOutput();
    setMessage("");
    if (active.portraits) {
      render(active);
      canvas.hidden = false;
    }
  }

  form.addEventListener("input", updatePreview);
  date.addEventListener("focus", validateDate);
  commentInput.addEventListener("compositionend", updatePreview);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const request = active;
    if (!request?.portraits) return;
    updateInputs();
    if (!form.reportValidity()) return;
    render(request);
    clearOutput();
    canvas.hidden = false;
    submit.disabled = true;
    setMessage("PNGを生成しています。");
    const revision = request.revision;
    canvas.toBlob((blob) => {
      if (active !== request || !dialog.open) return;
      submit.disabled = false;
      if (revision !== request.revision) return;
      if (!blob) {
        setMessage("画像を生成できませんでした。もう一度お試しください。", true);
        return;
      }
      downloadUrl = URL.createObjectURL(blob);
      outputImage.alt = canvas.getAttribute("aria-label");
      outputImage.src = downloadUrl;
      canvas.hidden = true;
      outputImage.hidden = false;
      download.href = downloadUrl;
      download.download = "fuse-recruit-" + request.recipe.id + ".png";
      download.hidden = false;
      setMessage("画像の長押し、または「画像を保存」で保存できます。");
      outputImage.scrollIntoView({ block: "nearest", behavior: "instant" });
    }, "image/png");
  });

  return async function openRecruitDialog(recipe, trigger) {
    const request = { recipe, trigger, revision: 0 };
    active = request;
    form.reset();
    clearOutput();
    setMessage("");
    updateInputs();
    useMaterials(recipe);
    submit.disabled = true;
    canvas.hidden = true;
    previewState.hidden = false;
    previewState.textContent = "画像を準備しています。";
    dialog.style.setProperty("--recruit-accent", recipe.accent);
    document.getElementById("fusion-recruit-title").replaceChildren(
      recipe.jp, element("span", "fusion-recruit-title-verb", "の儀式を募集")
    );
    dialog.showModal();
    dialog.scrollTop = 0;
    onVisibilityChange();
    try {
      const ids = [recipe.id, ...recipe.materials.map(([id]) => id)];
      const [portraits, communityLogo, creatorIcon, bannerArt] = await Promise.all([
        Promise.all(ids.map(loadPortrait)),
        loadImage("../media/openchat-ai.svg").catch(() => null),
        loadImage("./assets/roburo-icon.webp").catch(() => null),
        loadImage("./assets/recruit-banner.webp").catch(() => null)
      ]);
      if (active !== request || !dialog.open) return;
      request.portraits = portraits;
      request.communityLogo = communityLogo;
      request.creatorIcon = creatorIcon;
      request.bannerArt = bannerArt;
      render(request);
      canvas.hidden = false;
      previewState.hidden = true;
      submit.disabled = false;
    } catch {
      if (active !== request || !dialog.open) return;
      request.portraits = null;
      showImageError();
    }
  };
}
