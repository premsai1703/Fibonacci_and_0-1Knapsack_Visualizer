"use strict";

// Shared animation speed map used by both visualizers.
const SPEED_MS = {
    slow: 360,
    medium: 160,
    fast: 60
};

const FIB_COMPLEXITY = {
    recursion: "Time: O(2^n), Space: O(n)",
    memoization: "Time: O(n), Space: O(n)",
    tabulation: "Time: O(n), Space: O(n)"
};

const FIB_MODE_HINT = {
    recursion: "Pure recursion expands both branches every time, so repeated subproblems quickly multiply.",
    memoization: "Memoization keeps recursion style but saves solved states in cache to avoid repeated work.",
    tabulation: "Tabulation starts from base cases and builds the answer iteratively from left to right."
};

const elements = {
    root: document.documentElement,
    themeToggle: document.getElementById("theme-toggle"),
    liveFocusTitle: document.getElementById("live-focus-title"),
    liveFocusText: document.getElementById("live-focus-text"),

    fibNInput: document.getElementById("fib-n-input"),
    fibModeButtons: Array.from(document.querySelectorAll("#fib-section .mode-btn")),
    fibSpeed: document.getElementById("fib-speed"),
    fibStart: document.getElementById("fib-start"),
    fibReset: document.getElementById("fib-reset"),
    fibError: document.getElementById("fib-error"),
    fibOps: document.getElementById("fib-ops"),
    fibCalls: document.getElementById("fib-calls"),
    fibRepeated: document.getElementById("fib-repeated"),
    fibResult: document.getElementById("fib-result"),
    fibComplexity: document.getElementById("fib-complexity"),
    fibComparisonBars: document.getElementById("fib-comparison-bars"),
    fibTree: document.getElementById("fib-tree"),
    fibStateArea: document.getElementById("fib-state-area"),
    fibStepDetail: document.getElementById("fib-step-detail"),

    knapsackItemCount: document.getElementById("knapsack-item-count"),
    knapsackWeights: document.getElementById("knapsack-weights"),
    knapsackValues: document.getElementById("knapsack-values"),
    knapsackCapacity: document.getElementById("knapsack-capacity"),
    knapsackSpeed: document.getElementById("knapsack-speed"),
    knapsackStart: document.getElementById("knapsack-start"),
    knapsackReset: document.getElementById("knapsack-reset"),
    knapsackError: document.getElementById("knapsack-error"),
    knapsackOps: document.getElementById("knapsack-ops"),
    knapsackCells: document.getElementById("knapsack-cells"),
    knapsackResult: document.getElementById("knapsack-result"),
    knapsackTableWrap: document.getElementById("knapsack-table-wrap"),
    knapsackDetail: document.getElementById("knapsack-detail"),
    knapsackSelected: document.getElementById("knapsack-selected")
};

const fibState = {
    mode: "recursion",
    operations: 0,
    calls: 0,
    repeated: 0,
    running: false,
    token: null
};

const knapsackState = {
    operations: 0,
    cells: 0,
    running: false,
    token: null,
    activeCell: null
};

initializeApp();

function initializeApp() {
    bindEvents();
    applyInitialTheme();
    setFibMode("recursion");
    resetFibDisplay();
    resetKnapsackDisplay();
    renderFibComplexityBars(readFibN());
    updateLiveFocus("Ready", "Choose a visualizer and press Start to watch Dynamic Programming decisions unfold.");
}

function bindEvents() {
    elements.themeToggle.addEventListener("click", toggleTheme);

    elements.fibModeButtons.forEach((button) => {
        button.addEventListener("click", () => {
            if (fibState.running) {
                return;
            }
            setFibMode(button.dataset.mode);
            renderFibComplexityBars(readFibN());
        });
    });

    elements.fibNInput.addEventListener("input", () => {
        const n = readFibN();
        renderFibComplexityBars(n);
    });

    elements.fibStart.addEventListener("click", handleFibStart);
    elements.fibReset.addEventListener("click", handleFibReset);

    elements.knapsackStart.addEventListener("click", handleKnapsackStart);
    elements.knapsackReset.addEventListener("click", handleKnapsackReset);
}

