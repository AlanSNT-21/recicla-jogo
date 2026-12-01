import { boxOf, columnOf, createPuzzle, peers, rowOf } from "./sudoku-engine.mjs";

const grid = document.querySelector("#sudoku-grid");
const pad = document.querySelector("#number-pad");
const levels = [...document.querySelectorAll("[data-level]")];
const notesButton = document.querySelector("#notes");
const eraseButton = document.querySelector("#erase");
const undoButton = document.querySelector("#undo");
const status = document.querySelector("#game-status");
const elapsed = document.querySelector("#elapsed");
const audio = document.querySelector("#music-audio");
const musicButton = document.querySelector("#music-play");
const volume = document.querySelector("#music-volume");
const musicStatus = document.querySelector("#music-status");
const storageKey = "idex-sudoku-v1";
const playlists = {
  lofi: [
    ["Depois da chuva", "depois-da-chuva"],
    ["Café de domingo", "cafe-de-domingo"],
    ["Janela aberta", "janela-aberta"],
    ["Luz de fim de tarde", "luz-de-fim-de-tarde"],
    ["Ruas de madrugada", "ruas-de-madrugada"],
    ["Páginas ao vento", "paginas-ao-vento"],
    ["Chá com mel", "cha-com-mel"],
    ["Vagalumes", "vagalumes"],
    ["Entre nuvens", "entre-nuvens"],
    ["A cidade dorme", "a-cidade-dorme"]
  ],
  instrumental: [
    ["Primeira luz", "primeira-luz"],
    ["Manhã de névoa", "manha-de-nevoa"],
    ["Água tranquila", "agua-tranquila"],
    ["Jardim silencioso", "jardim-silencioso"],
    ["O tempo passa devagar", "o-tempo-passa-devagar"],
    ["Folhas na janela", "folhas-na-janela"],
    ["Céu de inverno", "ceu-de-inverno"],
    ["Um lugar sereno", "um-lugar-sereno"],
    ["Último raio", "ultimo-raio"],
    ["Quando a noite chega", "quando-a-noite-chega"]
  ]
};
const cells = [];
const numberButtons = [];
let saved = {};
try {
  const stored = JSON.parse(localStorage.getItem(storageKey));
  if (stored && typeof stored === "object") saved = stored;
} catch {
  // Play remains available if browser storage is blocked.
}

let difficulty = levels.some(button => button.dataset.level === saved.difficulty) ? saved.difficulty : "easy";
const games = saved.games && typeof saved.games === "object" ? saved.games : {};
let game;
let selected;
let notesMode = false;
let activePlaylist = Object.hasOwn(playlists, saved.playlist) ? saved.playlist : "lofi";
const trackChoices = {
  lofi: savedPosition("lofi", saved.tracks?.lofi ?? saved.track),
  instrumental: savedPosition("instrumental", saved.tracks?.instrumental)
};

function savedPosition(playlist, position) {
  return Number.isInteger(position) && position >= 0 && position < playlists[playlist].length ? position : 0;
}

for (let row = 0; row < 9; row += 1) {
  const rowElement = document.createElement("div");
  rowElement.className = "sudoku-row";
  rowElement.setAttribute("role", "row");
  grid.append(rowElement);
  for (let column = 0; column < 9; column += 1) {
    const index = row * 9 + column;
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.setAttribute("role", "gridcell");
    cell.addEventListener("click", () => select(index, true));
    cell.addEventListener("focus", () => { if (index !== selected) select(index); });
    cells.push(cell);
    rowElement.append(cell);
  }
}
for (let number = 1; number <= 9; number += 1) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = number;
  button.addEventListener("click", () => enter(number));
  numberButtons.push(button);
  pad.append(button);
}

function boardValues(values, max) {
  return Array.isArray(values) && values.length === 81 &&
    values.every(value => Number.isInteger(value) && value >= 0 && value <= max);
}

function validGame(candidate) {
  return candidate && boardValues(candidate.clues, 9) && boardValues(candidate.board, 9) &&
    boardValues(candidate.notes, 511) && candidate.clues.some(Boolean) &&
    candidate.clues.every((number, index) => !number || number === candidate.board[index]) &&
    Number.isInteger(candidate.seconds) && candidate.seconds >= 0 && Array.isArray(candidate.history);
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      difficulty, games, volume: Number(volume.value), playlist: activePlaylist, tracks: trackChoices
    }));
  } catch {
    // Progress is still available for the current visit.
  }
}

function start(level, replace = false) {
  difficulty = level;
  if (replace || !validGame(games[level])) {
    const clues = createPuzzle(level);
    games[level] = { clues, board: [...clues], notes: Array(81).fill(0), seconds: 0, history: [] };
  }
  game = games[level];
  selected = game.clues.findIndex(number => !number);
  notesMode = false;
  render();
  save();
}

