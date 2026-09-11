const SIZE = 8;
const EMPTY = 0, BLACK = 1, WHITE = 2;
const DIRECTIONS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];
const WEIGHTS = [
  [120, -20, 20,  5,  5, 20, -20, 120],
  [-20, -40, -5, -5, -5, -5, -40, -20],
  [ 20,  -5, 15,  3,  3, 15,  -5,  20],
  [  5,  -5,  3,  3,  3,  3,  -5,   5],
  [  5,  -5,  3,  3,  3,  3,  -5,   5],
  [ 20,  -5, 15,  3,  3, 15,  -5,  20],
  [-20, -40, -5, -5, -5, -5, -40, -20],
  [120, -20, 20,  5,  5, 20, -20, 120],
];

let board = [];
let current = BLACK;
let gameOver = false;
let teams = {
  [BLACK]: { mode: "human", names: ["黒"] },
  [WHITE]: { mode: "cpu", names: [] },
};

function createBoard() {
  board = Array.from({ length: SIZE }, () => Array(SIZE).fill(EMPTY));
  board[3][3] = WHITE;
  board[3][4] = BLACK;
  board[4][3] = BLACK;
  board[4][4] = WHITE;
}

function inBounds(r, c) {
  return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
}

function flipsFor(b, r, c, player) {
  if (b[r][c] !== EMPTY) return [];
  const opponent = player === BLACK ? WHITE : BLACK;
  const allFlips = [];
  for (const [dr, dc] of DIRECTIONS) {
    let rr = r + dr, cc = c + dc;
    const line = [];
    while (inBounds(rr, cc) && b[rr][cc] === opponent) {
      line.push([rr, cc]);
      rr += dr;
      cc += dc;
    }
    if (line.length > 0 && inBounds(rr, cc) && b[rr][cc] === player) {
      allFlips.push(...line);
    }
  }
  return allFlips;
}

function validMoves(b, player) {
  const moves = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const flips = flipsFor(b, r, c, player);
      if (flips.length > 0) moves.push({ r, c, flips });
    }
  }
  return moves;
}

function applyMove(b, move, player) {
  b[move.r][move.c] = player;
  for (const [r, c] of move.flips) b[r][c] = player;
}

function cloneBoard(b) {
  return b.map((row) => row.slice());
}

function countDiscs(b) {
  let black = 0, white = 0;
  for (const row of b) {
    for (const cell of row) {
      if (cell === BLACK) black++;
      else if (cell === WHITE) white++;
    }
  }
  return { black, white };
}

function evaluate(b, player) {
  const opponent = player === BLACK ? WHITE : BLACK;
  let score = 0;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (b[r][c] === player) score += WEIGHTS[r][c];
      else if (b[r][c] === opponent) score -= WEIGHTS[r][c];
    }
  }
  const myMoves = validMoves(b, player).length;
  const oppMoves = validMoves(b, opponent).length;
  score += (myMoves - oppMoves) * 8;
  return score;
}

function minimax(b, player, depth, alpha, beta, maximizingPlayer) {
  const moves = validMoves(b, player);
  if (depth === 0 || moves.length === 0) {
    if (moves.length === 0) {
      const opponent = player === BLACK ? WHITE : BLACK;
      const oppMoves = validMoves(b, opponent);
      if (oppMoves.length === 0) {
        const { black, white } = countDiscs(b);
        const diff = maximizingPlayer === BLACK ? black - white : white - black;
        return diff * 1000;
      }
    }
    return evaluate(b, maximizingPlayer);
  }

  if (player === maximizingPlayer) {
    let best = -Infinity;
    for (const move of moves) {
      const next = cloneBoard(b);
      applyMove(next, move, player);
      const nextPlayer = player === BLACK ? WHITE : BLACK;
      const val = minimax(next, nextPlayer, depth - 1, alpha, beta, maximizingPlayer);
      best = Math.max(best, val);
      alpha = Math.max(alpha, val);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of moves) {
      const next = cloneBoard(b);
      applyMove(next, move, player);
      const nextPlayer = player === BLACK ? WHITE : BLACK;
      const val = minimax(next, nextPlayer, depth - 1, alpha, beta, maximizingPlayer);
      best = Math.min(best, val);
      beta = Math.min(beta, val);
      if (beta <= alpha) break;
    }
    return best;
  }
}

function pickCpuMove(forColor) {
  const moves = validMoves(board, forColor);
  if (moves.length === 0) return null;
  let bestMove = moves[0];
  let bestScore = -Infinity;
  const opponent = forColor === BLACK ? WHITE : BLACK;
  for (const move of moves) {
    const next = cloneBoard(board);
    applyMove(next, move, forColor);
    const score = minimax(next, opponent, 4, -Infinity, Infinity, forColor);
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }
  return bestMove;
}

const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const blackScoreEl = document.getElementById("black-score");
const whiteScoreEl = document.getElementById("white-score");
const blackNamesLabelEl = document.getElementById("black-names-label");
const whiteNamesLabelEl = document.getElementById("white-names-label");
const setupEl = document.getElementById("setup");
const gameEl = document.getElementById("game");