function applyInitialTheme() {
    const saved = localStorage.getItem("dp-theme");
    const theme = saved === "dark" ? "dark" : "light";
    setTheme(theme);
}

function toggleTheme() {
    const next = elements.root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    setTheme(next);
}

function setTheme(theme) {
    elements.root.setAttribute("data-theme", theme);
    elements.themeToggle.textContent = theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode";
    localStorage.setItem("dp-theme", theme);
}

function updateLiveFocus(title, text) {
    elements.liveFocusTitle.textContent = title;
    elements.liveFocusText.textContent = text;
}

function showError(target, message) {
    target.textContent = message;
}

function clearError(target) {
    target.textContent = "";
}

function formatNumber(value) {
    return Number(value).toLocaleString();
}

function createRunToken(stateObject) {
    cancelRun(stateObject);
    const token = { cancelled: false };
    stateObject.token = token;
    stateObject.running = true;
    return token;
}

function cancelRun(stateObject) {
    if (stateObject.token) {
        stateObject.token.cancelled = true;
    }
    stateObject.token = null;
    stateObject.running = false;
}

function assertActive(token) {
    if (!token || token.cancelled) {
        throw new Error("cancelled");
    }
}

function sleep(ms) {
    return new Promise((resolve) => {
        window.setTimeout(resolve, ms);
    });
}

async function waitForStep(speedElement, token) {
    assertActive(token);
    const delay = SPEED_MS[speedElement.value] || SPEED_MS.medium;
    await sleep(delay);
    assertActive(token);
}

function setFibMode(mode) {
    fibState.mode = mode;
    elements.fibModeButtons.forEach((button) => {
        button.classList.toggle("is-active", button.dataset.mode === mode);
    });
    elements.fibComplexity.textContent = FIB_COMPLEXITY[mode] || "Time: O(n)";
    elements.fibStepDetail.textContent = FIB_MODE_HINT[mode] || "Choose Start to begin.";
    updateLiveFocus("Fibonacci Mode Updated", FIB_MODE_HINT[mode] || "");
}

function readFibN() {
    const value = Number(elements.fibNInput.value);
    if (!Number.isFinite(value)) {
        return 0;
    }
    return Math.min(15, Math.max(0, Math.floor(value)));
}

function estimateRecursiveCalls(n) {
    if (n <= 1) {
        return 1;
    }

    const calls = Array.from({ length: n + 1 }, () => 0);
    calls[0] = 1;
    calls[1] = 1;
    for (let i = 2; i <= n; i += 1) {
        calls[i] = calls[i - 1] + calls[i - 2] + 1;
    }
    return calls[n];
}

function estimateMemoCalls(n) {
    if (n <= 1) {
        return 1;
    }
    return (2 * n) - 1;
}

function estimateTabulationOps(n) {
    return Math.max(1, n + 1);
}

function renderFibComplexityBars(n) {
    const values = [
        { key: "recursion", label: "Recursion", value: estimateRecursiveCalls(n) },
        { key: "memoization", label: "Memoization", value: estimateMemoCalls(n) },
        { key: "tabulation", label: "Tabulation", value: estimateTabulationOps(n) }
    ];

    const maxValue = Math.max(...values.map((item) => item.value), 1);
    elements.fibComparisonBars.innerHTML = "";

    values.forEach((item) => {
        const row = document.createElement("div");
        row.className = "bar-row";

        const label = document.createElement("span");
        label.className = "bar-label";
        label.textContent = item.label;

        const track = document.createElement("div");
        track.className = "bar-track";

        const fill = document.createElement("div");
        fill.className = `bar-fill ${item.key}`;
        fill.style.width = `${Math.max((item.value / maxValue) * 100, 3)}%`;
        track.appendChild(fill);

        const count = document.createElement("span");
        count.className = "bar-value";
        count.textContent = `${formatNumber(item.value)} est. ops`;

        row.append(label, track, count);
        elements.fibComparisonBars.appendChild(row);
    });
}

