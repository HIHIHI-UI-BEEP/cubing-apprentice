const toast = document.getElementById("toast");
const gameOverDialog = document.getElementById("gameOverDialog");
const gameOverReplay = document.getElementById("gameOverReplay");
const methods = {
  beginner: "Beginner Method",
  cfop: "CFOP",
  roux: "Roux",
  zz: "ZZ"
};
const algorithmLibrary = Object.create(null);
const algorithmCatalog = [];
const starterAlgorithmData = [{
  id: "beginner-trigger",
  category: "Beginner",
  caseLabel: "Sexy Move",
  subgroup: "Basic trigger",
  notation: "R U R' U'",
  candidates: ["R U R' U'"],
  setup: "",
  source: "https://www.speedsolving.com/wiki/index.php?title=Sexy_Move",
  sourceName: "Speedsolving Wiki"
}];

const cubeModel = document.getElementById("cubeModel");
const cubeTurnButton = document.getElementById("cubeTurnButton");
const cubeProgress = document.getElementById("cubeProgress");
const mainNav = document.querySelector(".main-nav");
const faceByNormal = {
  "z1": "front",
  "z-1": "back",
  "x1": "right",
  "x-1": "left",
  "y-1": "top",
  "y1": "bottom"
};
const solvedFaceColors = {
  front: "white",
  back: "yellow",
  right: "red",
  left: "orange",
  top: "green",
  bottom: "blue"
};
const checkerboardTurns = [
  { axis: "x", layer: 1, face: "right" },
  { axis: "x", layer: -1, face: "left" },
  { axis: "y", layer: -1, face: "top" },
  { axis: "y", layer: 1, face: "bottom" },
  { axis: "z", layer: 1, face: "front" },
  { axis: "z", layer: -1, face: "back" }
];
const cubeViewTransforms = {
  right: "rotateX(-18deg) rotateY(-60deg)",
  left: "rotateX(-18deg) rotateY(60deg)",
  top: "rotateX(-63deg) rotateY(-32deg)",
  bottom: "rotateX(63deg) rotateY(-32deg)",
  front: "rotateX(-18deg) rotateY(-18deg)",
  back: "rotateX(-18deg) rotateY(162deg)"
};
const localFaceClassByAxis = {
  x: {
    x1: "front", "x-1": "back", y1: "top", "y-1": "bottom", z1: "left", "z-1": "right"
  },
  y: {
    x1: "right", "x-1": "left", y1: "back", "y-1": "front", z1: "top", "z-1": "bottom"
  },
  z: faceByNormal
};
let cubeState = createSolvedCube();
let turnInProgress = false;
let completedTurns = 0;

function createSolvedCube() {
  const cubies = [];
  for (let x = -1; x <= 1; x += 1) {
    for (let y = -1; y <= 1; y += 1) {
      for (let z = -1; z <= 1; z += 1) {
        const stickers = {};
        if (z === 1) stickers.z1 = solvedFaceColors.front;
        if (z === -1) stickers["z-1"] = solvedFaceColors.back;
        if (x === 1) stickers.x1 = solvedFaceColors.right;
        if (x === -1) stickers["x-1"] = solvedFaceColors.left;
        if (y === -1) stickers["y-1"] = solvedFaceColors.top;
        if (y === 1) stickers.y1 = solvedFaceColors.bottom;
        cubies.push({ id: `${x + 1}${y + 1}${z + 1}`, x, y, z, stickers });
      }
    }
  }
  return cubies;
}

function layerTransform(axis, layer) {
  if (axis === "x") return `rotateY(90deg) translateZ(${layer * 56}px)`;
  if (axis === "y") return `rotateX(90deg) translateZ(${-layer * 56}px)`;
  return `translateZ(${layer * 56}px)`;
}

function layerCoordinates(cubie, axis) {
  if (axis === "x") return { x: -cubie.z, y: cubie.y };
  if (axis === "y") return { x: cubie.x, y: cubie.z };
  return { x: cubie.x, y: cubie.y };
}

function createCubieElement(cubie, axis) {
  const element = document.createElement("span");
  const position = layerCoordinates(cubie, axis);
  element.className = "cubelet";
  element.dataset.cubieId = cubie.id;
  element.dataset.x = cubie.x;
  element.dataset.y = cubie.y;
  element.dataset.z = cubie.z;
  element.style.setProperty("--offset-x", `${position.x * 56}px`);
  element.style.setProperty("--offset-y", `${position.y * 56}px`);

  ["front", "back", "right", "left", "top", "bottom"].forEach((face) => {
    const coreFace = document.createElement("span");
    coreFace.className = `cubelet-core-face ${face}`;
    element.appendChild(coreFace);
  });

  Object.entries(cubie.stickers).forEach(([normal, color]) => {
    const sticker = document.createElement("span");
    sticker.className = `cubie-sticker ${localFaceClassByAxis[axis][normal]} ${color}`;
    sticker.dataset.normal = normal;
    sticker.dataset.color = color;
    element.appendChild(sticker);
  });
  return element;
}

function renderCube() {
  renderCubeInto(cubeModel, cubeState);
}

function renderCubeInto(model, state) {
  model.replaceChildren();
  for (let layer = -1; layer <= 1; layer += 1) {
    const group = document.createElement("span");
    group.className = "cube-layer";
    group.style.setProperty("--layer-transform", layerTransform("z", layer));
    state.filter((cubie) => cubie.z === layer).forEach((cubie) => {
      group.appendChild(createCubieElement(cubie, "z"));
    });
    model.appendChild(group);
  }
}

function stageLayerTurn(move) {
  return stageCubeLayerTurn(cubeModel, cubeState, move)[0];
}

function stageCubeLayerTurn(model, state, move) {
  const layers = move.layers || [move.layer];
  const axisDirection = move.axis === "z" ? 1 : -1;
  return layers.map((layer) => {
    const group = document.createElement("span");
    group.className = "cube-layer turn-layer";
    group.style.setProperty("--layer-transform", layerTransform(move.axis, layer));
    const turnAngle = !move.turns || Math.abs(move.turns) === 2
      ? 180
      : move.turns * axisDirection * 90;
    group.style.setProperty("--turn-angle", `${turnAngle}deg`);
    group.style.setProperty("--turn-midpoint", `${turnAngle / 2}deg`);
    state.filter((cubie) => cubie[move.axis] === layer).forEach((cubie) => {
      const element = model.querySelector(`[data-cubie-id="${cubie.id}"]`);
      const position = layerCoordinates(cubie, move.axis);
      element.style.setProperty("--offset-x", `${position.x * 56}px`);
      element.style.setProperty("--offset-y", `${position.y * 56}px`);
      Object.entries(cubie.stickers).forEach(([normal, color]) => {
        const sticker = element.querySelector(`[data-normal="${normal}"]`);
        sticker.className = `cubie-sticker ${localFaceClassByAxis[move.axis][normal]} ${color}`;
      });
      group.appendChild(element);
    });
    model.appendChild(group);
    return group;
  });
}

