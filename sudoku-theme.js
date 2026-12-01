const themeKey = "idex-sudoku-theme";
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
let themeChoice;

try {
  const savedTheme = localStorage.getItem(themeKey);
  if (savedTheme === "light" || savedTheme === "dark") themeChoice = savedTheme;
} catch {
  // The theme can still change for this visit.
}

function applySudokuTheme() {
  const activeTheme = themeChoice ?? (systemTheme.matches ? "dark" : "light");
  document.documentElement.dataset.theme = activeTheme;
  document.querySelectorAll("#sudoku-theme button").forEach(button => {
    button.setAttribute("aria-pressed", String(button.value === activeTheme));
  });
}

applySudokuTheme();
systemTheme.addEventListener("change", applySudokuTheme);
document.addEventListener("DOMContentLoaded", () => {
  const themeSelector = document.querySelector("#sudoku-theme");
  themeSelector.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    themeChoice = button.value;
    applySudokuTheme();
    try {
      localStorage.setItem(themeKey, themeChoice);
    } catch {
      // Keep the preference in memory for this visit.
    }
  });
  applySudokuTheme();
});