function select(index, focus = false) {
  selected = index;
  render();
  if (focus) cells[index].focus({ preventScroll: true });
}

function conflicts(index) {
  return game.board[index] && peers[index].some(peer => game.board[peer] === game.board[index]);
}

function renderCell(cell, index) {
  const value = game.board[index];
  const notes = game.notes[index];
  const given = Boolean(game.clues[index]);
  const marked = index === selected;
  const activeValue = game.board[selected];
  cell.classList.toggle("given", given);
  cell.classList.toggle("related", peers[selected].includes(index));
  cell.classList.toggle("same", Boolean(value && value === activeValue));
  cell.classList.toggle("conflict", Boolean(conflicts(index)));
  cell.tabIndex = marked ? 0 : -1;
  cell.setAttribute("aria-selected", String(marked));
  cell.setAttribute("aria-readonly", String(given || Boolean(game.solved)));

  const annotations = Array.from({ length: 9 }, (_, digit) => digit + 1).filter(digit => notes & (1 << (digit - 1)));
  const description = value ? String(value) : annotations.length ? "Notas " + annotations.join(", ") : "Vazia";
  cell.setAttribute("aria-label", "Linha " + (rowOf(index) + 1) + ", coluna " + (columnOf(index) + 1) +
    ", bloco " + (boxOf(index) + 1) + ". " + description + (given ? ", número fixo" : "") +
    (conflicts(index) ? ", número repetido" : ""));
  const contentKey = value + "/" + notes;
  if (cell.dataset.content === contentKey) return;
  cell.dataset.content = contentKey;
  cell.textContent = value || "";
  if (value || !notes) return;

  const marks = document.createElement("span");
  marks.className = "cell-notes";
  marks.setAttribute("aria-hidden", "true");
  for (let digit = 1; digit <= 9; digit += 1) {
    const mark = document.createElement("span");
    if (annotations.includes(digit)) mark.textContent = digit;
    marks.append(mark);
  }
  cell.append(marks);
}

function formatTime(seconds) {
  return [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, "0")).join(":");
}

function render() {
  cells.forEach(renderCell);
  for (const button of levels) button.setAttribute("aria-pressed", String(button.dataset.level === difficulty));
  notesButton.setAttribute("aria-pressed", String(notesMode));
  notesButton.disabled = Boolean(game.solved);
  const locked = Boolean(game.clues[selected] || game.solved);
  numberButtons.forEach(button => { button.disabled = locked; });
  eraseButton.disabled = locked || (!game.board[selected] && !game.notes[selected]);
  undoButton.disabled = !game.history.length;
  elapsed.textContent = formatTime(game.seconds);
  status.toggleAttribute("data-completed", Boolean(game.solved));
  const message = game.solved ? "Sudoku resolvido em " + formatTime(game.seconds) + "!" :
    game.board.some((_, index) => conflicts(index)) ? "Há números repetidos nas células marcadas." : "";
  if (status.textContent !== message) status.textContent = message;
}

function enter(number) {
  if (game.clues[selected] || game.solved) return;
  const previousValue = game.board[selected];
  const previousNotes = game.notes[selected];
  const annotate = notesMode && number !== 0;
  if (annotate && previousValue) return;
  const nextValue = annotate ? 0 : number;
  const nextNotes = annotate ? previousNotes ^ (1 << (number - 1)) : 0;
  if (previousValue === nextValue && previousNotes === nextNotes) return;

  game.history.push({ index: selected, value: previousValue, notes: previousNotes });
  game.board[selected] = nextValue;
  game.notes[selected] = nextNotes;
  game.solved = game.board.every(Boolean) && !game.board.some((_, index) => conflicts(index));
  render();
  save();
}

function undo() {
  const entry = game.history.pop();
  if (!entry) return;
  game.board[entry.index] = entry.value;
  game.notes[entry.index] = entry.notes;
  game.solved = false;
  select(entry.index, grid.contains(document.activeElement));
  save();
}

function toggleNotes() {
  if (game.solved) return;
  notesMode = !notesMode;
  render();
}

levels.forEach(button => button.addEventListener("click", () => {
  if (button.dataset.level !== difficulty) start(button.dataset.level);
}));
notesButton.addEventListener("click", toggleNotes);
eraseButton.addEventListener("click", () => enter(0));
undoButton.addEventListener("click", undo);
document.querySelector("#new-game").addEventListener("click", () => {
  if (game.history.length && !game.solved && !window.confirm("Começar um novo tabuleiro nesta dificuldade?")) return;
  start(difficulty, true);
});