function updateFibMetrics() {
    elements.fibOps.textContent = formatNumber(fibState.operations);
    elements.fibCalls.textContent = formatNumber(fibState.calls);
    elements.fibRepeated.textContent = formatNumber(fibState.repeated);
}

function setFibControlsRunning(isRunning) {
    elements.fibStart.disabled = isRunning;
    elements.fibNInput.disabled = isRunning;
    elements.fibSpeed.disabled = isRunning;
    elements.fibModeButtons.forEach((button) => {
        button.disabled = isRunning;
    });
}

function appendFibTreeLine(text, depth, extraClassList) {
    const line = document.createElement("div");
    line.className = "tree-line";
    if (Array.isArray(extraClassList)) {
        extraClassList.forEach((className) => line.classList.add(className));
    }
    line.style.setProperty("--depth", String(depth));
    line.textContent = text;
    elements.fibTree.appendChild(line);
    elements.fibTree.scrollTop = elements.fibTree.scrollHeight;
    return line;
}

function setActiveFibLine(line) {
    const previous = elements.fibTree.querySelector(".active-step");
    if (previous) {
        previous.classList.remove("active-step");
    }
    line.classList.add("active-step");
}

function resetFibDisplay() {
    fibState.operations = 0;
    fibState.calls = 0;
    fibState.repeated = 0;
    elements.fibResult.textContent = "-";
    elements.fibTree.innerHTML = "";
    elements.fibStateArea.innerHTML = "";
    elements.fibStepDetail.textContent = FIB_MODE_HINT[fibState.mode];

    const treeNote = document.createElement("p");
    treeNote.className = "empty-note";
    treeNote.textContent = "Step events will appear here when you start the animation.";
    elements.fibTree.appendChild(treeNote);

    const stateNote = document.createElement("p");
    stateNote.className = "empty-note";
    stateNote.textContent = "State visualization will be shown here.";
    elements.fibStateArea.appendChild(stateNote);

    updateFibMetrics();
}

function renderRepeatedTags(container, repeatedSet) {
    container.innerHTML = "";
    if (repeatedSet.size === 0) {
        const note = document.createElement("span");
        note.className = "tag";
        note.textContent = "No repeated states yet";
        container.appendChild(note);
        return;
    }

    Array.from(repeatedSet)
        .sort((a, b) => a - b)
        .forEach((value) => {
            const tag = document.createElement("span");
            tag.className = "tag repeat";
            tag.textContent = `f(${value})`;
            container.appendChild(tag);
        });
}

function prepareFibRun(n) {
    fibState.operations = 0;
    fibState.calls = 0;
    fibState.repeated = 0;
    elements.fibResult.textContent = "-";
    elements.fibTree.innerHTML = "";
    elements.fibStateArea.innerHTML = "";
    elements.fibStepDetail.textContent = `Preparing ${fibState.mode} for n = ${n}.`;
    updateFibMetrics();
    renderFibComplexityBars(n);
}