function colorLabel(color) {
  const team = teams[color];
  if (team.mode === "cpu") return "CPU";
  return team.names.join(" / ");
}

function render() {
  boardEl.innerHTML = "";
  const isHumanTurn = teams[current].mode === "human" && !gameOver;
  const humanMoves = isHumanTurn ? validMoves(board, current) : [];
  const hintSet = new Set(humanMoves.map((m) => `${m.r},${m.c}`));

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      const value = board[r][c];
      if (value !== EMPTY) {
        cell.classList.add("has-disc");
        const disc = document.createElement("div");
        disc.className = "disc " + (value === BLACK ? "black" : "white");
        cell.appendChild(disc);
      } else if (hintSet.has(`${r},${c}`)) {
        cell.classList.add("hint");
      }
      cell.addEventListener("click", () => onCellClick(r, c));
      boardEl.appendChild(cell);
    }
  }

  const { black, white } = countDiscs(board);
  blackScoreEl.textContent = black;
  whiteScoreEl.textContent = white;
  blackNamesLabelEl.textContent = colorLabel(BLACK);
  whiteNamesLabelEl.textContent = colorLabel(WHITE);
}

function setStatus(text) {
  statusEl.textContent = text;
}

function endGame() {
  gameOver = true;
  const { black, white } = countDiscs(board);
  if (black > white) setStatus(`ゲーム終了 - ${colorLabel(BLACK)}(黒)の勝ち (${black} - ${white})`);
  else if (white > black) setStatus(`ゲーム終了 - ${colorLabel(WHITE)}(白)の勝ち (${white} - ${black})`);
  else setStatus(`ゲーム終了 - 引き分け (${black} - ${white})`);
}

function turnMessage(color) {
  const team = teams[color];
  const side = color === BLACK ? "黒" : "白";
  if (team.mode === "cpu") return `CPU(${side})が考え中...`;
  return `${team.names.join(" / ")}の番です(${side})`;
}

function advanceTurn() {
  const nextColor = current === BLACK ? WHITE : BLACK;
  const nextMoves = validMoves(board, nextColor);
  const currentMoves = validMoves(board, current);

  if (nextMoves.length > 0) {
    current = nextColor;
  } else if (currentMoves.length > 0) {
    setStatus(`${colorLabel(nextColor)}(${nextColor === BLACK ? "黒" : "白"})は打てる手がないためパス`);
  } else {
    endGame();
    render();
    return;
  }

  render();

  if (!gameOver) {
    setStatus(turnMessage(current));
    if (teams[current].mode === "cpu") {
      setTimeout(cpuTurn, 400);
    }
  }
}

function cpuTurn() {
  const move = pickCpuMove(current);
  if (!move) {
    advanceTurn();
    return;
  }
  applyMove(board, move, current);
  advanceTurn();
}

function onCellClick(r, c) {
  if (gameOver || teams[current].mode !== "human") return;
  const flips = flipsFor(board, r, c, current);
  if (flips.length === 0) return;
  applyMove(board, { r, c, flips }, current);
  advanceTurn();
}

function startGame() {
  createBoard();
  current = BLACK;
  gameOver = false;
  render();
  setStatus(turnMessage(current));
  if (teams[current].mode === "cpu") {
    setTimeout(cpuTurn, 400);
  }
}

function readTeamConfig(color, prefix) {
  const mode = document.getElementById(`${prefix}-mode`).value;
  const side = color === BLACK ? "黒" : "白";
  if (mode === "cpu") return { mode: "cpu", names: [] };
  const count = Number(mode);
  const names = [];
  for (let i = 1; i <= count; i++) {
    const input = document.getElementById(`${prefix}-name-${i}`);
    const value = input.value.trim();
    names.push(value || `${side}${count > 1 ? i : ""}`);
  }
  return { mode: "human", names };
}

function updateNameInputs(prefix) {
  const mode = document.getElementById(`${prefix}-mode`).value;
  const input1 = document.getElementById(`${prefix}-name-1`);
  const input2 = document.getElementById(`${prefix}-name-2`);
  input1.hidden = mode === "cpu";
  input2.hidden = mode !== "2";
}

document.getElementById("black-mode").addEventListener("change", () => updateNameInputs("black"));
document.getElementById("white-mode").addEventListener("change", () => updateNameInputs("white"));

document.getElementById("start").addEventListener("click", () => {
  teams = {
    [BLACK]: readTeamConfig(BLACK, "black"),
    [WHITE]: readTeamConfig(WHITE, "white"),
  };
  setupEl.classList.add("hidden");
  gameEl.classList.remove("hidden");
  startGame();
});

document.getElementById("restart").addEventListener("click", startGame);
document.getElementById("change-players").addEventListener("click", () => {
  gameEl.classList.add("hidden");
  setupEl.classList.remove("hidden");
});