function parseAlgorithmNotation(notation) {
  const moveFaces = {
    R: { axis: "x", layer: 1, clockwiseDirection: -1 },
    L: { axis: "x", layer: -1, clockwiseDirection: 1 },
    U: { axis: "y", layer: -1, clockwiseDirection: -1 },
    D: { axis: "y", layer: 1, clockwiseDirection: 1 },
    F: { axis: "z", layer: 1, clockwiseDirection: 1 },
    B: { axis: "z", layer: -1, clockwiseDirection: -1 },
    M: { axis: "x", layer: 0, clockwiseDirection: 1 },
    E: { axis: "y", layer: 0, clockwiseDirection: 1 },
    S: { axis: "z", layer: 0, clockwiseDirection: 1 },
    x: { axis: "x", layers: [-1, 0, 1], clockwiseDirection: -1 },
    y: { axis: "y", layers: [-1, 0, 1], clockwiseDirection: -1 },
    z: { axis: "z", layers: [-1, 0, 1], clockwiseDirection: 1 }
  };
  const wideFaces = {
    r: { axis: "x", layers: [1, 0], clockwiseDirection: -1 },
    l: { axis: "x", layers: [-1, 0], clockwiseDirection: 1 },
    u: { axis: "y", layers: [-1, 0], clockwiseDirection: -1 },
    d: { axis: "y", layers: [1, 0], clockwiseDirection: 1 },
    f: { axis: "z", layers: [1, 0], clockwiseDirection: 1 },
    b: { axis: "z", layers: [-1, 0], clockwiseDirection: -1 }
  };
  const tokens = notation
    .replace(/[()[\]]/g, " ")
    .replace(/,/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return tokens.map((token) => {
    const match = token.match(/^([URFDLBMESxyzurfdlb])(w?)(2'?|3'?|'?)$/);
    if (!match) throw new Error(`Unsupported algorithm move: ${token}`);
    const face = match[1];
    const suffix = match[3];
    const faceMove = match[2]
      ? wideFaces[face.toLowerCase()]
      : wideFaces[face] || moveFaces[face];
    if (!faceMove) throw new Error(`Unsupported algorithm move: ${token}`);
    const modifier = suffix.startsWith("2")
      ? 2
      : suffix.startsWith("3")
        ? suffix.endsWith("'") ? 1 : -1
        : suffix === "'" ? -1 : 1;
    return { face: `${face}${match[2]}`, ...faceMove, turns: faceMove.clockwiseDirection * modifier };
  });
}

function moveLayers(move) {
  return move.layers || [move.layer];
}

function rotateNormalForHalfTurn(normal, axis) {
  const [normalAxis, normalSign] = normal.match(/^([xyz])(-?1)$/).slice(1);
  if (normalAxis === axis) return normal;
  return `${normalAxis}${normalSign === "1" ? "-1" : "1"}`;
}

function applyHalfTurn(move) {
  cubeState.filter((cubie) => cubie[move.axis] === move.layer).forEach((cubie) => {
    if (move.axis === "x") {
      cubie.y = -cubie.y;
      cubie.z = -cubie.z;
    } else if (move.axis === "y") {
      cubie.x = -cubie.x;
      cubie.z = -cubie.z;
    } else {
      cubie.x = -cubie.x;
      cubie.y = -cubie.y;
    }

    cubie.stickers = Object.fromEntries(
      Object.entries(cubie.stickers).map(([normal, color]) => [rotateNormalForHalfTurn(normal, move.axis), color])
    );
  });
}

function rotateVectorQuarterTurn(vector, axis, direction) {
  if (axis === "x") {
    return direction > 0
      ? { x: vector.x, y: -vector.z, z: vector.y }
      : { x: vector.x, y: vector.z, z: -vector.y };
  }
  if (axis === "y") {
    return direction > 0
      ? { x: vector.z, y: vector.y, z: -vector.x }
      : { x: -vector.z, y: vector.y, z: vector.x };
  }
  return direction > 0
    ? { x: -vector.y, y: vector.x, z: vector.z }
    : { x: vector.y, y: -vector.x, z: vector.z };
}

function normalToVector(normal) {
  const [axis, sign] = normal.match(/^([xyz])(-?1)$/).slice(1);
  return { x: axis === "x" ? Number(sign) : 0, y: axis === "y" ? Number(sign) : 0, z: axis === "z" ? Number(sign) : 0 };
}

function vectorToNormal(vector) {
  if (vector.x) return `x${vector.x}`;
  if (vector.y) return `y${vector.y}`;
  return `z${vector.z}`;
}

function applyAlgorithmTurn(state, move) {
  const direction = Math.sign(move.turns);
  const turns = Math.abs(move.turns);
  state.filter((cubie) => moveLayers(move).includes(cubie[move.axis])).forEach((cubie) => {
    for (let turn = 0; turn < turns; turn += 1) {
      const position = rotateVectorQuarterTurn(cubie, move.axis, direction);
      cubie.x = position.x;
      cubie.y = position.y;
      cubie.z = position.z;
      cubie.stickers = Object.fromEntries(
        Object.entries(cubie.stickers).map(([normal, color]) => [
          vectorToNormal(rotateVectorQuarterTurn(normalToVector(normal), move.axis, direction)),
          color
        ])
      );
    }
  });
}

function isSolvedCubeState(state) {
  const faceColors = {};
  for (const cubie of state) {
    for (const [normal, color] of Object.entries(cubie.stickers)) {
      if (faceColors[normal] && faceColors[normal] !== color) return false;
      faceColors[normal] = color;
    }
  }
  return Object.keys(faceByNormal).every((normal) => faceColors[normal])
    && new Set(Object.values(faceColors)).size === 6;
}

function isSolvedUpToAuf(state) {
  const topTurn = parseAlgorithmNotation("U")[0];
  if (isSolvedCubeState(state)) return true;
  for (let turn = 0; turn < 3; turn += 1) {
    applyAlgorithmTurn(state, topTurn);
    if (isSolvedCubeState(state)) return true;
  }
  return false;
}

function getCenterColors(state) {
  const colors = {};
  state.filter((cubie) => Object.keys(cubie.stickers).length === 1).forEach((cubie) => {
    Object.entries(cubie.stickers).forEach(([normal, color]) => { colors[normal] = color; });
  });
  return colors;
}

function isFirstTwoLayersSolved(state) {
  const centerColors = getCenterColors(state);
  return state.filter((cubie) => cubie.y !== -1).every((cubie) =>
    Object.entries(cubie.stickers).every(([normal, color]) => centerColors[normal] === color)
  );
}

function isTopLayerOriented(state) {
  const topColor = getCenterColors(state)["y-1"];
  return state.filter((cubie) => cubie.y === -1)
    .every((cubie) => cubie.stickers["y-1"] === topColor);
}

function isTopEdgesOriented(state) {
  const topColor = getCenterColors(state)["y-1"];
  return state.filter((cubie) =>
    cubie.y === -1 && Object.keys(cubie.stickers).length === 2
  ).every((cubie) => cubie.stickers["y-1"] === topColor);
}

function isTopCornersSolved(state) {
  const centerColors = getCenterColors(state);
  return state.filter((cubie) =>
    cubie.y === -1 && Object.keys(cubie.stickers).length === 3
  ).every((cubie) =>
    Object.entries(cubie.stickers).every(([normal, color]) => centerColors[normal] === color)
  );
}

function isAlgorithmCaseSolved(record, state) {
  if (record.category === "F2L") return isFirstTwoLayersSolved(state);
  if (record.category === "OLL") return isTopLayerOriented(state);
  if (record.category === "CMLL") {
    if (isTopCornersSolved(state)) return true;
    const topTurn = parseAlgorithmNotation("U")[0];
    for (let turn = 0; turn < 3; turn += 1) {
      applyAlgorithmTurn(state, topTurn);
      if (isTopCornersSolved(state)) return true;
    }
    return false;
  }
  if (record.category === "2-Look OLL") return isTopEdgesOriented(state);
  return isSolvedUpToAuf(state);
}

function getAlgorithmTags(record) {
  const tags = [record.category.toLowerCase()];
  const ollNumber = record.category === "OLL" ? Number(record.caseLabel.match(/\d+/)?.[0]) : 0;
  if (record.category === "OLL" && ollNumber >= 21 && ollNumber <= 27) {
    tags.push("2-look-oll", "zz-last-layer");
  }
  if (record.category === "OLL" && [44, 45].includes(ollNumber)) tags.push("2-look-oll");
  if (record.category === "PLL") tags.push("zz-last-layer");
  if (record.category === "2-Look OLL") tags.push("2-look-oll");
  if (record.zzLastLayer) tags.push("zz-last-layer");
  return tags;
}

function getAlgorithmMethods(record) {
  if (record.methods) return record.methods;
  if (record.category === "Beginner") return ["Beginner"];
  if (record.category === "CMLL") return ["Roux"];
  if (record.category === "2-Look OLL") return ["CFOP"];
  const methodsForRecord = ["CFOP"];
  const ollNumber = record.category === "OLL" ? Number(record.caseLabel.match(/\d+/)?.[0]) : 0;
  if ((record.category === "OLL" && ollNumber >= 21 && ollNumber <= 27) || record.category === "PLL") {
    methodsForRecord.push("ZZ");
  }
  return methodsForRecord;
}

function getAlgorithmMethodLabel(record, methodNames) {
  if (methodNames.length === 1 && methodNames[0] === "Beginner") return "Beginner";
  if (record.category === "F2L") return "CFOP · F2L";
  if (record.category === "OLL") {
    return methodNames.includes("ZZ") ? "CFOP OLL · ZZ OCLL" : "CFOP · OLL";
  }
  if (record.category === "PLL") return "CFOP PLL · ZZ PLL";
  if (record.category === "CMLL") return "Roux · CMLL";
  return methodNames.includes("ZZ") ? "CFOP 2-Look OLL · ZZ" : "CFOP · 2-Look OLL";
}

function createAlgorithmRecords(sourceRecords) {
  sourceRecords.forEach((sourceRecord) => {
    let setupMoves = parseAlgorithmNotation(sourceRecord.setup || "");
    const candidates = sourceRecord.candidates?.length ? sourceRecord.candidates : [sourceRecord.notation];
    let selected = null;
    candidates.forEach((notation) => {
      if (selected) return;
      const moves = parseAlgorithmNotation(notation);
      if (!setupMoves.length) {
        selected = { notation, moves, setupMoves, setupVerified: null };
        return;
      }
      const state = createSolvedCube();
      setupMoves.forEach((move) => applyAlgorithmTurn(state, move));
      moves.forEach((move) => applyAlgorithmTurn(state, move));
      if (isAlgorithmCaseSolved(sourceRecord, state)) {
        selected = { notation, moves, setupMoves, setupVerified: true, setupDerived: false };
      }
    });

    if (!selected) {
      const notation = candidates[0] || sourceRecord.notation;
      const moves = parseAlgorithmNotation(notation);
      setupMoves = moves.slice().reverse().map((move) => ({ ...move, turns: -move.turns }));
      const state = createSolvedCube();
      setupMoves.forEach((move) => applyAlgorithmTurn(state, move));
      moves.forEach((move) => applyAlgorithmTurn(state, move));
      selected = {
        notation,
        moves,
        setupMoves,
        setupVerified: isAlgorithmCaseSolved(sourceRecord, state),
        setupDerived: true
      };
    }
    selected.notation = selected.moves.map(formatAlgorithmMove).join(" ");

    const methodsForRecord = getAlgorithmMethods(sourceRecord);
    const ollNumber = sourceRecord.category === "OLL"
      ? Number(sourceRecord.caseLabel.match(/\d+/)?.[0])
      : 0;
    const ollNames = {
      21: "H",
      22: "Pi",
      23: "Headlights",
      24: "T",
      25: "Bowtie",
      26: "Anti-Sune",
      27: "Sune"
    };
    const label = ollNames[ollNumber]
      ? `${sourceRecord.caseLabel} · ${ollNames[ollNumber]}`
      : sourceRecord.caseLabel;
    const method = getAlgorithmMethodLabel(sourceRecord, methodsForRecord);
    const purpose = sourceRecord.category === "Beginner"
      ? "A basic trigger to practice before adding it to a larger solve sequence."
      : selected.setupDerived
        ? `${sourceRecord.subgroup || sourceRecord.category} case. Its preview is generated from the selected source algorithm.`
        : selected.setupVerified === false
          ? `${sourceRecord.subgroup || sourceRecord.category} case. The setup could not be verified, so this is a move drill.`
        : `${sourceRecord.subgroup || sourceRecord.category} case. Follow the moves to solve the displayed setup.`;
    const id = sourceRecord.category === "OLL" && ollNumber === 27 ? "cfop-sune" : sourceRecord.id;
    const algorithm = {
      ...sourceRecord,
      id,
      label,
      caseName: sourceRecord.category === "Beginner" ? "" : label,
      method,
      methods: methodsForRecord,
      tags: getAlgorithmTags(sourceRecord),
      purpose,
      notation: selected.notation,
      moves: selected.moves,
      setup: selected.setupMoves.map(formatAlgorithmMove).join(" "),
      setupMoves: selected.setupMoves,
      setupVerified: selected.setupVerified,
      setupDerived: selected.setupDerived,
      isLastLayer: ["OLL", "PLL", "CMLL", "2-Look OLL"].includes(sourceRecord.category)
    };
    algorithmLibrary[id] = algorithm;
    algorithmCatalog.push(algorithm);
  });
}

const edgeOrientationAlgorithms = [
  {
    id: "2look-eoll-dot",
    category: "2-Look OLL",
    caseLabel: "EOLL · Dot",
    subgroup: "Four edges flipped",
    notation: "(F R U R' U' F') (f R U R' U' f')",
    candidates: ["(F R U R' U' F') (f R U R' U' f')"],
    setup: "f U R U' R' f' F U R U' R' F'",
    methods: ["CFOP"],
    source: "https://www.speedsolving.com/wiki/index.php?title=EOLL",
    sourceName: "Speedsolving Wiki"
  }
];

createAlgorithmRecords([
  ...starterAlgorithmData,
  ...(window.CUBE_ALGORITHM_DATA || []),
  ...edgeOrientationAlgorithms
]);

function formatAlgorithmMove(move) {
  if (Math.abs(move.turns) === 2) return `${move.face}2`;
  return `${move.face}${Math.sign(move.turns) === move.clockwiseDirection ? "" : "'"}`;
}

function describeAlgorithmMove(move) {
  const notation = formatAlgorithmMove(move);
  const direction = Math.sign(move.turns) === move.clockwiseDirection
    ? "clockwise"
    : "counter-clockwise";
  if (["x", "y", "z"].includes(move.face)) {
    return `Rotate the whole cube around the ${move.face}-axis${Math.abs(move.turns) === 2 ? " twice" : ` ${direction}`} (${notation}).`;
  }
  if (["M", "E", "S"].includes(move.face)) {
    const referenceFace = { M: "L", E: "D", S: "F" }[move.face];
    const sliceDirection = direction === "clockwise"
      ? `in the ${referenceFace}-face direction`
      : `opposite the ${referenceFace}-face direction`;
    return `Turn the middle slice ${sliceDirection}${Math.abs(move.turns) === 2 ? " twice" : ""} (${notation}).`;
  }
  const face = move.face[0].toUpperCase();
  const faceNames = { R: "right", L: "left", U: "top", D: "bottom", F: "front", B: "back" };
  const layerName = move.face.toLowerCase() === move.face || move.face.endsWith("w")
    ? " two layers"
    : " face";
  return `Turn the ${faceNames[face]}${layerName} ${Math.abs(move.turns) === 2 ? "twice" : direction} (${notation}).`;
}

function finishTurn(move) {
  if (!turnInProgress) return;
  applyHalfTurn(move);
  completedTurns += 1;
  renderCube();
  turnInProgress = false;
  cubeTurnButton.disabled = false;
  cubeProgress.textContent = completedTurns === checkerboardTurns.length
    ? "Checkerboard complete!"
    : `${completedTurns} / ${checkerboardTurns.length} turns to checkerboard`;
  if (completedTurns === checkerboardTurns.length) {
    showToast("Checkerboard pattern complete!");
  }
}

function turnCube() {
  if (turnInProgress) return;
  if (completedTurns === checkerboardTurns.length) {
    cubeState = createSolvedCube();
    completedTurns = 0;
    renderCube();
    cubeProgress.textContent = `0 / ${checkerboardTurns.length} turns to checkerboard`;
  }

  const move = checkerboardTurns[completedTurns];
  const activeLayer = stageLayerTurn(move);
  cubeModel.style.setProperty("--cube-view", cubeViewTransforms[move.face]);
  turnInProgress = true;
  cubeTurnButton.disabled = true;
  cubeProgress.textContent = `Turn ${completedTurns + 1} of ${checkerboardTurns.length}: ${move.face} face`;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    finishTurn(move);
    return;
  }

  activeLayer.addEventListener("animationend", (event) => {
    if (event.animationName === "cubeLayerTurn") finishTurn(move);
  }, { once: true });
  window.setTimeout(() => activeLayer.classList.add("active-turn"), 180);
  window.setTimeout(() => finishTurn(move), 900);
}

renderCube();
cubeTurnButton.addEventListener("click", turnCube);

const algorithmDialog = document.getElementById("algorithmDialog");
const algorithmCubeModel = document.getElementById("algorithmCubeModel");
const algorithmTurnChip = document.getElementById("algorithmTurnChip");
const algorithmStepCopy = document.getElementById("algorithmStepCopy");
const algorithmMoveList = document.getElementById("algorithmMoveList");
const algorithmPrevious = document.getElementById("algorithmPrevious");
const algorithmNext = document.getElementById("algorithmNext");
const algorithmReset = document.getElementById("algorithmReset");
let selectedAlgorithm = null;
let algorithmStepIndex = 0;
let algorithmMoveInProgress = false;
let algorithmCubeState = createSolvedCube();
let algorithmStageTimer;
let algorithmFinishTimer;
let algorithmReturnFocus = null;

document.querySelectorAll(".algorithm-preview-cube").forEach((model) => {
  renderCubeInto(model, createSolvedCube());
});

function updateAlgorithmPlayer() {
  const total = selectedAlgorithm.moves.length;
  const completed = algorithmStepIndex;
  if (completed === 0) {
    algorithmTurnChip.textContent = "Ready";
    algorithmStepCopy.textContent = selectedAlgorithm.setupVerified === false
      ? `The ${selectedAlgorithm.caseName} setup could not be verified. Cube starts solved for a move drill.`
      : selectedAlgorithm.caseName
        ? `Starting case: ${selectedAlgorithm.caseName}. Follow each move to solve it.`
        : "Start with the solved cube, then follow each move one at a time.";
  } else if (completed === total) {
    algorithmTurnChip.textContent = "Complete";
    algorithmStepCopy.textContent = `Algorithm complete! ${describeAlgorithmMove(selectedAlgorithm.moves[total - 1])}`;
  } else {
    algorithmTurnChip.textContent = `Step ${completed} / ${total}`;
    algorithmStepCopy.textContent = `Just completed: ${describeAlgorithmMove(selectedAlgorithm.moves[completed - 1])}`;
  }
  [...algorithmMoveList.children].forEach((item, index) => {
    const isCurrent = index === completed - 1;
    item.classList.toggle("is-current", isCurrent);
    if (isCurrent) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  });
  algorithmPrevious.disabled = algorithmMoveInProgress || completed === 0;
  algorithmNext.disabled = algorithmMoveInProgress || completed === total;
  algorithmReset.disabled = algorithmMoveInProgress;
}

function createAlgorithmStartState(algorithm) {
  const state = createSolvedCube();
  if (algorithm.setupVerified !== false) {
    (algorithm.setupMoves || []).forEach((move) => applyAlgorithmTurn(state, move));
  }
  return state;
}

function playAlgorithmMove(move, onComplete) {
  if (algorithmMoveInProgress) return;
  const activeLayers = stageCubeLayerTurn(algorithmCubeModel, algorithmCubeState, move);
  if (!activeLayers.length) throw new Error("Could not stage algorithm cube turn.");
  algorithmMoveInProgress = true;
  updateAlgorithmPlayer();
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    window.clearTimeout(algorithmStageTimer);
    window.clearTimeout(algorithmFinishTimer);
    applyAlgorithmTurn(algorithmCubeState, move);
    renderCubeInto(algorithmCubeModel, algorithmCubeState);
    algorithmMoveInProgress = false;
    onComplete();
    updateAlgorithmPlayer();
  };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    finish();
    return;
  }
  activeLayers.forEach((activeLayer) => activeLayer.addEventListener("animationend", (event) => {
    if (event.target === activeLayer && event.animationName === "cubeLayerTurn") finish();
  }));
  algorithmStageTimer = window.setTimeout(
    () => activeLayers.forEach((activeLayer) => activeLayer.classList.add("active-turn")),
    30
  );
  algorithmFinishTimer = window.setTimeout(finish, 850);
}