grid.addEventListener("keydown", event => {
  if (event.ctrlKey || event.metaKey) {
    if (event.key.toLowerCase() === "z" && !(event.altKey || event.shiftKey)) {
      event.preventDefault();
      undo();
    }
    return;
  }
  if (event.altKey) return;
  const movement = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
  if (Object.hasOwn(movement, event.key)) {
    const [row, column] = movement[event.key];
    const nextRow = Math.max(0, Math.min(8, rowOf(selected) + row));
    const nextColumn = Math.max(0, Math.min(8, columnOf(selected) + column));
    select(nextRow * 9 + nextColumn, true);
  } else if (/^[1-9]$/.test(event.key)) {
    enter(Number(event.key));
  } else if (["Backspace", "Delete", "0"].includes(event.key)) {
    enter(0);
  } else if (event.key.toLowerCase() === "n") {
    toggleNotes();
  } else {
    return;
  }
  event.preventDefault();
});

if (Number.isFinite(saved.volume) && saved.volume >= 0 && saved.volume <= 100) volume.value = saved.volume;
audio.volume = Number(volume.value) / 100;
volume.addEventListener("input", () => {
  audio.volume = Number(volume.value) / 100;
  save();
});

const trackTitle = document.querySelector("#music-track");
const trackList = document.querySelector("#music-tracks");
const playlistPanel = document.querySelector("#music-playlist");
const playlistTabs = [...document.querySelectorAll("[data-playlist]")];

function buildTrackButton([title], index) {
  const item = document.createElement("li");
  const button = document.createElement("button");
  const order = document.createElement("span");
  button.type = "button";
  order.setAttribute("aria-hidden", "true");
  order.textContent = String(index + 1).padStart(2, "0");
  button.append(order, title);
  button.addEventListener("click", () => setTrack(index, true));
  item.append(button);
  return item;
}

function showPlaylist(playlist, shouldPlay) {
  activePlaylist = playlist;
  const tracks = playlists[playlist];
  for (const tab of playlistTabs) {
    const selected = tab.dataset.playlist === playlist;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    if (selected) playlistPanel.setAttribute("aria-labelledby", tab.id);
  }
  document.querySelector("#music-count").textContent = tracks.length + " faixas";
  trackList.replaceChildren(...tracks.map(buildTrackButton));
  trackList.scrollTop = 0;
  setTrack(trackChoices[playlist], shouldPlay);
}

function syncPlayer() {
  const style = activePlaylist === "lofi" ? "lo-fi" : "instrumental";
  musicButton.toggleAttribute("data-playing", !audio.paused);
  musicButton.setAttribute("aria-label", (audio.paused ? "Tocar " : "Pausar ") + style);
}

async function playTrack() {
  musicStatus.textContent = "";
  try {
    await audio.play();
  } catch (error) {
    if (error.name !== "AbortError") musicStatus.textContent = "Não foi possível tocar a faixa. Tente novamente.";
  }
}

function setTrack(index, shouldPlay) {
  const tracks = playlists[activePlaylist];
  const position = (index + tracks.length) % tracks.length;
  trackChoices[activePlaylist] = position;
  const [title, file] = tracks[position];
  trackTitle.textContent = title;
  musicStatus.textContent = "";
  if (audio.getAttribute("src") !== file + ".mp3") audio.src = file + ".mp3";
  trackList.querySelectorAll("button").forEach((button, trackIndex) => {
    if (trackIndex === position) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  });
  syncPlayer();
  save();
  if (shouldPlay) void playTrack();
}

playlistTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => {
    if (tab.dataset.playlist !== activePlaylist) showPlaylist(tab.dataset.playlist, !audio.paused);
  });
  tab.addEventListener("keydown", event => {
    let next;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = playlistTabs.length - 1;
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      next = (index + (event.key === "ArrowLeft" ? -1 : 1) + playlistTabs.length) % playlistTabs.length;
    } else return;
    event.preventDefault();
    playlistTabs[next].focus();
    playlistTabs[next].click();
  });
});

musicButton.addEventListener("click", () => {
  if (audio.paused) void playTrack();
  else audio.pause();
});
document.querySelector("#music-prev").addEventListener("click", () => setTrack(trackChoices[activePlaylist] - 1, !audio.paused));
document.querySelector("#music-next").addEventListener("click", () => setTrack(trackChoices[activePlaylist] + 1, !audio.paused));
audio.addEventListener("play", syncPlayer);
audio.addEventListener("pause", syncPlayer);
audio.addEventListener("ended", () => setTrack(trackChoices[activePlaylist] + 1, true));
audio.addEventListener("error", () => {
  syncPlayer();
  musicStatus.textContent = "A faixa está indisponível no momento.";
});

start(difficulty);
showPlaylist(activePlaylist, false);
window.setInterval(() => {
  if (document.hidden || game.solved) return;
  game.seconds += 1;
  elapsed.textContent = formatTime(game.seconds);
  if (game.seconds % 5 === 0) save();
}, 1000);
window.addEventListener("pagehide", save);
