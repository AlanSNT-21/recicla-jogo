const bins = [
  { color: "Azul", material: "papel e papelão", paint: "#1762b0", items: ["Jornal", "Caixa de papelão"] },
  { color: "Vermelha", material: "plástico", paint: "#b92f3f", items: ["Frasco de xampu", "Copo plástico"] },
  { color: "Verde", material: "vidro", paint: "#14734a", items: ["Garrafa de vidro", "Pote de vidro"] },
  { color: "Amarela", material: "metal", paint: "#efb827", ink: "#422f04", items: ["Lata de milho", "Chave de metal"] },
];
const items = bins.flatMap((bin, row) =>
  bin.items.map((name, column) => ({ name, bin, illustration: row * 2 + column }))
);
const explanations = [
  "Para papel e papelão limpos e secos, como jornais, folhas e caixas.",
  "Para embalagens e outros itens de plástico, como frascos de xampu e copos plásticos.",
  "Para embalagens de vidro, como garrafas e potes. Confira a orientação local para vidro quebrado.",
  "Para itens de metal, como latas de alimentos e bebidas.",
];
const guide = document.querySelector("#guide");

const guideList = document.querySelector("#guide-list");
const theme = document.querySelector("#theme");
const preference = matchMedia("(prefers-color-scheme: dark)");
let themeChoice;
try {
  themeChoice = localStorage.getItem("recicla-theme");
} catch {
  // The theme still works for this visit when storage is unavailable.
}

function applyTheme() {
  const dark = themeChoice ? themeChoice === "dark" : preference.matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  theme.setAttribute("aria-pressed", String(dark));
}

theme.addEventListener("click", () => {
  themeChoice = theme.getAttribute("aria-pressed") === "true" ? "light" : "dark";
  try {
    localStorage.setItem("recicla-theme", themeChoice);
  } catch {
    // Keep the preference in memory for this visit.
  }
  applyTheme();
});
preference.addEventListener("change", applyTheme);
applyTheme();

const rack = document.querySelector("#items");
const feedback = document.querySelector("#feedback");
let selected, sorted, first, missed, wrong, drag, draggedButton;
const binButtons = new Map();

for (const [index, bin] of bins.entries()) {
  const card = document.createElement("li");
  const title = document.createElement("h3");
  const explanation = document.createElement("p");
  card.style.setProperty("--paint", bin.paint);
  title.textContent = bin.color + " · " + bin.material;
  explanation.textContent = explanations[index];
  card.append(title, explanation);
  guideList.append(card);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "bin";
  button.style.setProperty("--paint", bin.paint);
  if (bin.ink) button.style.setProperty("--ink", bin.ink);
  button.innerHTML = '<span class="can" aria-hidden="true">♻</span>' + bin.color;
  button.addEventListener("click", () => drop(bin));
  document.querySelector("#bins").append(button);
  binButtons.set(button, bin);
}

function update() {
  document.querySelector("#progress").textContent = sorted + " de " + items.length + " separados";
  document.querySelector("#first").textContent = first + " de primeira";
}

function select(button) {
  selected?.setAttribute("aria-pressed", "false");
  selected = button;
  button.setAttribute("aria-pressed", "true");
}

function drop(bin) {
  if (!selected) {
    feedback.textContent = sorted === items.length ? "Rodada concluída! Use Recomeçar para jogar de novo." : "Escolha um item primeiro.";
    return;
  }
  const button = selected;
  const item = button.item;
  if (item.bin !== bin) {
    missed.add(item);
    wrong += 1;
    feedback.textContent = item.name + " vai na lixeira " + item.bin.color.toLowerCase() + ", de " + item.bin.material + ". Tente nessa cor.";
    return;
  }
  sorted += 1;
  if (!missed.has(item)) first += 1;
  button.disabled = true;
  button.setAttribute("aria-pressed", "false");
  selected = null;
  const result = item.name + " vai na lixeira " + bin.color.toLowerCase() + ", de " + bin.material + ".";
  feedback.textContent = sorted === items.length ? result + " Rodada concluída! Você acertou " + first + " de " + items.length + " de primeira." : "Acertou! " + result;
  update();
  if (sorted === items.length) {
    guide.hidden = false;
    showResults();
  } else {
    rack.querySelector("button:not(:disabled)").focus();
  }
}

function makeIllustration(item) {
  const illustration = document.createElement("span");
  illustration.className = "illustration";
  illustration.setAttribute("aria-hidden", "true");
  const column = item.illustration % 4;
  const row = Math.floor(item.illustration / 4);
  illustration.style.backgroundPosition = (column * 100 / 3) + "% " + (row * 100) + "%";
  return illustration;
}