function openAlgorithm(algorithmId, trigger) {
  const algorithm = algorithmLibrary[algorithmId];
  if (!algorithm) {
    showToast("That algorithm could not be found.");
    return;
  }
  selectedAlgorithm = algorithm;
  algorithmStepIndex = 0;
  algorithmMoveInProgress = false;
  algorithmReturnFocus = trigger;
  algorithmCubeState = createAlgorithmStartState(algorithm);
  algorithmCubeModel.style.setProperty(
    "--cube-view",
    algorithm.isLastLayer ? cubeViewTransforms.top : cubeViewTransforms.front
  );
  renderCubeInto(algorithmCubeModel, algorithmCubeState);
  document.getElementById("algorithmMethod").textContent = algorithm.method;
  document.getElementById("algorithmTitle").textContent = algorithm.label;
  document.getElementById("algorithmPurpose").textContent = algorithm.purpose;
  document.getElementById("algorithmNotation").textContent = algorithm.notation;
  document.getElementById("algorithmSource").href = algorithm.source;
  document.getElementById("algorithmSource").textContent = `Check notation source (${algorithm.sourceName}) ↗`;
  algorithmMoveList.replaceChildren();
  algorithm.moves.forEach((move, index) => {
    const item = document.createElement("li");
    item.textContent = `${String(index + 1).padStart(2, "0")}  ${formatAlgorithmMove(move)}`;
    algorithmMoveList.appendChild(item);
  });
  updateAlgorithmPlayer();
  algorithmDialog.showModal();
  document.getElementById("algorithmNext").focus();
}

