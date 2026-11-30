const bins = [
  { color: "Azul", material: "papel e papelão", paint: "#1762b0", items: [["📰","Jornal"],["📦","Caixa de papelão"]] },
  { color: "Vermelha", material: "plástico", paint: "#b92f3f", items: [["🧴","Frasco de xampu"],["🥤","Copo plástico"]] },
  { color: "Verde", material: "vidro", paint: "#14734a", items: [["🍾","Garrafa de vidro"],["🫙","Pote de vidro"]] },
  { color: "Amarela", material: "metal", paint: "#efb827", ink: "#422f04", items: [["🥫","Lata de milho"],["🔑","Chave de metal"]] },
];
const items = bins.flatMap((bin) => bin.items.map(([icon, name]) => ({ icon, name, bin })));
const rack = document.querySelector("#items");
const feedback = document.querySelector("#feedback");
let selected, sorted, first, missed, drag, draggedButton;
const binButtons = new Map();

for (const bin of bins) {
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
  (rack.querySelector("button:not(:disabled)") || document.querySelector("#reset")).focus();
}

function reset() {
  selected = null;
  sorted = 0;
  first = 0;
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
    button.innerHTML = '<span aria-hidden="true">' + item.icon + "</span>" + item.name;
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
    drag.ghost.textContent = drag.button.item.icon + " " + drag.button.item.name;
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
document.querySelector("#reset").addEventListener("click", reset);
reset();