function reset() {
  guide.hidden = true;
  results.hidden = true;
  shareStatus.textContent = "";
  selected = null;
  sorted = 0;
  first = 0;
  wrong = 0;
  missed = new Set();
  rack.replaceChildren();
  const order = [...items];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  for (const item of order) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "item";
    button.item = item;
    button.append(makeIllustration(item), item.name);
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", (event) => {
      if (event.detail && draggedButton === button) return;
      select(button);
      feedback.textContent = item.name + " selecionado. Escolha uma lixeira.";
    });
    button.addEventListener("pointerdown", (event) => {
      if (drag || event.button !== 0) return;
      draggedButton = null;
      drag = { button, startX: event.clientX, startY: event.clientY, id: event.pointerId };
      button.setPointerCapture(event.pointerId);
    });
    rack.append(button);
  }
  feedback.textContent = "Escolha um item para começar.";
  update();
}

document.addEventListener("pointermove", (event) => {
  if (!drag || drag.id !== event.pointerId) return;
  if (!drag.ghost && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 8) return;
  if (!drag.ghost) {
    select(drag.button);
    drag.ghost = document.createElement("div");
    drag.ghost.className = "ghost";
    drag.ghost.setAttribute("aria-hidden", "true");
    drag.ghost.append(makeIllustration(drag.button.item), drag.button.item.name);
    document.body.append(drag.ghost);
  }
  drag.ghost.style.left = event.clientX + "px";
  drag.ghost.style.top = event.clientY + "px";
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest(".bin");
  for (const button of binButtons.keys()) button.classList.toggle("target", button === target);
});

function endDrag(event) {
  if (!drag || drag.id !== event.pointerId) return;
  const { ghost, button } = drag;
  drag = null;
  if (!ghost) return;
  draggedButton = button;
  ghost.remove();
  for (const binButton of binButtons.keys()) binButton.classList.remove("target");
  if (event.type === "pointercancel") return;
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest(".bin");
  if (binButtons.has(target)) drop(binButtons.get(target));
}

document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);
const results = document.querySelector("#results");
const shareButton = document.querySelector("#share-result");
const shareStatus = document.querySelector("#share-status");
const download = document.querySelector("#download-result");
const whatsapp = document.querySelector("#whatsapp-result");
let imageFile;
let shareText;

function showResults() {
  const total = items.length;
  const retryLabel = missed.size === 1 ? "item refeito" : "itens refeitos";
  const wrongLabel = wrong === 1 ? "tentativa incorreta" : "tentativas incorretas";
  const score = first + " de " + total + " acertos de primeira";
  const retries = missed.size + " " + retryLabel + " · " + wrong + " " + wrongLabel;
  document.querySelector("#results-summary").textContent = score + " · " + retries;
  shareText = "Joguei o Recicla! " + score + ". " + retries + ". https://recicla-jogo.vercel.app";
  whatsapp.href = "https://wa.me/?text=" + encodeURIComponent(shareText);

  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 500;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#143b30";
  ctx.fillRect(0, 0, 720, 500);
  ctx.fillStyle = "#e6f4e9";
  ctx.fillRect(24, 24, 672, 452);
  ctx.fillStyle = "#143b30";
  ctx.font = "bold 42px system-ui, sans-serif";
  ctx.fillText("Recicla!", 60, 92);
  ctx.font = "bold 92px system-ui, sans-serif";
  ctx.fillText(first + " / " + total, 60, 220);
  ctx.font = "bold 34px system-ui, sans-serif";
  ctx.fillText("Acertos de primeira", 60, 272);
  ctx.font = "27px system-ui, sans-serif";
  ctx.fillText(missed.size + " " + retryLabel, 60, 326);
  ctx.fillText(wrong + " " + wrongLabel, 60, 365);
  ctx.font = "24px system-ui, sans-serif";
  ctx.fillText("recicla-jogo.vercel.app", 60, 437);
  const png = canvas.toDataURL("image/png");
  download.href = png;
  const bytes = Uint8Array.from(atob(png.split(",")[1]), (char) => char.charCodeAt(0));
  imageFile = new File([bytes], "resultado-recicla.png", { type: "image/png" });
  results.hidden = false;
  document.querySelector("#results-title").focus();
}

shareButton.addEventListener("click", async () => {
  if (!navigator.canShare?.({ files: [imageFile] })) {
    download.click();
    shareStatus.textContent = "Imagem baixada. Abra o WhatsApp e anexe o arquivo na conversa.";
    return;
  }

  try {
    await navigator.share({ files: [imageFile], title: "Meu resultado no Recicla!", text: shareText });
  } catch (error) {
    if (error.name !== "AbortError") {
      shareStatus.textContent = "Use Baixar imagem e envie o arquivo pela conversa do WhatsApp.";
    }
  }
});
document.querySelector("#reset").addEventListener("click", reset);
reset();