const algorithmGrid = document.getElementById("algorithmGrid");
const algorithmMethodFilter = document.getElementById("algorithmMethodFilter");
const algorithmPacks = document.getElementById("algorithmPacks");
const algorithmSearch = document.getElementById("algorithmSearch");
const algorithmResults = document.getElementById("algorithmResults");
const algorithmPagination = document.getElementById("algorithmPagination");
const algorithmPagePrevious = document.getElementById("algorithmPagePrevious");
const algorithmPageNext = document.getElementById("algorithmPageNext");
const algorithmPageStatus = document.getElementById("algorithmPageStatus");
const algorithmPackOptions = [
  { value: "all", label: "All algorithms" },
  { value: "F2L", label: "F2L" },
  { value: "OLL", label: "OLL" },
  { value: "PLL", label: "PLL" },
  { value: "CMLL", label: "CMLL" },
  { value: "2-look-oll", label: "2-Look OLL" },
  { value: "zz-last-layer", label: "ZZ Last Layer" },
  { value: "beginner", label: "Beginner" },
];
const algorithmPageSize = 12;
let algorithmPage = 0;
let selectedAlgorithmPack = "all";

function matchesAlgorithmPack(algorithm, pack) {
  if (pack === "all") return true;
  if (pack === "beginner") return algorithm.methods.includes("Beginner");
  if (pack === "2-look-oll" || pack === "zz-last-layer") return algorithm.tags.includes(pack);
  return algorithm.category === pack;
}

function getFilteredAlgorithms() {
  const method = algorithmMethodFilter.value;
  const query = algorithmSearch.value.trim().toLowerCase();
  return algorithmCatalog.filter((algorithm) => {
    if (method !== "all" && !algorithm.methods.includes(method)) return false;
    if (!matchesAlgorithmPack(algorithm, selectedAlgorithmPack)) return false;
    if (query) {
      const searchable = `${algorithm.label} ${algorithm.caseLabel} ${algorithm.subgroup} ${algorithm.notation}`.toLowerCase();
      if (!searchable.includes(query)) return false;
    }
    return true;
  });
}

function renderAlgorithmCard(algorithm) {
  const card = document.createElement("button");
  card.className = "algorithm-card";
  card.type = "button";
  card.dataset.algorithm = algorithm.id;
  card.setAttribute("aria-label", `Learn ${algorithm.label}: ${algorithm.notation}`);

  const cubeWrap = document.createElement("span");
  cubeWrap.className = "algorithm-card-cube";
  const cube = document.createElement("span");
  cube.className = "gan-cube algorithm-preview-cube";
  cube.setAttribute("aria-hidden", "true");
  cube.style.setProperty("--cube-view", algorithm.isLastLayer ? cubeViewTransforms.top : cubeViewTransforms.front);
  renderCubeInto(cube, createAlgorithmStartState(algorithm));
  cubeWrap.appendChild(cube);

  const copy = document.createElement("span");
  copy.className = "algorithm-card-copy";
  const meta = document.createElement("span");
  meta.className = "algorithm-card-meta";
  const tag = document.createElement("span");
  tag.className = "algorithm-tag";
  if (algorithm.methods.includes("Beginner")) tag.classList.add("beginner-tag");
  else if (algorithm.methods.includes("Roux")) tag.classList.add("roux-tag");
  else if (algorithm.methods.includes("ZZ") && !algorithm.methods.includes("CFOP")) tag.classList.add("zz-tag");
  else tag.classList.add("cfop-tag");
  tag.textContent = algorithm.method;
  const count = document.createElement("span");
  count.textContent = `${algorithm.moves.length} moves`;
  meta.append(tag, count);

  const title = document.createElement("strong");
  title.textContent = algorithm.label;
  const description = document.createElement("small");
  description.textContent = algorithm.purpose;
  const notation = document.createElement("span");
  notation.className = "algorithm-card-notation";
  notation.textContent = algorithm.notation;
  copy.append(meta, title, description, notation);
  card.append(cubeWrap, copy);
  card.addEventListener("click", () => openAlgorithm(algorithm.id, card));
  return card;
}

function renderAlgorithmCatalog() {
  const filtered = getFilteredAlgorithms();
  algorithmPacks.replaceChildren(...algorithmPackOptions.map((pack) => {
    const button = document.createElement("button");
    const count = algorithmCatalog.filter((algorithm) => matchesAlgorithmPack(algorithm, pack.value)).length;
    button.className = "algorithm-pack";
    if (pack.value === selectedAlgorithmPack) button.classList.add("is-selected");
    button.type = "button";
    button.setAttribute("aria-pressed", String(pack.value === selectedAlgorithmPack));
    const label = document.createElement("strong");
    label.textContent = pack.label;
    const caseCount = document.createElement("small");
    caseCount.textContent = `${count} ${count === 1 ? "case" : "cases"}`;
    button.append(label, caseCount);
    button.addEventListener("click", () => {
      selectedAlgorithmPack = pack.value;
      resetAlgorithmPage();
    });
    return button;
  }));
  const pageCount = Math.max(1, Math.ceil(filtered.length / algorithmPageSize));
  algorithmPage = Math.min(algorithmPage, pageCount - 1);
  const start = algorithmPage * algorithmPageSize;
  const visible = filtered.slice(start, start + algorithmPageSize);
  algorithmGrid.replaceChildren(...visible.map(renderAlgorithmCard));
  algorithmResults.textContent = filtered.length
    ? `Showing ${start + 1}–${Math.min(start + algorithmPageSize, filtered.length)} of ${filtered.length} algorithms`
    : "No matching algorithms.";
  algorithmPageStatus.textContent = `Page ${algorithmPage + 1} of ${pageCount}`;
  algorithmPagePrevious.disabled = algorithmPage === 0;
  algorithmPageNext.disabled = algorithmPage >= pageCount - 1;
  algorithmPagination.hidden = filtered.length <= algorithmPageSize;
}

function resetAlgorithmPage() {
  algorithmPage = 0;
  renderAlgorithmCatalog();
}