async function runFibRecursion(n, token) {
    const repeatedStates = new Set();
    const frequency = new Map();

    const explain = document.createElement("p");
    explain.className = "empty-note";
    explain.textContent = "Repeated subproblems are tagged below.";
    const tags = document.createElement("div");
    tags.className = "tag-wrap";
    elements.fibStateArea.append(explain, tags);
    renderRepeatedTags(tags, repeatedStates);

    const solve = async (k, depth) => {
        assertActive(token);

        fibState.calls += 1;
        fibState.operations += 1;

        const nextFreq = (frequency.get(k) || 0) + 1;
        frequency.set(k, nextFreq);

        const callLine = appendFibTreeLine(`call f(${k})`, depth, ["call-line"]);
        setActiveFibLine(callLine);

        if (nextFreq > 1) {
            fibState.repeated += 1;
            repeatedStates.add(k);
            callLine.classList.add("repeated");
            renderRepeatedTags(tags, repeatedStates);
            elements.fibStepDetail.textContent = `f(${k}) is repeated. Overlapping subproblem detected.`;
        } else {
            elements.fibStepDetail.textContent = `Expanding f(${k}) at depth ${depth}.`;
        }

        updateFibMetrics();
        await waitForStep(elements.fibSpeed, token);

        let value;
        if (k <= 1) {
            value = k;
        } else {
            const left = await solve(k - 1, depth + 1);
            const right = await solve(k - 2, depth + 1);
            value = left + right;
        }

        fibState.operations += 1;
        const returnLine = appendFibTreeLine(`return f(${k}) = ${value}`, depth, ["return-line"]);
        setActiveFibLine(returnLine);
        elements.fibStepDetail.textContent = `Resolved f(${k}) = ${value}.`;
        updateFibMetrics();
        await waitForStep(elements.fibSpeed, token);

        return value;
    };

    return solve(n, 0);
}

function buildMemoCacheView(n) {
    const cacheGrid = document.createElement("div");
    cacheGrid.className = "cache-grid";

    const map = new Map();
    for (let i = 0; i <= n; i += 1) {
        const cell = document.createElement("div");
        cell.className = "cache-cell";
        cell.dataset.key = String(i);

        const key = document.createElement("span");
        key.className = "key";
        key.textContent = `f(${i})`;

        const value = document.createElement("span");
        value.className = "value";
        value.textContent = "-";

        cell.append(key, value);
        cacheGrid.appendChild(cell);
        map.set(i, cell);
    }

    return { cacheGrid, map };
}

function markCacheState(cacheMap, key, value, mode) {
    cacheMap.forEach((cell) => {
        cell.classList.remove("active", "hit", "write");
    });

    const cell = cacheMap.get(key);
    if (!cell) {
        return;
    }

    cell.classList.add("active");
    if (mode) {
        cell.classList.add(mode);
    }

    const valueNode = cell.querySelector(".value");
    if (valueNode && value !== null) {
        valueNode.textContent = String(value);
    }
}

async function runFibMemoization(n, token) {
    const intro = document.createElement("p");
    intro.className = "empty-note";
    intro.textContent = "Each state is computed once. Revisited states become cache hits.";

    const { cacheGrid, map } = buildMemoCacheView(n);
    elements.fibStateArea.append(intro, cacheGrid);

    const memo = {};
    const frequency = new Map();

    const solve = async (k, depth) => {
        assertActive(token);

        fibState.calls += 1;
        fibState.operations += 1;

        const nextFreq = (frequency.get(k) || 0) + 1;
        frequency.set(k, nextFreq);

        const callLine = appendFibTreeLine(`visit f(${k})`, depth, ["call-line"]);
        setActiveFibLine(callLine);
        if (nextFreq > 1) {
            fibState.repeated += 1;
            callLine.classList.add("repeated");
        }

        markCacheState(map, k, null, "active");
        elements.fibStepDetail.textContent = `Checking cache for f(${k}).`;
        updateFibMetrics();
        await waitForStep(elements.fibSpeed, token);

        if (Object.prototype.hasOwnProperty.call(memo, k)) {
            fibState.operations += 1;
            markCacheState(map, k, memo[k], "hit");

            const hitLine = appendFibTreeLine(`cache hit f(${k}) = ${memo[k]}`, depth, ["cache-hit-line"]);
            setActiveFibLine(hitLine);
            elements.fibStepDetail.textContent = `Cache hit: f(${k}) = ${memo[k]}.`;
            updateFibMetrics();
            await waitForStep(elements.fibSpeed, token);

            return memo[k];
        }

        let value;
        if (k <= 1) {
            value = k;
        } else {
            const left = await solve(k - 1, depth + 1);
            const right = await solve(k - 2, depth + 1);
            value = left + right;
        }

        memo[k] = value;
        fibState.operations += 1;
        markCacheState(map, k, value, "write");

        const writeLine = appendFibTreeLine(`cache write f(${k}) = ${value}`, depth, ["cache-write-line"]);
        setActiveFibLine(writeLine);
        elements.fibStepDetail.textContent = `Stored f(${k}) in cache.`;
        updateFibMetrics();
        await waitForStep(elements.fibSpeed, token);

        return value;
    };

    return solve(n, 0);
}

