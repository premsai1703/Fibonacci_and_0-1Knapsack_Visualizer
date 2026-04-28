# Dynamic Programming Visualizer

An interactive, browser-only web app that visualizes Dynamic Programming concepts step-by-step using plain HTML, CSS, and JavaScript.

## Features

- Fibonacci visualization with three approaches:
	- Recursion (with repeated subproblem highlighting)
	- Memoization / Top-down DP (with cache updates and cache hits)
	- Tabulation / Bottom-up DP (with iterative state filling)
- 0/1 Knapsack visualization:
	- Animated DP table filling
	- Include vs exclude decision log
	- Backtracking to show final selected items
- Shared learning controls:
	- Start button
	- Reset button
	- Speed control (slow, medium, fast)
- Extra UX features:
	- Light/Dark mode toggle
	- Total operations counters
	- Explanation side panel with complexity comparisons

## Run

No installation is needed.

1. Open `index.html` in any modern browser.
2. Choose a mode and click **Start**.

## Sample Inputs

### Fibonacci

- `n = 8`

### Knapsack

- Number of items: `4`
- Weights: `1,3,4,5`
- Values: `1,4,5,7`
- Capacity: `7`

Expected optimal value for sample knapsack input: `9`.

## Input Limits (for smooth animation)

- Fibonacci `n`: `0` to `15`
- Fibonacci recursion visualization cap: `n <= 10` (to keep call trees readable)
- Knapsack items: `1` to `8`
- Knapsack capacity: `1` to `20`

## Files

- `index.html` - Layout and UI structure
- `styles.css` - Visual design, colors, responsive layout, and animation states
- `script.js` - Visualization logic, DP computation steps, and interaction handling