algorithmMethodFilter.addEventListener("change", resetAlgorithmPage);
algorithmSearch.addEventListener("input", resetAlgorithmPage);
algorithmPagePrevious.addEventListener("click", () => {
  if (algorithmPage > 0) {
    algorithmPage -= 1;
    renderAlgorithmCatalog();
  }
});
algorithmPageNext.addEventListener("click", () => {
  const pageCount = Math.ceil(getFilteredAlgorithms().length / algorithmPageSize);
  if (algorithmPage < pageCount - 1) {
    algorithmPage += 1;
    renderAlgorithmCatalog();
  }
});
renderAlgorithmCatalog();

algorithmNext.addEventListener("click", () => {
  if (!selectedAlgorithm || algorithmStepIndex >= selectedAlgorithm.moves.length) return;
  const move = selectedAlgorithm.moves[algorithmStepIndex];
  playAlgorithmMove(move, () => { algorithmStepIndex += 1; });
});
algorithmPrevious.addEventListener("click", () => {
  if (!selectedAlgorithm || algorithmStepIndex === 0) return;
  const previousMove = selectedAlgorithm.moves[algorithmStepIndex - 1];
  playAlgorithmMove({ ...previousMove, turns: -previousMove.turns }, () => { algorithmStepIndex -= 1; });
});
algorithmReset.addEventListener("click", () => {
  if (algorithmMoveInProgress) return;
  algorithmStepIndex = 0;
  algorithmCubeState = createAlgorithmStartState(selectedAlgorithm);
  renderCubeInto(algorithmCubeModel, algorithmCubeState);
  updateAlgorithmPlayer();
});
document.getElementById("algorithmClose").addEventListener("click", () => algorithmDialog.close());
algorithmDialog.addEventListener("close", () => {
  if (algorithmReturnFocus) algorithmReturnFocus.focus();
});
algorithmDialog.addEventListener("click", (event) => {
  if (event.target === algorithmDialog) algorithmDialog.close();
});

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("show"), 2200);
}

function generateScramble(length = 20) {
  const faces = ["R", "L", "U", "D", "F", "B"];
  const modifiers = ["", "'", "2"];
  const result = [];
  let previous = "";

  while (result.length < length) {
    const face = faces[Math.floor(Math.random() * faces.length)];
    if (face === previous || (["R", "L"].includes(face) && ["R", "L"].includes(previous)) ||
        (["U", "D"].includes(face) && ["U", "D"].includes(previous)) ||
        (["F", "B"].includes(face) && ["F", "B"].includes(previous))) {
      continue;
    }
    previous = face;
    result.push(face + modifiers[Math.floor(Math.random() * modifiers.length)]);
  }
  return result.join(" ");
}

document.querySelectorAll(".method-card").forEach((card) => {
  card.querySelector(".card-button").addEventListener("click", () => {
    const name = methods[card.dataset.method];
    showToast(`${name} learning path selected`);
  });
});

document.getElementById("startButton").addEventListener("click", () => {
  document.querySelector('[data-view="practice"]').click();
});

document.querySelectorAll("[data-home-view]").forEach((card) => {
  card.addEventListener("click", () => {
    document.querySelector(`.nav-link[data-view="${card.dataset.homeView}"]`).click();
  });
});

function updateNavIndicator(link = mainNav.querySelector(".nav-link.active")) {
  const navBounds = mainNav.getBoundingClientRect();
  const linkBounds = link.getBoundingClientRect();
  mainNav.style.setProperty("--nav-indicator-x", `${linkBounds.left - navBounds.left - mainNav.clientLeft}px`);
  mainNav.style.setProperty("--nav-indicator-width", `${linkBounds.width}px`);
}

const cornerDoodles = document.querySelector(".corner-doodles");
const baseDoodleButtons = [...cornerDoodles.querySelectorAll(".cube-doodle")];
let doodleButtons = [...baseDoodleButtons];
const learnView = document.getElementById("learn-view");
const miniGameStart = document.getElementById("miniGameStart");
const miniGameEnd = document.getElementById("miniGameEnd");
const miniGameStatus = document.getElementById("miniGameStatus");
const bossDoodleTemplate = document.getElementById("bossDoodleTemplate");
const doodleExplosionTemplate = document.getElementById("doodleExplosionTemplate");
const practiceButton = mainNav.querySelector('.nav-link[data-view="practice"]');
const doodleTimers = new WeakMap();
const miniGameButtonStates = new Map();
const miniGameDestroyedButtons = new Map();
const extraDoodleDesigns = [
  { className: "design-neon", badge: "✦" },
  { className: "design-candy", badge: "♥" },
  { className: "design-ice", badge: "❄" },
  { className: "design-sunset", badge: "★" },
  { className: "design-rainbow", badge: "◆" },
  { className: "design-comet", badge: "⚡" }
];
const miniGameWalkSpeed = 170;
const miniGameClimbSpeed = 62;
const bossSpeedMultiplier = 2;
const bossPopLimit = 6;
let miniGameSpawnTimeout = null;
let miniGameAnimationTimeout = null;
let miniGameMultiplyTimeout = null;
let miniGameFrame = 0;
let miniGameRunning = false;
let miniGameBossSpawned = false;
let miniGameMotion = [];
let lastMiniGameTimestamp = 0;
const maxMiniGameDoodles = 12;
const miniGameMelody = [
  523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46,
  523.25, 783.99, 659.25, 523.25, 587.33, 698.46, 659.25, 523.25
];
const miniGameBass = [130.81, 146.83, 174.61, 146.83];
let miniGameAudioContext = null;
let miniGameMusicGain = null;
let miniGameMusicTimer = null;
let miniGameMusicRequested = false;
let miniGameMusicStep = 0;

function playMiniGameTone(frequency, startAt, duration, type, volume) {
  const oscillator = miniGameAudioContext.createOscillator();
  const envelope = miniGameAudioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  envelope.gain.setValueAtTime(0.0001, startAt);
  envelope.gain.exponentialRampToValueAtTime(volume, startAt + 0.02);
  envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(envelope);
  envelope.connect(miniGameMusicGain);
  oscillator.addEventListener("ended", () => {
    oscillator.disconnect();
    envelope.disconnect();
  }, { once: true });
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.02);
}

function playMiniGameMusicStep() {
  if (!miniGameMusicRequested || !miniGameAudioContext || !miniGameMusicGain) return;
  const step = miniGameMusicStep;
  const startAt = miniGameAudioContext.currentTime + 0.02;
  playMiniGameTone(miniGameMelody[step], startAt, 0.19, "triangle", 0.16);
  if (step % 4 === 0) {
    playMiniGameTone(miniGameBass[step / 4], startAt, 0.72, "sine", 0.11);
  }
  miniGameMusicStep = (step + 1) % miniGameMelody.length;
}

function startMiniGameMusic() {
  const AudioContextConstructor = window.AudioContext;
  if (!AudioContextConstructor) {
    miniGameStatus.textContent = "This browser does not support mini-game music.";
    showToast("Mini-game music is not supported by this browser.");
    return;
  }

  if (!miniGameAudioContext) {
    miniGameAudioContext = new AudioContextConstructor();
    miniGameMusicGain = miniGameAudioContext.createGain();
    miniGameMusicGain.gain.value = 0;
    miniGameMusicGain.connect(miniGameAudioContext.destination);
  }

  miniGameMusicRequested = true;
  miniGameMusicStep = 0;
  miniGameAudioContext.resume().then(() => {
    if (!miniGameMusicRequested) return;
    miniGameMusicGain.gain.setTargetAtTime(0.18, miniGameAudioContext.currentTime, 0.06);
    playMiniGameMusicStep();
    miniGameMusicTimer = window.setInterval(playMiniGameMusicStep, 250);
  }).catch((error) => {
    miniGameMusicRequested = false;
    miniGameStatus.textContent = "Mini-game music could not start.";
    showToast("Mini-game music could not start. Check your browser audio settings.");
    console.error("Mini-game music failed to start.", error);
  });
}

function stopMiniGameMusic() {
  miniGameMusicRequested = false;
  if (miniGameMusicTimer !== null) {
    window.clearInterval(miniGameMusicTimer);
    miniGameMusicTimer = null;
  }
  if (!miniGameAudioContext || !miniGameMusicGain) return;
  miniGameMusicGain.gain.setTargetAtTime(0, miniGameAudioContext.currentTime, 0.04);
  window.setTimeout(() => {
    if (!miniGameMusicRequested && miniGameAudioContext.state === "running") {
      miniGameAudioContext.suspend().catch((error) => {
        console.error("Mini-game music failed to pause.", error);
      });
    }
  }, 160);
}

function disableNonGameButtons() {
  document.querySelectorAll("button:not(.cube-doodle):not(#miniGameEnd)").forEach((button) => {
    if (!miniGameButtonStates.has(button)) miniGameButtonStates.set(button, button.disabled);
    button.disabled = true;
  });
}