function buildTabulationView(n) {
    const row = document.createElement("div");
    row.className = "tab-row";

    const cells = [];
    for (let i = 0; i <= n; i += 1) {
        const cell = document.createElement("div");
        cell.className = "tab-cell";

        const index = document.createElement("span");
        index.className = "index";
        index.textContent = `f(${i})`;

        const value = document.createElement("span");
        value.className = "value";
        value.textContent = "-";

        cell.append(index, value);
        row.appendChild(cell);
        cells.push(cell);
    }

    return { row, cells };
}

function markTabCell(cells, index, value, mode) {
    cells.forEach((cell) => {
        cell.classList.remove("active");
    });

    const cell = cells[index];
    if (!cell) {
        return;
    }

    cell.classList.add("active");
    if (mode === "filled") {
        cell.classList.add("filled");
    }

    const valueNode = cell.querySelector(".value");
    if (valueNode && value !== null) {
        valueNode.textContent = String(value);
    }
}

async function runFibTabulation(n, token) {
    const intro = document.createElement("p");
    intro.className = "empty-note";
    intro.textContent = "States are filled left to right from base cases.";

    const { row, cells } = buildTabulationView(n);
    elements.fibStateArea.append(intro, row);

    const dp = Array.from({ length: n + 1 }, () => 0);

    for (let i = 0; i <= n; i += 1) {
        assertActive(token);

        fibState.calls += 1;
        fibState.operations += 1;

        if (i === 0) {
            dp[i] = 0;
            elements.fibStepDetail.textContent = "Base case: f(0) = 0.";
            appendFibTreeLine("dp[0] = 0", 0, ["return-line"]);
        } else if (i === 1) {
            dp[i] = 1;
            elements.fibStepDetail.textContent = "Base case: f(1) = 1.";
            appendFibTreeLine("dp[1] = 1", 0, ["return-line"]);
        } else {
            dp[i] = dp[i - 1] + dp[i - 2];
            elements.fibStepDetail.textContent = `dp[${i}] = dp[${i - 1}] + dp[${i - 2}] = ${dp[i]}.`;
            appendFibTreeLine(`dp[${i}] = ${dp[i]}`, 0, ["return-line"]);
        }

        markTabCell(cells, i, dp[i], "filled");
        updateFibMetrics();
        await waitForStep(elements.fibSpeed, token);
    }

    return dp[n];
}

async function handleFibStart() {
    if (fibState.running) {
        return;
    }

    const nRaw = Number(elements.fibNInput.value);
    if (!Number.isInteger(nRaw) || nRaw < 0 || nRaw > 15) {
        showError(elements.fibError, "Enter an integer n between 0 and 15.");
        return;
    }

    const n = nRaw;

    if (fibState.mode === "recursion" && n > 10) {
        showError(
            elements.fibError,
            "Recursion call trees grow very quickly. For clear visualization, use n <= 10 or switch to memoization/tabulation."
        );
        return;
    }

    clearError(elements.fibError);

    const token = createRunToken(fibState);
    setFibControlsRunning(true);
    prepareFibRun(n);

    updateLiveFocus("Fibonacci Running", `Mode: ${fibState.mode}. Tracking operations and intermediate states for n = ${n}.`);

    try {
        let result = 0;
        if (fibState.mode === "recursion") {
            result = await runFibRecursion(n, token);
        } else if (fibState.mode === "memoization") {
            result = await runFibMemoization(n, token);
        } else {
            result = await runFibTabulation(n, token);
        }

        assertActive(token);
        elements.fibResult.textContent = String(result);
        elements.fibStepDetail.textContent = `Completed ${fibState.mode} for n = ${n}. Final value: ${result}.`;
        updateLiveFocus("Fibonacci Completed", `Result f(${n}) = ${result}. Compare operation counts to see DP benefits.`);
    } catch (error) {
        if (error.message !== "cancelled") {
            showError(elements.fibError, "An unexpected Fibonacci error occurred.");
            // Logging helps debugging while keeping UI messages simple.
            console.error(error);
        }
    } finally {
        if (fibState.token === token) {
            fibState.token = null;
            fibState.running = false;
        }
        setFibControlsRunning(false);
    }
}

