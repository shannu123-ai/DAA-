const defaultCities = ["A", "B", "C", "D", "E"];
const defaultMatrix = [
  [0, 18, 26, 15, 22],
  [18, 0, 20, 11, 24],
  [26, 20, 0, 17, 13],
  [15, 11, 17, 0, 19],
  [22, 24, 13, 19, 0],
];

const state = {
  cities: [...defaultCities],
  matrix: defaultMatrix.map((row) => [...row]),
  startIndex: 0,
};

const form = document.getElementById("route-form");
const citiesInput = document.getElementById("cities-input");
const startCitySelect = document.getElementById("start-city");
const matrixContainer = document.getElementById("matrix-container");
const errorBox = document.getElementById("error-message");
const liveSummary = document.getElementById("live-summary");
const resultsContainer = document.getElementById("results");
const resetButton = document.getElementById("reset-btn");

const tabs = [...document.querySelectorAll(".tab-button")];
const tabBar = document.getElementById("tab-bar");
const algorithmOrder = ["brute-force", "greedy", "dynamic-programming", "backtracking"];

function setError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
  errorBox.classList.add("error");
  liveSummary.textContent = "";
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  })[character]);
}

function clearError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
  errorBox.classList.remove("error");
}

function formatCityList(cities) {
  return cities.map((city) => city.trim()).filter(Boolean);
}

function generateMatrix(cities, fallback) {
  const next = cities.map((_, rowIndex) =>
    cities.map((__, colIndex) => {
      if (rowIndex === colIndex) return 0;
      const existing = fallback?.[rowIndex]?.[colIndex];
      if (typeof existing === "number" && !Number.isNaN(existing)) {
        return existing;
      }
      return rowIndex === colIndex ? 0 : 10 + (rowIndex + colIndex) * 3;
    })
  );
  return next;
}

function syncCitiesToMatrix() {
  const cities = formatCityList(citiesInput.value.split(","));

  if (cities.length < 2) {
    setError("Please enter at least 2 cities.");
    return;
  }

  const uniqueCities = [...new Set(cities)];
  if (uniqueCities.length !== cities.length) {
    setError("City names must be unique.");
    return;
  }

  if (cities.length > 7) {
    setError("Please enter between 2 and 7 cities for a fast, interactive comparison.");
    return;
  }

  const expanded = generateMatrix(cities, state.matrix);
  state.cities = cities;
  state.matrix = expanded;
  state.startIndex = Math.min(state.startIndex, cities.length - 1);
  renderStartOptions();
  renderMatrix();
  solveAlgorithms();
  clearError();
}

function renderStartOptions() {
  startCitySelect.innerHTML = state.cities
    .map((city, index) => `<option value="${index}">${escapeHtml(city)}</option>`)
    .join("");
  startCitySelect.value = String(state.startIndex);
}

