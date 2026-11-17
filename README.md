# Delivery Route Optimizer

A browser-based algorithm explorer for comparing approaches to the Traveling Salesperson Problem (TSP). Enter cities and their travel times to see each algorithm's route, total travel time, and time-complexity estimate.

## Features

- Compare brute force, greedy, dynamic programming, and backtracking.
- Select a starting city and edit the travel-time matrix.
- View each algorithm's route and a short explanation of its approach.
- Supports 2–7 cities for an interactive comparison.

## Run locally

No dependencies, build step, or server are required.

1. Download or clone this project.
2. Open `index.html` in a modern web browser.
3. On first load, click **Reset example** to populate the default cities and matrix.

## Use

1. Enter 2–7 unique city names separated by commas.
2. Choose a start city.
3. Edit the travel-time matrix. Values must be non-negative, and the diagonal must be zero.
4. Select **Analyze routes**.
5. Use the result tabs to compare the algorithms.

The route starts at the selected city, visits every other city once, and returns to the start. Travel times are treated as directed: the value from city A to B can differ from B to A. The algorithms do not require a symmetric matrix.

## Algorithms

| Algorithm | Approach | Time complexity shown |
| --- | --- | --- |
| Brute force | Checks every ordering; returns an optimal route. | `O(n!)` |
| Greedy | Repeatedly visits the nearest unvisited city; may not be optimal. | `O(n²)` |
| Dynamic programming | Stores best costs for subsets of visited cities; returns an optimal route. | `O(n² · 2ⁿ)` |
| Backtracking | Searches recursively and prunes branches that cannot improve the best route found. | Factorial worst case, with pruning |

## Project files

- `index.html` — page structure and controls
- `styles.css` — responsive layout and visual styling
- `script.js` — matrix handling and route algorithms

## Notes

The delivery performance figures and route illustration on the page are presentation content; results are calculated from the city and matrix values you enter. The page loads its hero images from Unsplash, so those images require an internet connection.