function handleFibReset() {
    cancelRun(fibState);
    setFibControlsRunning(false);
    clearError(elements.fibError);
    resetFibDisplay();
    renderFibComplexityBars(readFibN());
    updateLiveFocus("Fibonacci Reset", "Visualization was reset. Choose a mode and press Start.");
}

function parseIntegerArray(rawText) {
    const cleaned = rawText.trim();
    if (!cleaned) {
        return { ok: false, message: "Array input cannot be empty." };
    }

    const parts = cleaned.split(",").map((part) => part.trim()).filter(Boolean);
    const values = [];

    for (const part of parts) {
        if (!/^-?\d+$/.test(part)) {
            return { ok: false, message: `Invalid number: ${part}` };
        }
        values.push(Number(part));
    }

    return { ok: true, values };
}

function parseKnapsackInput() {
    const itemCount = Number(elements.knapsackItemCount.value);
    const capacity = Number(elements.knapsackCapacity.value);

    if (!Number.isInteger(itemCount) || itemCount < 1 || itemCount > 8) {
        return { ok: false, message: "Number of items must be an integer between 1 and 8." };
    }

    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 20) {
        return { ok: false, message: "Capacity must be an integer between 1 and 20." };
    }

    const weightsParsed = parseIntegerArray(elements.knapsackWeights.value);
    if (!weightsParsed.ok) {
        return { ok: false, message: `Weights error: ${weightsParsed.message}` };
    }

    const valuesParsed = parseIntegerArray(elements.knapsackValues.value);
    if (!valuesParsed.ok) {
        return { ok: false, message: `Values error: ${valuesParsed.message}` };
    }

    const weights = weightsParsed.values;
    const values = valuesParsed.values;

    if (weights.length !== itemCount || values.length !== itemCount) {
        return {
            ok: false,
            message: `Item count is ${itemCount}, but weights has ${weights.length} and values has ${values.length}.`
        };
    }

    if (weights.some((weight) => weight <= 0)) {
        return { ok: false, message: "All weights must be positive integers." };
    }

    if (values.some((value) => value < 0)) {
        return { ok: false, message: "Values must be zero or positive integers." };
    }

    return {
        ok: true,
        itemCount,
        capacity,
        weights,
        values
    };
}

function updateKnapsackMetrics(maxValue) {
    elements.knapsackOps.textContent = formatNumber(knapsackState.operations);
    elements.knapsackCells.textContent = formatNumber(knapsackState.cells);
    if (typeof maxValue === "number") {
        elements.knapsackResult.textContent = String(maxValue);
    }
}

function setKnapsackControlsRunning(isRunning) {
    elements.knapsackStart.disabled = isRunning;
    elements.knapsackItemCount.disabled = isRunning;
    elements.knapsackWeights.disabled = isRunning;
    elements.knapsackValues.disabled = isRunning;
    elements.knapsackCapacity.disabled = isRunning;
    elements.knapsackSpeed.disabled = isRunning;
}

function setTablePlaceholder(message) {
    elements.knapsackTableWrap.innerHTML = "";
    const note = document.createElement("p");
    note.className = "empty-note";
    note.textContent = message;
    note.style.margin = "0";
    note.style.padding = "0.7rem";
    elements.knapsackTableWrap.appendChild(note);
}