function restoreMiniGameButtons() {
  miniGameButtonStates.forEach((wasDisabled, button) => {
    if (button.isConnected) button.disabled = wasDisabled;
  });
  miniGameButtonStates.clear();
}

function restoreDestroyedMiniGameButtons() {
  miniGameDestroyedButtons.forEach((state, button) => {
    window.clearTimeout(state.cleanup);
    if (button.isConnected) {
      button.classList.remove("is-boss-destroying", "is-boss-destroyed");
    }
  });
  miniGameDestroyedButtons.clear();
}

function destroyMiniGameButton(button) {
  if (
    button === miniGameEnd ||
    button.classList.contains("cube-doodle") ||
    miniGameDestroyedButtons.has(button)
  ) return;

  const state = { top: button.getBoundingClientRect().top, cleanup: null };
  miniGameDestroyedButtons.set(button, state);
  button.classList.add("is-boss-destroying");
  miniGameMotion.forEach((doodle) => {
    if (doodle.targetPlatform === button) {
      doodle.targetPlatform = null;
      doodle.pathStage = "rest";
      doodle.nextHopAt = performance.now() + 180;
    }
  });
  state.cleanup = window.setTimeout(() => {
    button.classList.remove("is-boss-destroying");
    button.classList.add("is-boss-destroyed");
    state.cleanup = null;
  }, 420);
  miniGameStatus.textContent = "The mini-boss smashed a button!";
}

function clearDoodleTimers(doodle, keepReaction = false) {
  const timers = doodleTimers.get(doodle);
  if (!timers) return;
  Object.entries(timers).forEach(([name, timer]) => {
    if (timer !== null && !(keepReaction && name === "reaction")) {
      window.clearTimeout(timer);
      timers[name] = null;
    }
  });
  if (!keepReaction) doodleTimers.delete(doodle);
}

function endMiniGame(announce = true, keepPracticeFlag = false) {
  stopMiniGameMusic();
  if (miniGameSpawnTimeout !== null) window.clearTimeout(miniGameSpawnTimeout);
  if (miniGameAnimationTimeout !== null) window.clearTimeout(miniGameAnimationTimeout);
  if (miniGameMultiplyTimeout !== null) window.clearTimeout(miniGameMultiplyTimeout);
  if (miniGameFrame) window.cancelAnimationFrame(miniGameFrame);
  miniGameSpawnTimeout = null;
  miniGameAnimationTimeout = null;
  miniGameMultiplyTimeout = null;
  miniGameFrame = 0;
  miniGameRunning = false;
  miniGameBossSpawned = false;
  lastMiniGameTimestamp = 0;
  miniGameMotion = [];
  cornerDoodles.classList.remove("is-waiting", "is-spawning", "is-game-running");
  practiceButton.classList.remove("has-cube-flag");
  baseDoodleButtons.forEach((doodle) => {
    clearDoodleTimers(doodle, true);
    doodle.classList.remove("is-running", "is-climbing", "is-popping", "is-popped", "is-spawning", "is-cute", "is-falling", "is-merged");
    doodle.style.removeProperty("left");
    doodle.style.removeProperty("top");
    doodle.style.removeProperty("right");
    doodle.style.removeProperty("bottom");
  });
  doodleButtons.filter((doodle) => !baseDoodleButtons.includes(doodle)).forEach((doodle) => {
    clearDoodleTimers(doodle);
    doodle.remove();
  });
  doodleButtons = [...baseDoodleButtons];
  miniGameStart.hidden = false;
  miniGameStart.textContent = "Mini Game!";
  miniGameEnd.hidden = true;
  if (keepPracticeFlag) practiceButton.classList.add("has-cube-flag");
  miniGameStatus.textContent = announce ? "Mini game ended." : "";
  restoreDestroyedMiniGameButtons();
  restoreMiniGameButtons();
}

function loseMiniGame() {
  endMiniGame(false, true);
  miniGameStart.textContent = "Play Again!";
  miniGameStatus.textContent = "You lose! A cube planted its flag on Practice.";
  gameOverDialog.classList.remove("is-win");
  document.querySelector(".game-over-emblem").textContent = "🚩";
  document.querySelector(".game-over-kicker").textContent = "THE CUBES GOT THERE FIRST";
  document.getElementById("gameOverTitle").textContent = "YOU LOSE!";
  document.getElementById("gameOverCopy").textContent = "A flag now flies over Practice. Can you stop them next time?";
  gameOverDialog.showModal();
  gameOverReplay.focus();
}

function winMiniGame() {
  endMiniGame(false);
  miniGameStart.textContent = "Play Again!";
  miniGameStatus.textContent = "You win! The mini-boss ran out of lives.";
  gameOverDialog.classList.add("is-win");
  document.querySelector(".game-over-emblem").textContent = "🏆";
  document.querySelector(".game-over-kicker").textContent = "MINI-BOSS DEFEATED";
  document.getElementById("gameOverTitle").textContent = "YOU WIN!";
  document.getElementById("gameOverCopy").textContent = `The mini-boss ran out of lives after ${bossPopLimit} pops!`;
  gameOverDialog.showModal();
  gameOverReplay.focus();
}

function getVisibleClimbPlatforms() {
  return [...document.querySelectorAll("button:not(.cube-doodle)")]
    .filter((button) => {
      const bounds = button.getBoundingClientRect();
      return !miniGameDestroyedButtons.has(button)
        && bounds.width > 0
        && bounds.bottom > 0
        && bounds.top < window.innerHeight;
    })
    .sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top);
}

function getNextClimbPlatform(currentPlatform) {
  const destroyedState = currentPlatform && miniGameDestroyedButtons.get(currentPlatform);
  const currentTop = destroyedState
    ? destroyedState.top
    : currentPlatform
      ? currentPlatform.getBoundingClientRect().top
      : window.innerHeight + 1;
  const nextButton = getVisibleClimbPlatforms().find((button) => (
    button.getBoundingClientRect().top < currentTop - 10
  ));
  if (nextButton) return nextButton;

  const practiceBounds = practiceButton.getBoundingClientRect();
  return practiceBounds.width > 0 ? practiceButton : null;
}

function getDoodlePlatformPosition(element, platform, lane = 0.5) {
  const bounds = platform.getBoundingClientRect();
  const maxX = Math.max(0, window.innerWidth - element.offsetWidth);
  const availableWidth = bounds.width - element.offsetWidth;
  const platformX = availableWidth > 0
    ? bounds.left + availableWidth * lane
    : bounds.left + availableWidth / 2;
  return {
    x: Math.max(0, Math.min(maxX, platformX)),
    y: Math.max(0, bounds.top - element.offsetHeight + 8)
  };
}

function animateMiniGame(timestamp) {
  if (!miniGameRunning) return;
  const delta = lastMiniGameTimestamp
    ? Math.min((timestamp - lastMiniGameTimestamp) / 1000, 0.05)
    : 0;
  lastMiniGameTimestamp = timestamp;

  miniGameMotion.forEach((doodle) => {
    if (!miniGameRunning || doodle.element.classList.contains("is-popped")) return;
    if (doodle.isFalling) {
      const bottom = Math.max(0, window.innerHeight - doodle.element.offsetHeight - 4);
      doodle.y = Math.min(bottom, doodle.y + 720 * delta);
      doodle.element.style.top = `${doodle.y}px`;
      if (doodle.y >= bottom) {
        doodle.isFalling = false;
        doodle.platform = null;
        doodle.targetPlatform = null;
        startDoodlePopSequence(doodle.element);
      }
      return;
    }

    if (!doodle.targetPlatform && timestamp >= doodle.nextHopAt) {
      doodle.targetPlatform = getNextClimbPlatform(doodle.platform);
      if (doodle.targetPlatform) {
        doodle.pathStage = "walk";
        doodle.element.classList.remove("is-climbing");
      } else {
        doodle.nextHopAt = timestamp + 500;
      }
    }

    if (doodle.targetPlatform) {
      const target = getDoodlePlatformPosition(doodle.element, doodle.targetPlatform, doodle.lane);
      if (doodle.pathStage === "walk") {
        const difference = target.x - doodle.x;
        const step = miniGameWalkSpeed * doodle.speedMultiplier * delta;
        if (Math.abs(difference) <= step) {
          doodle.x = target.x;
          doodle.pathStage = "climb";
          doodle.element.classList.add("is-climbing");
        } else {
          doodle.x += Math.sign(difference) * step;
        }
      } else if (doodle.y > target.y) {
        doodle.y = Math.max(target.y, doodle.y - miniGameClimbSpeed * doodle.speedMultiplier * delta);
      } else {
        doodle.y = Math.min(target.y, doodle.y + miniGameClimbSpeed * doodle.speedMultiplier * delta);
      }

      if (doodle.pathStage === "climb" && Math.abs(doodle.y - target.y) < 1) {
        doodle.x = target.x;
        doodle.y = target.y;
        doodle.platform = doodle.targetPlatform;
        doodle.targetPlatform = null;
        doodle.pathStage = "rest";
        doodle.element.classList.remove("is-climbing");
        if (doodle.platform === practiceButton) {
          loseMiniGame();
          return;
        }
        if (doodle.element.classList.contains("is-boss")) {
          destroyMiniGameButton(doodle.platform);
        }
        doodle.nextHopAt = timestamp + 350 + Math.random() * 250;
      }
    }

    doodle.element.style.left = `${doodle.x}px`;
    doodle.element.style.top = `${doodle.y}px`;
  });

  if (!miniGameRunning) return;
  miniGameFrame = window.requestAnimationFrame(animateMiniGame);
}