function renderMatrix() {
  const headings = ["<th></th>", ...state.cities.map((city) => `<th>${escapeHtml(city)}</th>`)].join("");
  const rows = state.matrix
    .map((row, rowIndex) => {
      const cells = row
        .map((value, colIndex) => `
          <td>
            <input
              type="number"
              min="0"
              step="1"
              data-row="${rowIndex}"
              data-col="${colIndex}"
              value="${Number(value)}"
            />
          </td>
        `)
        .join("");
      return `<tr><th>${escapeHtml(state.cities[rowIndex])}</th>${cells}</tr>`;
    })
    .join("");

  matrixContainer.innerHTML = `
    <table class="matrix-table">
      <thead>
        <tr>${headings}</tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function buildStateFromForm() {
  const cityList = formatCityList(citiesInput.value.split(","));

  if (cityList.length < 2) {
    throw new Error("Please enter at least 2 cities.");
  }

  const uniqueCities = [...new Set(cityList)];
  if (uniqueCities.length !== cityList.length) {
    throw new Error("City names must be unique.");
  }

  if (cityList.length > 7) {
    throw new Error("Please enter between 2 and 7 cities for a fast interactive demo.");
  }

  const startIndex = Number.parseInt(startCitySelect.value, 10);
  if (Number.isNaN(startIndex) || startIndex < 0 || startIndex >= cityList.length) {
    throw new Error("The start city must be one of the cities in the list.");
  }

  const matrix = cityList.map((_, rowIndex) =>
    cityList.map((__, colIndex) => {
      const input = document.querySelector(`input[data-row="${rowIndex}"][data-col="${colIndex}"]`);
      const value = Number.parseFloat(input?.value ?? "0");
      if (!Number.isFinite(value) || value < 0) {
        throw new Error(`Travel time for ${cityList[rowIndex]} → ${cityList[colIndex]} must be a non-negative number.`);
      }
      return value;
    })
  );

  for (let i = 0; i < cityList.length; i += 1) {
    if (matrix[i][i] !== 0) {
      throw new Error("The diagonal of the travel-time matrix must be 0 for every city.");
    }
  }

  state.cities = cityList;
  state.matrix = matrix;
  state.startIndex = startIndex;
  return { cities: cityList, matrix, startIndex };
}

function formatRoute(routeIndices, cities) {
  return routeIndices.map((index) => cities[index]).join(" → ");
}

function getBestRouteFromPermutations(matrix, startIndex) {
  const citiesCount = matrix.length;
  const otherCities = Array.from({ length: citiesCount }, (_, index) => index).filter((index) => index !== startIndex);
  let bestCost = Infinity;
  let bestRoute = [];

  function permute(currentRoute, remaining, currentCost) {
    if (remaining.length === 0) {
      const returnCost = matrix[currentRoute[currentRoute.length - 1]][startIndex];
      const totalCost = currentCost + returnCost;
      if (totalCost < bestCost) {
        bestCost = totalCost;
        bestRoute = [...currentRoute, startIndex];
      }
      return;
    }

    remaining.forEach((city, index) => {
      const nextRoute = [...currentRoute, city];
      const nextCost = currentCost + matrix[currentRoute[currentRoute.length - 1]][city];
      const nextRemaining = remaining.filter((_, itemIndex) => itemIndex !== index);
      permute(nextRoute, nextRemaining, nextCost);
    });
  }

  permute([startIndex], otherCities, 0);

  return {
    cost: bestCost,
    route: bestRoute,
    complexity: "O(n!)",
    label: "Brute Force",
    steps: [
      "Try every possible order of the remaining cities after the start point.",
      "Compute the total travel time for each route and return to the start city.",
      "Keep the ordering with the smallest total cost.",
      "This guarantees an optimal answer, but the number of combinations grows quickly.",
    ],
  };
}

function getBestRouteGreedy(matrix, startIndex) {
  const citiesCount = matrix.length;
  const visited = new Set([startIndex]);
  const orderedRoute = [startIndex];
  let currentCity = startIndex;
  let totalCost = 0;

  while (visited.size < citiesCount) {
    let bestNextCity = null;
    let bestDistance = Infinity;

    for (let city = 0; city < citiesCount; city += 1) {
      if (visited.has(city)) continue;
      const distance = matrix[currentCity][city];
      if (distance < bestDistance) {
        bestDistance = distance;
        bestNextCity = city;
      }
    }

    if (bestNextCity === null) break;
    totalCost += matrix[currentCity][bestNextCity];
    visited.add(bestNextCity);
    orderedRoute.push(bestNextCity);
    currentCity = bestNextCity;
  }

  totalCost += matrix[currentCity][startIndex];
  orderedRoute.push(startIndex);

  return {
    cost: totalCost,
    route: orderedRoute,
    complexity: "O(n²)",
    label: "Greedy",
    steps: [
      "Select the closest unvisited city from the present location.",
      "Repeat that choice until all cities have been visited.",
      "Finish by returning to the starting city.",
      "This is fast and easy to implement, but it can miss the true best route.",
    ],
  };
}

function getBestRouteDynamicProgramming(matrix, startIndex) {
  const n = matrix.length;
  const fullMask = (1 << n) - 1;
  const dp = {};
  const parent = {};

  for (let city = 0; city < n; city += 1) {
    if (city === startIndex) continue;
    const mask = (1 << startIndex) | (1 << city);
    dp[`${mask}|${city}`] = matrix[startIndex][city];
    parent[`${mask}|${city}`] = startIndex;
  }

  for (let mask = 0; mask < (1 << n); mask += 1) {
    if (!(mask & (1 << startIndex))) continue;

    for (let city = 0; city < n; city += 1) {
      if (city === startIndex || !(mask & (1 << city))) continue;
      const currentKey = `${mask}|${city}`;
      if (!(currentKey in dp)) continue;

      for (let nextCity = 0; nextCity < n; nextCity += 1) {
        if (nextCity === startIndex || (mask & (1 << nextCity))) continue;
        const nextMask = mask | (1 << nextCity);
        const candidateCost = dp[currentKey] + matrix[city][nextCity];
        const nextKey = `${nextMask}|${nextCity}`;

        if (!(nextKey in dp) || candidateCost < dp[nextKey]) {
          dp[nextKey] = candidateCost;
          parent[nextKey] = `${mask}|${city}`;
        }
      }
    }
  }

  let bestCost = Infinity;
  let bestEndCity = null;
  for (let city = 0; city < n; city += 1) {
    if (city === startIndex) continue;
    const finalMask = fullMask;
    const currentKey = `${finalMask}|${city}`;
    if (!(currentKey in dp)) continue;
    const totalCost = dp[currentKey] + matrix[city][startIndex];
    if (totalCost < bestCost) {
      bestCost = totalCost;
      bestEndCity = city;
    }
  }

  if (bestEndCity === null) {
    return { cost: Infinity, route: [startIndex], complexity: "O(n²·2ⁿ)", label: "Dynamic Programming" };
  }

  const route = [];
  let routeMask = fullMask;
  let currentCity = bestEndCity;
  while (true) {
    route.unshift(currentCity);
    const prevState = parent[`${routeMask}|${currentCity}`];
    if (prevState === undefined || prevState === startIndex) {
      route.unshift(startIndex);
      break;
    }
    const previousMask = Number.parseInt(prevState.split("|")[0], 10);
    routeMask = previousMask;
    currentCity = Number.parseInt(prevState.split("|")[1], 10);
  }

  const finalRoute = [...route];
  finalRoute.push(startIndex);

  return {
    cost: bestCost,
    route: finalRoute,
    complexity: "O(n² · 2ⁿ)",
    label: "Dynamic Programming",
    steps: [
      "Break the journey into smaller subproblems using subsets of visited cities.",
      "Store the cheapest way to reach each city while visiting a specific group of stops.",
      "Combine those subproblems to build the best complete route.",
      "This finds the exact optimal route efficiently for moderate problem sizes.",
    ],
  };
}

function getBestRouteBacktracking(matrix, startIndex) {
  const n = matrix.length;
  const fullMask = (1 << n) - 1;
  let bestCost = Infinity;
  let bestRoute = [startIndex];

  function lowerBound(currentCity, visitedMask) {
    let total = 0;
    for (let city = 0; city < n; city += 1) {
      if (city === currentCity || (visitedMask & (1 << city))) continue;
      let minEdge = Infinity;
      for (let nextCity = 0; nextCity < n; nextCity += 1) {
        if (nextCity === city) continue;
        minEdge = Math.min(minEdge, matrix[city][nextCity]);
      }
      if (minEdge !== Infinity) total += minEdge;
    }
    return total;
  }

  function dfs(currentCity, visitedMask, cost, path) {
    if (cost >= bestCost) return;

    if (visitedMask === fullMask) {
      const closingCost = cost + matrix[currentCity][startIndex];
      if (closingCost < bestCost) {
        bestCost = closingCost;
        bestRoute = [...path, startIndex];
      }
      return;
    }

    const optimisticLowerBound = lowerBound(currentCity, visitedMask);
    if (cost + optimisticLowerBound >= bestCost) {
      return;
    }

    for (let nextCity = 0; nextCity < n; nextCity += 1) {
      if (nextCity === startIndex || (visitedMask & (1 << nextCity))) continue;
      const nextCost = cost + matrix[currentCity][nextCity];
      dfs(nextCity, visitedMask | (1 << nextCity), nextCost, [...path, nextCity]);
    }
  }

  dfs(startIndex, 1 << startIndex, 0, [startIndex]);

  return {
    cost: bestCost,
    route: bestRoute,
    complexity: "O(n! ) with pruning",
    label: "Backtracking",
    steps: [
      "Build a partial route and keep only promising branches.",
      "At each step, try a valid next city and add its travel time.",
      "Use a lower-bound estimate to prune routes that cannot beat the current best answer.",
      "When all cities are visited, close the loop back to the starting city.",
    ],
  };
}

function solveAlgorithms() {
  try {
    const { cities, matrix, startIndex } = buildStateFromForm();

    const bruteForce = getBestRouteFromPermutations(matrix, startIndex);
    const greedy = getBestRouteGreedy(matrix, startIndex);
    const dynamicProgramming = getBestRouteDynamicProgramming(matrix, startIndex);
    const backtracking = getBestRouteBacktracking(matrix, startIndex);

    const resultMap = {
      "brute-force": {
        ...bruteForce,
        description: "Exhaustive search inspects every possible ordering and picks the best one.",
      },
      greedy: {
        ...greedy,
        description: "The greedy method chases the shortest immediate move and repeats it.",
      },
      "dynamic-programming": {
        ...dynamicProgramming,
        description: "Dynamic programming stores the best solution for each subset of visited cities.",
      },
      backtracking: {
        ...backtracking,
        description: "Backtracking explores routes recursively and prunes branches that cannot improve the answer.",
      },
    };

    const cards = algorithmOrder
      .map((algorithmId) => {
        const result = resultMap[algorithmId];
        const routeText = formatRoute(result.route, cities);
        const routeCost = `${result.cost.toFixed(0)} minutes`;
        return `
          <article class="result-card ${algorithmId === "brute-force" ? "is-visible" : ""}" data-card="${algorithmId}">
            <h3>${result.label}</h3>
            <p>${result.description}</p>
            <div class="result-meta">
              <div class="metric">
                <span class="metric-label">Complexity</span>
                <span class="metric-value">${result.complexity}</span>
              </div>
              <div class="metric">
                <span class="metric-label">Travel time</span>
                <span class="metric-value">${routeCost}</span>
              </div>
              <div class="metric">
                <span class="metric-label">Route</span>
                <span class="metric-value route-string">${escapeHtml(routeText)}</span>
              </div>
            </div>
            <ol class="steps">
              ${result.steps.map((step) => `<li>${step}</li>`).join("")}
            </ol>
          </article>
        `;
      })
      .join("");

    resultsContainer.innerHTML = cards;
    const activeTab = tabs.find((button) => button.classList.contains("is-active"))?.dataset.tab ?? "brute-force";
    switchActiveTab(activeTab);
    liveSummary.textContent = `Best route: ${formatRoute(dynamicProgramming.route, cities)} — ${dynamicProgramming.cost.toFixed(0)} minutes`;
    clearError();
  } catch (error) {
    setError(error.message);
  }
}

function switchActiveTab(tabId) {
  tabs.forEach((button) => {
    const isActive = button.dataset.tab === tabId;
    button.classList.toggle("is-active", isActive);
  });

  const cards = document.querySelectorAll(".result-card");
  cards.forEach((card) => {
    card.classList.toggle("is-visible", card.dataset.card === tabId);
  });
}

tabBar.addEventListener("click", (event) => {
  const button = event.target.closest(".tab-button");
  if (!button) return;
  switchActiveTab(button.dataset.tab);
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  solveAlgorithms();
});

resetButton.addEventListener("click", () => {
  citiesInput.value = defaultCities.join(", ");
  state.cities = [...defaultCities];
  state.matrix = defaultMatrix.map((row) => [...row]);
  state.startIndex = 0;
  renderStartOptions();
  renderMatrix();
  solveAlgorithms();
});

citiesInput.addEventListener("input", () => {
  syncCitiesToMatrix();
});

startCitySelect.addEventListener("change", () => {
  state.startIndex = Number.parseInt(startCitySelect.value, 10) || 0;
  solveAlgorithms();
});

matrixContainer.addEventListener("input", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  const row = Number.parseInt(target.dataset.row, 10);
  const col = Number.parseInt(target.dataset.col, 10);
  if (Number.isNaN(row) || Number.isNaN(col)) return;

  const value = Number.parseFloat(target.value);
  if (Number.isFinite(value) && value >= 0) {
    state.matrix[row][col] = value;
    solveAlgorithms();
  } else {
    setError("Travel times must be non-negative numbers.");
  }
});

renderStartOptions();
renderMatrix();
solveAlgorithms();