function resetKnapsackDisplay() {
    knapsackState.operations = 0;
    knapsackState.cells = 0;
    knapsackState.activeCell = null;

    elements.knapsackResult.textContent = "-";
    elements.knapsackDetail.textContent = "Press Start to begin table filling.";
    elements.knapsackSelected.innerHTML = "";

    const emptySelection = document.createElement("li");
    emptySelection.className = "empty-note";
    emptySelection.textContent = "Selected items will appear here after backtracking.";
    elements.knapsackSelected.appendChild(emptySelection);

    setTablePlaceholder("DP table will appear here once the animation starts.");
    updateKnapsackMetrics();
}

function buildKnapsackTable(itemCount, capacity) {
    const table = document.createElement("table");
    table.className = "dp-table";

    const header = document.createElement("thead");
    const headerRow = document.createElement("tr");

    const firstHeader = document.createElement("th");
    firstHeader.textContent = "i/w";
    headerRow.appendChild(firstHeader);

    for (let w = 0; w <= capacity; w += 1) {
        const capHeader = document.createElement("th");
        capHeader.textContent = String(w);
        headerRow.appendChild(capHeader);
    }

    header.appendChild(headerRow);
    table.appendChild(header);

    const body = document.createElement("tbody");
    const refs = Array.from({ length: itemCount + 1 }, () => Array.from({ length: capacity + 1 }, () => null));

    for (let i = 0; i <= itemCount; i += 1) {
        const row = document.createElement("tr");

        const rowLabel = document.createElement("th");
        rowLabel.textContent = String(i);
        row.appendChild(rowLabel);

        for (let w = 0; w <= capacity; w += 1) {
            const cell = document.createElement("td");
            cell.dataset.row = String(i);
            cell.dataset.capacity = String(w);
            cell.textContent = "0";
            row.appendChild(cell);
            refs[i][w] = cell;
        }

        body.appendChild(row);
    }

    table.appendChild(body);
    elements.knapsackTableWrap.innerHTML = "";
    elements.knapsackTableWrap.appendChild(table);

    return refs;
}

function markActiveKnapsackCell(cell) {
    if (knapsackState.activeCell) {
        knapsackState.activeCell.classList.remove("cell-active");
    }

    knapsackState.activeCell = cell;
    cell.classList.add("cell-active");
    cell.scrollIntoView({ block: "nearest", inline: "nearest" });
}

function renderSelectedItems(items) {
    elements.knapsackSelected.innerHTML = "";
    if (items.length === 0) {
        const empty = document.createElement("li");
        empty.className = "empty-note";
        empty.textContent = "No items selected (capacity too small or values are zero).";
        elements.knapsackSelected.appendChild(empty);
        return;
    }

    items.forEach((item) => {
        const li = document.createElement("li");
        li.textContent = `Item ${item.index}: weight ${item.weight}, value ${item.value}`;
        elements.knapsackSelected.appendChild(li);
    });
}