function startMiniGame() {
  if (miniGameSpawnTimeout !== null || miniGameRunning) return;
  miniGameBossSpawned = false;
  disableNonGameButtons();
  startMiniGameMusic();
  practiceButton.classList.remove("has-cube-flag");
  baseDoodleButtons.forEach((doodle) => {
    clearDoodleTimers(doodle, true);
    doodle.classList.remove("is-popping", "is-popped", "is-spawning", "is-cute", "is-falling", "is-climbing", "is-merged");
    doodle.style.removeProperty("left");
    doodle.style.removeProperty("top");
    doodle.style.removeProperty("right");
    doodle.style.removeProperty("bottom");
  });
  miniGameStart.hidden = true;
  miniGameEnd.hidden = false;
  miniGameStatus.textContent = "The cubes are getting ready!";
  cornerDoodles.classList.add("is-waiting");

  miniGameSpawnTimeout = window.setTimeout(() => {
    miniGameSpawnTimeout = null;
    if (!learnView.classList.contains("active")) {
      endMiniGame(false);
      return;
    }

    miniGameMotion = baseDoodleButtons.map((element, index) => {
      const lane = (index + 1) / (baseDoodleButtons.length + 1);
      const size = element.offsetWidth;
      const x = Math.max(0, Math.min(window.innerWidth - size, (window.innerWidth - size) * lane));
      const y = Math.max(0, window.innerHeight - element.offsetHeight - 4);
      const doodle = {
        element,
        platform: null,
        targetPlatform: null,
        pathStage: "walk",
        lane,
        x,
        y,
        speedMultiplier: 1,
        isFalling: false,
        nextHopAt: performance.now() + index * 160
      };
      element.style.left = `${doodle.x}px`;
      element.style.top = `${doodle.y}px`;
      element.style.right = "auto";
      element.style.bottom = "auto";
      element.classList.add("is-running");
      return doodle;
    });

    cornerDoodles.classList.remove("is-waiting");
    cornerDoodles.classList.add("is-spawning", "is-game-running");
    miniGameAnimationTimeout = window.setTimeout(() => {
      cornerDoodles.classList.remove("is-spawning");
      miniGameAnimationTimeout = null;
    }, 650);
    miniGameRunning = true;
    miniGameStatus.textContent = "Mini game started! The cubes are climbing across the buttons.";
    miniGameFrame = window.requestAnimationFrame(animateMiniGame);
    miniGameMultiplyTimeout = window.setTimeout(multiplyDoodles, 1450);
  }, 1000);
}

function spawnDoodleExplosion(doodle, isFinal = false) {
  const explosion = doodleExplosionTemplate.content.firstElementChild.cloneNode(true);
  const bounds = doodle.getBoundingClientRect();
  const size = isFinal ? 150 : 88;
  explosion.classList.toggle("is-final", isFinal);
  explosion.style.left = `${Math.max(0, Math.min(window.innerWidth - size, bounds.left + bounds.width / 2 - size / 2))}px`;
  explosion.style.top = `${Math.max(0, Math.min(window.innerHeight - size, bounds.top + bounds.height / 2 - size / 2))}px`;
  cornerDoodles.appendChild(explosion);
  window.setTimeout(() => explosion.remove(), isFinal ? 950 : 740);
}

function startDoodlePopSequence(doodle) {
  const timers = doodleTimers.get(doodle);
  if (!timers) return;
  const motion = miniGameRunning
    ? miniGameMotion.find((item) => item.element === doodle)
    : null;
  doodle.classList.remove("is-falling", "is-climbing", "is-running");
  doodle.classList.add("is-popping");
  if (motion) {
    motion.isFalling = false;
    motion.targetPlatform = null;
    motion.nextHopAt = Number.POSITIVE_INFINITY;
  }
  if (motion && doodle.classList.contains("is-boss")) {
    motion.popCount = (motion.popCount || 0) + 1;
    const isFinalPop = motion.popCount >= bossPopLimit;
    spawnDoodleExplosion(doodle, isFinalPop);
    miniGameStatus.textContent = `Mini-boss hit ${motion.popCount}/${bossPopLimit}!`;
    if (isFinalPop) {
      timers.pop = window.setTimeout(() => {
        if (!doodle.isConnected) return;
        miniGameMotion = miniGameMotion.filter((item) => item !== motion);
        doodleButtons = doodleButtons.filter((item) => item !== doodle);
        clearDoodleTimers(doodle);
        doodle.remove();
        winMiniGame();
      }, 420);
      return;
    }
  }
  timers.pop = window.setTimeout(() => {
    if (!doodle.isConnected) return;
    doodle.classList.remove("is-popping");
    doodle.classList.add("is-popped");
    timers.respawn = window.setTimeout(() => {
      if (!doodle.isConnected) return;
      doodle.classList.remove("is-popped");
      const motion = miniGameMotion.find((item) => item.element === doodle);
      if (miniGameRunning && motion) {
        motion.x = Math.max(0, Math.min(window.innerWidth - doodle.offsetWidth, motion.x));
        motion.y = Math.max(0, window.innerHeight - doodle.offsetHeight - 4);
        motion.platform = null;
        motion.targetPlatform = null;
        motion.pathStage = "walk";
        motion.isFalling = false;
        motion.nextHopAt = performance.now() + 120;
        doodle.style.left = `${motion.x}px`;
        doodle.style.top = `${motion.y}px`;
        doodle.classList.add("is-running");
      } else {
        doodle.style.removeProperty("left");
        doodle.style.removeProperty("top");
        doodle.style.removeProperty("right");
        doodle.style.removeProperty("bottom");
      }
      doodle.classList.add("is-spawning");
      timers.spawnCleanup = window.setTimeout(() => {
        doodle.classList.remove("is-spawning");
        timers.spawnCleanup = null;
      }, 650);
    }, 2000);
  }, 420);
}

function fallDoodleToBottom(doodle) {
  const bounds = doodle.getBoundingClientRect();
  const bottom = Math.max(0, window.innerHeight - doodle.offsetHeight - 4);
  const startTop = bounds.top;
  doodle.style.left = `${bounds.left}px`;
  doodle.style.top = `${startTop}px`;
  doodle.style.right = "auto";
  doodle.style.bottom = "auto";

  if (bottom <= startTop + 4) {
    doodle.classList.remove("is-falling");
    startDoodlePopSequence(doodle);
    return;
  }

  const startedAt = performance.now();
  const duration = Math.min(1000, Math.max(300, ((bottom - startTop) / 720) * 1000));
  function animateFall(timestamp) {
    if (!doodle.isConnected || !doodle.classList.contains("is-falling")) return;
    if (cornerDoodles.hidden || !learnView.classList.contains("active")) return;
    const progress = Math.min(1, (timestamp - startedAt) / duration);
    doodle.style.top = `${startTop + (bottom - startTop) * progress * progress}px`;
    if (progress < 1) {
      window.requestAnimationFrame(animateFall);
      return;
    }
    doodle.classList.remove("is-falling");
    startDoodlePopSequence(doodle);
  }
  window.requestAnimationFrame(animateFall);
}

function wireDoodle(doodle) {
  doodleTimers.set(doodle, {
    pop: null,
    respawn: null,
    reaction: null,
    reactionCleanup: null,
    spawnCleanup: null
  });
  doodle.addEventListener("click", () => {
    clearDoodleTimers(doodle);
    const timers = {
      pop: null,
      respawn: null,
      reaction: null,
      reactionCleanup: null,
      spawnCleanup: null
    };
    doodleTimers.set(doodle, timers);
    doodle.classList.remove("is-popping", "is-popped", "is-cute", "is-spawning", "is-falling", "is-climbing");
    void doodle.offsetWidth;
    const motion = miniGameRunning
      ? miniGameMotion.find((item) => item.element === doodle)
      : null;
    if (motion) {
      motion.isFalling = true;
      motion.targetPlatform = null;
      motion.nextHopAt = Number.POSITIVE_INFINITY;
      doodle.classList.add("is-falling");
    } else {
      doodle.classList.add("is-falling");
      fallDoodleToBottom(doodle);
    }
    timers.reaction = window.setTimeout(() => {
      if (cornerDoodles.hidden || !learnView.classList.contains("active") || !doodle.isConnected) return;
      doodle.classList.remove("is-popping", "is-popped", "is-falling");
      doodle.classList.add("is-cute");
      timers.reactionCleanup = window.setTimeout(() => {
        doodle.classList.remove("is-cute");
        timers.reactionCleanup = null;
      }, 900);
    }, 5000);
  });
}

