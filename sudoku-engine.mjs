const digits = 0b1111111110;
const clues = { easy: 42, medium: 34, hard: 27 };
const indices = Array.from({ length: 81 }, (_, index) => index);
export const rowOf = index => Math.floor(index / 9);
export const columnOf = index => index % 9;
export const boxOf = index => Math.floor(rowOf(index) / 3) * 3 + Math.floor(columnOf(index) / 3);
export const peers = indices.map(index => indices.filter(other => other !== index && (
  rowOf(index) === rowOf(other) || columnOf(index) === columnOf(other) || boxOf(index) === boxOf(other)
)));

function shuffled(values) {
  const copy = [...values];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

function groupedOrder() {
  return shuffled([0, 1, 2]).flatMap(group => shuffled([0, 1, 2]).map(offset => group * 3 + offset));
}

function searchPuzzle(puzzle, limit, onSolution) {
  const board = [...puzzle];
  const rows = Array(9).fill(0);
  const columns = Array(9).fill(0);
  const boxes = Array(9).fill(0);
  for (const index of indices) {
    if (!board[index]) continue;
    const bit = 1 << board[index];
    const row = rowOf(index), column = columnOf(index), box = boxOf(index);
    if ((rows[row] | columns[column] | boxes[box]) & bit) return 0;
    rows[row] |= bit;
    columns[column] |= bit;
    boxes[box] |= bit;
  }
  let solutions = 0;
  function search() {
    let next = -1;
    let options = 0;
    let fewest = 10;
    for (const index of indices) {
      if (board[index]) continue;
      const available = digits & ~(rows[rowOf(index)] | columns[columnOf(index)] | boxes[boxOf(index)]);
      if (!available) return;
      let count = 0;
      for (let bits = available; bits; bits &= bits - 1) count += 1;
      if (count >= fewest) continue;
      next = index;
      options = available;
      fewest = count;
      if (count === 1) break;
    }
    if (next === -1) {
      solutions += 1;
      onSolution?.(board);
      return;
    }
    const row = rowOf(next), column = columnOf(next), box = boxOf(next);
    while (options && solutions < limit) {
      const bit = options & -options;
      options ^= bit;
      board[next] = 31 - Math.clz32(bit);
      rows[row] |= bit;
      columns[column] |= bit;
      boxes[box] |= bit;
      search();
      rows[row] ^= bit;
      columns[column] ^= bit;
      boxes[box] ^= bit;
    }
    board[next] = 0;
  }
  search();
  return solutions;
}

export function countSolutions(puzzle) {
  return searchPuzzle(puzzle, 2);
}

const units = [
  { name: "linha", group: rowOf },
  { name: "coluna", group: columnOf },
  { name: "bloco", group: boxOf }
].flatMap(({ name, group }) => Array.from({ length: 9 }, (_, unit) => ({
  label: name + " " + (unit + 1),
  region: indices.filter(index => group(index) === unit)
})));

export function findHint(clues, board) {
  let solution;
  searchPuzzle(clues, 1, result => { solution = [...result]; });
  if (!solution) return;
  const wrong = indices.find(index => board[index] && board[index] !== solution[index]);
  if (wrong !== undefined) {
    return { ...units[18 + boxOf(wrong)], index: wrong, value: solution[wrong], reason: "review" };
  }

  const candidates = board.map((value, index) => value ? [] : [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(number =>
    !peers[index].some(peer => board[peer] === number)
  ));
  const single = candidates.findIndex(options => options.length === 1);
  if (single !== -1) {
    return { ...units[18 + boxOf(single)], index: single, value: candidates[single][0], reason: "cell" };
  }

  for (const unit of units) {
    for (let number = 1; number <= 9; number += 1) {
      const spots = unit.region.filter(index => candidates[index].includes(number));
      if (spots.length === 1) return { ...unit, index: spots[0], value: number, reason: "unit" };
    }
  }

  const index = indices.filter(cell => candidates[cell].length)
    .sort((first, second) => candidates[first].length - candidates[second].length)[0];
  if (index !== undefined) return { ...units[18 + boxOf(index)], index, value: solution[index], reason: "trial" };
}

function makePuzzle(difficulty) {
  const symbols = shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const columns = groupedOrder();
  const puzzle = groupedOrder().flatMap(row => columns.map(column => (
    symbols[(row * 3 + Math.floor(row / 3) + column) % 9]
  )));
  let remaining = 81;
  for (const index of shuffled(indices)) {
    const clue = puzzle[index];
    puzzle[index] = 0;
    if (countSolutions(puzzle) !== 1) {
      puzzle[index] = clue;
    } else if (--remaining === clues[difficulty]) {
      return puzzle;
    }
  }
  return puzzle;
}

export function createPuzzle(difficulty) {
  let best = [];
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const puzzle = makePuzzle(difficulty);
    const available = puzzle.filter(Boolean).length;
    if (available === clues[difficulty]) return puzzle;
    if (!best.length || available < best.filter(Boolean).length) best = puzzle;
  }
  return best;
}