async function runKnapsackAnimation(config, token) {
    const { itemCount, capacity, weights, values } = config;
    const dp = Array.from({ length: itemCount + 1 }, () => Array.from({ length: capacity + 1 }, () => 0));
    const refs = buildKnapsackTable(itemCount, capacity);

    for (let i = 0; i <= itemCount; i += 1) {
        for (let w = 0; w <= capacity; w += 1) {
            assertActive(token);

            const cell = refs[i][w];
            cell.classList.remove("choice-include", "choice-exclude");
            markActiveKnapsackCell(cell);

            let detail = "";

            if (i === 0 || w === 0) {
                dp[i][w] = 0;
                detail = `Base case at row ${i}, capacity ${w}: value is 0.`;
            } else if (weights[i - 1] <= w) {
                const includeValue = values[i - 1] + dp[i - 1][w - weights[i - 1]];
                const excludeValue = dp[i - 1][w];

                if (includeValue > excludeValue) {
                    dp[i][w] = includeValue;
                    cell.classList.add("choice-include");
                    detail = `Cell (${i}, ${w}): include item ${i} => ${includeValue}, exclude => ${excludeValue}. Choose include.`;
                } else {
                    dp[i][w] = excludeValue;
                    cell.classList.add("choice-exclude");
                    detail = `Cell (${i}, ${w}): include item ${i} => ${includeValue}, exclude => ${excludeValue}. Choose exclude.`;
                }
            } else {
                dp[i][w] = dp[i - 1][w];
                cell.classList.add("choice-exclude");
                detail = `Cell (${i}, ${w}): item ${i} too heavy (weight ${weights[i - 1]}). Copy above value ${dp[i][w]}.`;
            }

            elements.knapsackDetail.textContent = detail;
            await waitForStep(elements.knapsackSpeed, token);

            cell.textContent = String(dp[i][w]);
            cell.classList.add("cell-computed");

            knapsackState.operations += 1;
            knapsackState.cells += 1;
            updateKnapsackMetrics(dp[itemCount][capacity]);

            await waitForStep(elements.knapsackSpeed, token);
        }
    }

    let w = capacity;
    const selected = [];

    elements.knapsackDetail.textContent = "Table complete. Backtracking to find selected items.";
    await waitForStep(elements.knapsackSpeed, token);

    for (let i = itemCount; i > 0; i -= 1) {
        assertActive(token);

        const cell = refs[i][w];
        markActiveKnapsackCell(cell);
        cell.classList.add("cell-solution");

        if (dp[i][w] !== dp[i - 1][w]) {
            const chosen = {
                index: i,
                weight: weights[i - 1],
                value: values[i - 1]
            };
            selected.push(chosen);
            elements.knapsackDetail.textContent = `Select item ${i} (weight ${chosen.weight}, value ${chosen.value}).`;
            w -= chosen.weight;
        } else {
            elements.knapsackDetail.textContent = `Skip item ${i}; optimal value unchanged.`;
        }

        await waitForStep(elements.knapsackSpeed, token);
    }

    refs[0][Math.max(0, w)].classList.add("cell-solution");
    selected.reverse();
    renderSelectedItems(selected);

    return {
        maxValue: dp[itemCount][capacity],
        selected
    };
}

async function handleKnapsackStart() {
    if (knapsackState.running) {
        return;
    }

    const parsed = parseKnapsackInput();
    if (!parsed.ok) {
        showError(elements.knapsackError, parsed.message);
        return;
    }

    clearError(elements.knapsackError);
    knapsackState.operations = 0;
    knapsackState.cells = 0;
    elements.knapsackResult.textContent = "-";
    elements.knapsackSelected.innerHTML = "";
    updateKnapsackMetrics();

    const token = createRunToken(knapsackState);
    setKnapsackControlsRunning(true);
    updateLiveFocus(
        "Knapsack Running",
        "Filling each DP cell with include/exclude decisions and then tracing the final selected items."
    );

    try {
        const result = await runKnapsackAnimation(parsed, token);
        assertActive(token);

        elements.knapsackResult.textContent = String(result.maxValue);
        elements.knapsackDetail.textContent = `Done. Optimal value = ${result.maxValue}. Selected ${result.selected.length} item(s).`;
        updateLiveFocus("Knapsack Completed", "DP table is filled. Final path highlights the selected items.");
    } catch (error) {
        if (error.message !== "cancelled") {
            showError(elements.knapsackError, "An unexpected Knapsack error occurred.");
            console.error(error);
        }
    } finally {
        if (knapsackState.token === token) {
            knapsackState.token = null;
            knapsackState.running = false;
        }
        setKnapsackControlsRunning(false);
    }
}

function handleKnapsackReset() {
    cancelRun(knapsackState);
    setKnapsackControlsRunning(false);
    clearError(elements.knapsackError);
    resetKnapsackDisplay();
    updateLiveFocus("Knapsack Reset", "Inputs and table were reset. Press Start to animate a new run.");
}