baseDoodleButtons.forEach(wireDoodle);

function multiplyDoodles() {
  if (!miniGameRunning) return;

  const candidates = miniGameMotion.filter((doodle) => (
    !doodle.isFalling && !doodle.element.classList.contains("is-popped")
  ));
  if (!miniGameBossSpawned && candidates.length > 1 && Math.random() < 0.3) {
    mergeDoodles(candidates);
    miniGameStatus.textContent = `Two cubes merged into a mini-boss! Its cute design is 20% bigger and climbs ${Math.round((bossSpeedMultiplier - 1) * 100)}% faster.`;
  } else if (doodleButtons.length < maxMiniGameDoodles) {
    const designIndex = doodleButtons.filter((element) => element.classList.contains("cube-doodle-clone")).length;
    const source = baseDoodleButtons[designIndex % baseDoodleButtons.length];
    const design = extraDoodleDesigns[designIndex % extraDoodleDesigns.length];
    const clone = source.cloneNode(true);
    clone.classList.remove(
      "cube-doodle-top-right", "cube-doodle-bottom-left", "cube-doodle-bottom-right",
      "is-popping", "is-popped", "is-cute", "is-spawning", "is-running", "is-climbing", "is-merged"
    );
    clone.classList.add("cube-doodle-clone", "is-running", "is-spawning", design.className);
    const badge = document.createElement("span");
    badge.className = "doodle-badge";
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = design.badge;
    clone.appendChild(badge);
    cornerDoodles.appendChild(clone);
    wireDoodle(clone);

    const lane = ((doodleButtons.length * 0.37) % 0.75) + 0.12;
    const size = clone.offsetWidth;
    const doodle = {
      element: clone,
      platform: null,
      targetPlatform: null,
      pathStage: "walk",
      lane,
      x: Math.max(0, Math.min(window.innerWidth - size, (window.innerWidth - size) * lane)),
      y: Math.max(0, window.innerHeight - clone.offsetHeight - 4),
      speedMultiplier: 1,
      isFalling: false,
      nextHopAt: performance.now() + 120
    };
    clone.style.left = `${doodle.x}px`;
    clone.style.top = `${doodle.y}px`;
    clone.style.right = "auto";
    clone.style.bottom = "auto";
    miniGameMotion.push(doodle);
    doodleButtons.push(clone);
    doodleTimers.get(clone).spawnCleanup = window.setTimeout(() => {
      clone.classList.remove("is-spawning");
      doodleTimers.get(clone).spawnCleanup = null;
    }, 650);
    miniGameStatus.textContent = `The cubes multiplied! ${doodleButtons.length} cubes are climbing.`;
  }

  miniGameMultiplyTimeout = window.setTimeout(multiplyDoodles, 1450);
}

function mergeDoodles(candidates) {
  miniGameBossSpawned = true;
  const first = candidates[Math.floor(Math.random() * candidates.length)];
  const remaining = candidates.filter((doodle) => doodle !== first);
  const second = remaining[Math.floor(Math.random() * remaining.length)];
  const absorbed = new Set([first, second]);
  const absorbedElements = new Set([first.element, second.element]);
  const x = (first.x + second.x) / 2;
  const y = (first.y + second.y) / 2;

  miniGameMotion = miniGameMotion.filter((doodle) => !absorbed.has(doodle));
  doodleButtons = doodleButtons.filter((element) => !absorbedElements.has(element));
  absorbedElements.forEach((element) => {
    clearDoodleTimers(element);
    if (baseDoodleButtons.includes(element)) {
      element.classList.remove("is-running", "is-climbing", "is-popping", "is-popped");
      element.classList.add("is-merged");
    } else {
      element.remove();
    }
  });

  const boss = bossDoodleTemplate.content.firstElementChild.cloneNode(true);
  boss.setAttribute("aria-label", "Mini-boss dragon cube: the fastest climber");
  boss.classList.add("cube-doodle-clone", "is-running", "is-spawning", "is-boss");
  cornerDoodles.appendChild(boss);
  wireDoodle(boss);

  const maxX = Math.max(0, window.innerWidth - boss.offsetWidth);
  const bossMotion = {
    element: boss,
    platform: null,
    targetPlatform: null,
    pathStage: "walk",
    lane: maxX ? Math.max(0, Math.min(1, x / maxX)) : 0.5,
    x: Math.max(0, Math.min(maxX, x)),
    y: Math.max(0, Math.min(window.innerHeight - boss.offsetHeight, y)),
    speedMultiplier: bossSpeedMultiplier,
    popCount: 0,
    isFalling: false,
    nextHopAt: performance.now() + 120
  };
  boss.style.left = `${bossMotion.x}px`;
  boss.style.top = `${bossMotion.y}px`;
  boss.style.right = "auto";
  boss.style.bottom = "auto";
  miniGameMotion.push(bossMotion);
  doodleButtons.push(boss);
  doodleTimers.get(boss).spawnCleanup = window.setTimeout(() => {
    boss.classList.remove("is-spawning");
    doodleTimers.get(boss).spawnCleanup = null;
  }, 650);
}

miniGameStart.addEventListener("click", startMiniGame);
miniGameEnd.addEventListener("click", () => endMiniGame());
document.getElementById("gameOverClose").addEventListener("click", () => gameOverDialog.close());
gameOverReplay.addEventListener("click", () => {
  gameOverDialog.close("replay");
  startMiniGame();
  miniGameEnd.focus();
});
gameOverDialog.addEventListener("close", () => {
  if (gameOverDialog.returnValue !== "replay") miniGameStart.focus();
});
gameOverDialog.addEventListener("click", (event) => {
  if (event.target === gameOverDialog) gameOverDialog.close();
});

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    const view = link.dataset.view;
    cornerDoodles.hidden = view !== "learn";
    if (view !== "learn") endMiniGame(false);
    document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
    link.classList.add("active");
    updateNavIndicator(link);
    document.querySelectorAll(".page-view").forEach((page) => page.classList.remove("active"));
    if (view === "learn") document.getElementById("learn-view").classList.add("active");
    if (view === "practice") document.getElementById("practice-view").classList.add("active");
    if (view === "algorithms") document.getElementById("algorithms-view").classList.add("active");
    if (view === "timer") document.getElementById("timer-view").classList.add("active");
  });
});

updateNavIndicator();
window.addEventListener("resize", () => updateNavIndicator());

document.getElementById("themeButton").addEventListener("click", () => {
  document.body.classList.toggle("dark");
});

const bigTimer = document.getElementById("bigTimer");
const timerValue = document.getElementById("timerValue");
const timerHint = document.getElementById("timerHint");
const timerScramble = document.getElementById("timerScramble");
let timerRunning = false;
let timerStart = 0;
let timerInterval;
let solveTimes = [];

function formatTime(seconds) {
  return seconds.toFixed(2);
}

function stopTimer() {
  timerRunning = false;
  clearInterval(timerInterval);
  const elapsed = (performance.now() - timerStart) / 1000;
  solveTimes.unshift(elapsed);
  bigTimer.classList.remove("running");
  timerHint.textContent = "Press Space or click to start";
  renderTimes();
  timerScramble.textContent = generateScramble();
  showToast(`Solve time: ${formatTime(elapsed)} seconds`);
}

function startTimer() {
  timerRunning = true;
  timerStart = performance.now();
  bigTimer.classList.add("running");
  timerHint.textContent = "Press Space or click to stop";
  timerInterval = setInterval(() => {
    timerValue.textContent = formatTime((performance.now() - timerStart) / 1000);
  }, 31);
}

function renderTimes() {
  const list = document.getElementById("timeList");
  const count = document.getElementById("solveCount");
  const best = document.getElementById("bestTime");
  const mean = document.getElementById("sessionMean");
  count.textContent = solveTimes.length;
  best.textContent = solveTimes.length ? formatTime(Math.min(...solveTimes)) : "—";
  mean.textContent = solveTimes.length
    ? formatTime(solveTimes.reduce((sum, time) => sum + time, 0) / solveTimes.length)
    : "—";
  list.innerHTML = solveTimes.length
    ? solveTimes.map((time) => `<li><strong>${formatTime(time)}</strong></li>`).join("")
    : `<li class="empty-times">No solves yet</li>`;
}

bigTimer.addEventListener("click", () => timerRunning ? stopTimer() : startTimer());
document.getElementById("timerShuffleButton").addEventListener("click", () => {
  timerScramble.textContent = generateScramble();
});
document.getElementById("timerPreviousScramble").addEventListener("click", () => showToast("Using the previous scramble"));
document.getElementById("clearTimes").addEventListener("click", () => {
  solveTimes = [];
  renderTimes();
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Space" && !["INPUT", "TEXTAREA", "BUTTON"].includes(event.target.tagName)) {
    event.preventDefault();
    timerRunning ? stopTimer() : startTimer();
  }
});
