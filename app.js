let dataset = [];
let fields = { numeric: [], categorical: [] };

const colorSchemes = {
  aurora: ["#3d5a80", "#98c1d9", "#ee6c4d", "#293241"],
  ember: ["#2f2f2f", "#e07a5f", "#f2cc8f", "#3d405b"],
  marine: ["#006d77", "#83c5be", "#e29578", "#264653"],
  forest: ["#386641", "#6a994e", "#a7c957", "#bc4749"]
};

const state = {
  plots: [],
  activePlot: null,
  datasets: {},
  datasetOrder: [],
  filterCount: 0
};

const el = {
  csvFile: document.getElementById("csv-file"),
  datasetName: document.getElementById("dataset-name"),
  saveFilters: document.getElementById("save-filters"),
  loadFilters: document.getElementById("load-filters"),
  loadFiltersFile: document.getElementById("load-filters-file"),
  addFilter: document.getElementById("add-filter"),
  filtersContainer: document.getElementById("filters-container"),
  filterXMin: document.getElementById("filter-x-min"),
  filterXMax: document.getElementById("filter-x-max"),
  filterYMin: document.getElementById("filter-y-min"),
  filterYMax: document.getElementById("filter-y-max"),
  presetWeekend: document.getElementById("preset-weekend"),
  presetOutliers: document.getElementById("preset-outliers"),
  plotType: document.getElementById("plot-type"),
  plotTitle: document.getElementById("plot-title"),
  xField: document.getElementById("x-field"),
  yField: document.getElementById("y-field"),
  plotBy: document.getElementById("plot-by"),
  colorBy: document.getElementById("color-by"),
  symbolBy: document.getElementById("symbol-by"),
  symbolScheme: document.getElementById("symbol-scheme"),
  colorScheme: document.getElementById("color-scheme"),
  symbolSize: document.getElementById("symbol-size"),
  lineWidth: document.getElementById("line-width"),
  lineType: document.getElementById("line-type"),
  connectLines: document.getElementById("connect-lines"),
  connectSeq: document.getElementById("connect-seq"),
  fitLine: document.getElementById("fit-line"),
  fitLineWidth: document.getElementById("fit-line-width"),
  fitReport: document.getElementById("fit-report"),
  fitReportTable: document.getElementById("fit-report-table"),
  barStat: document.getElementById("bar-stat"),
  barStack: document.getElementById("bar-stack"),
  boxConnect: document.getElementById("box-connect"),
  axisLabels: document.getElementById("axis-labels"),
  ticks: document.getElementById("ticks"),
  minorTicks: document.getElementById("minor-ticks"),
  rowBy: document.getElementById("row-by"),
  colBy: document.getElementById("col-by"),
  linkAxes: document.getElementById("link-axes"),
  plotButton: document.getElementById("plot-button"),
  plotArea: document.getElementById("plot-area"),
  plotCount: document.getElementById("plot-count"),
  statusPill: document.getElementById("status-pill"),
  toggleFull: document.getElementById("toggle-full"),
  savePlot: document.getElementById("save-plot"),
  loadPlot: document.getElementById("load-plot"),
  loadPlotFile: document.getElementById("load-plot-file")
};
const FILTER_CONFIG_VERSION = 1;
const PLOT_CONFIG_VERSION = 1;


function buildOptions(select, values, includeNone = true) {
  select.innerHTML = "";
  if (includeNone) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "None";
    select.appendChild(opt);
  }
  values.forEach((value) => {
    const opt = document.createElement("option");
    opt.value = value;
    opt.textContent = value;
    select.appendChild(opt);
  });
}

function buildColorByOptions() {
  el.colorBy.innerHTML = "";
  const reuse = document.createElement("option");
  reuse.value = "__plotby__";
  reuse.textContent = "Reuse plot-by";
  el.colorBy.appendChild(reuse);

  const none = document.createElement("option");
  none.value = "";
  none.textContent = "None";
  el.colorBy.appendChild(none);

  fields.categorical.forEach((value) => {
    const opt = document.createElement("option");
    opt.value = value;
    opt.textContent = value;
    el.colorBy.appendChild(opt);
  });
}

function buildChips(container, values) {
  container.innerHTML = "";
  values.forEach((value) => {
    const label = document.createElement("label");
    label.className = "chip";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.value = value;
    input.checked = true;
    label.appendChild(input);
    const text = document.createElement("span");
    text.textContent = value;
    label.appendChild(text);
    container.appendChild(label);
  });
}

function readFilters() {
  const filterGroups = Array.from(el.filtersContainer.querySelectorAll(".filter-row")).map((row) => {
    const selectEl = row.querySelector("select");
    const chipsEl = row.querySelector(".chip-group");
    const minEl = row.querySelector(".filter-min");
    const maxEl = row.querySelector(".filter-max");
    return readFilterGroup(selectEl, chipsEl, minEl, maxEl);
  });

  const xMin = parseFloat(el.filterXMin.value);
  const xMax = parseFloat(el.filterXMax.value);
  const yMin = parseFloat(el.filterYMin.value);
  const yMax = parseFloat(el.filterYMax.value);

  return { filterGroups, xMin, xMax, yMin, yMax };
}

function downloadJson(payload, filename) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}


function loadJsonFromPath(path, onLoad) {
  fetch(path)
    .then((res) => res.json())
    .then((payload) => onLoad(payload))
    .catch(() => {
      alert("Unable to load the selected JSON. Try Load from file.");
    });
}

function getFilterConfig() {
  return {
    version: FILTER_CONFIG_VERSION,
    filters: readFilters()
  };
}

function applyFilterConfig(payload) {
  const filters = payload?.filters || payload;
  if (!filters) return;
  applyFilterGroups(filters.filterGroups || []);
  el.filterXMin.value = Number.isFinite(filters.xMin) ? filters.xMin : "";
  el.filterXMax.value = Number.isFinite(filters.xMax) ? filters.xMax : "";
  el.filterYMin.value = Number.isFinite(filters.yMin) ? filters.yMin : "";
  el.filterYMax.value = Number.isFinite(filters.yMax) ? filters.yMax : "";
}

function getPlotConfig() {
  return {
    version: PLOT_CONFIG_VERSION,
    config: buildConfig()
  };
}

function applyPlotConfig(payload) {
  const config = payload?.config || payload;
  if (!config) return;
  el.plotType.value = config.plotType || el.plotType.value;
  el.plotTitle.value = config.plotTitle ?? "auto";
  el.xField.value = config.xField || el.xField.value;
  el.yField.value = config.yField || el.yField.value;
  el.plotBy.value = config.plotBy || "";
  el.colorBy.value = config.colorBy || "__plotby__";
  el.symbolBy.value = config.symbolBy || "";
  el.symbolScheme.value = config.symbolScheme || "solid";
  el.colorScheme.value = config.colorScheme || "aurora";
  el.symbolSize.value = config.symbolSize || el.symbolSize.value;
  el.lineWidth.value = config.lineWidth || el.lineWidth.value;
  el.lineType.value = config.lineType || el.lineType.value;
  el.connectLines.value = config.connectLines || el.connectLines.value;
  el.connectSeq.value = config.connectSeq || "x";
  el.fitLine.value = config.fitLine || "off";
  el.fitLineWidth.value = config.fitLineWidth || el.fitLineWidth.value;
  el.fitReport.value = config.fitReport || "off";
  el.linkAxes.value = config.linkAxes || "both";
  el.barStat.value = config.barStat || el.barStat.value;
  el.barStack.value = config.barStack || "group";
  el.boxConnect.value = config.boxConnect || "off";
  el.axisLabels.value = config.axisLabels || "";
  el.ticks.value = config.ticks || el.ticks.value;
  el.minorTicks.value = config.minorTicks || el.minorTicks.value;
  el.rowBy.value = config.rowBy || "";
  el.colBy.value = config.colBy || "";
  updateXOptionsForPlotType();
  if (config.xField) {
    const options = Array.from(el.xField.options).map((opt) => opt.value);
    if (options.includes(config.xField)) {
      el.xField.value = config.xField;
    }
  }
  enforceBarFields();
  enforceBoxFields();
}

function applyFilters(data, filters, xField, yField) {
  return data.filter((row) => {
    for (const group of filters.filterGroups) {
      if (!group.field) continue;
      if (group.type === "numeric") {
        const value = Number(row[group.field]);
        if (Number.isNaN(value)) return false;
        if (group.min !== null && value < group.min) return false;
        if (group.max !== null && value > group.max) return false;
        continue;
      }
      if (!group.values.length) continue;
      if (!group.values.includes(String(row[group.field]))) return false;
    }
    if (!Number.isNaN(filters.xMin) && row[xField] < filters.xMin) return false;
    if (!Number.isNaN(filters.xMax) && row[xField] > filters.xMax) return false;
    if (!Number.isNaN(filters.yMin) && row[yField] < filters.yMin) return false;
    if (!Number.isNaN(filters.yMax) && row[yField] > filters.yMax) return false;
    return true;
  });
}

function readFilterGroup(selectEl, container, minEl, maxEl) {
  const field = selectEl.value;
  if (!field) {
    return { field: "", type: "", values: [], min: null, max: null };
  }
  if (fields.numeric.includes(field)) {
    const min = minEl && minEl.value !== "" ? Number(minEl.value) : null;
    const max = maxEl && maxEl.value !== "" ? Number(maxEl.value) : null;
    return { field, type: "numeric", values: [], min, max };
  }
  const values = Array.from(container.querySelectorAll("input"))
    .filter((input) => input.checked)
    .map((input) => input.value);
  return { field, type: "categorical", values, min: null, max: null };
}

function uniqueValues(data, key) {
  const set = new Set();
  data.forEach((row) => set.add(row[key]));
  return Array.from(set);
}

function parseCsv(text) {
  const cleaned = text.replace(/^\uFEFF/, "").trim();
  const lines = cleaned ? cleaned.split(/\r?\n/) : [];
  if (!lines.length) return [];
  const headers = lines[0].split(",").map((h) => h.trim());
  return lines.slice(1).filter(Boolean).map((line) => {
    const values = line.split(",").map((v) => v.trim());
    const row = {};
    headers.forEach((header, index) => {
      row[header] = values[index] ?? "";
    });
    return row;
  });
}

function inferFields(data) {
  if (!data.length) return { numeric: [], categorical: [] };
  const numeric = [];
  const categorical = [];
  const keys = Object.keys(data[0]);
  keys.forEach((key) => {
    const allNumeric = data.every((row) => {
      const value = row[key];
      if (value === "" || value === null || value === undefined) return false;
      return Number.isFinite(Number(value));
    });
    if (allNumeric) {
      numeric.push(key);
    } else {
      categorical.push(key);
    }
  });
  return { numeric, categorical };
}

function normalizeData(data, nextFields) {
  return data.map((row) => {
    const normalized = { ...row };
    nextFields.numeric.forEach((key) => {
      normalized[key] = Number(row[key]);
    });
    return normalized;
  });
}

function setDataset(nextData) {
  const inferred = inferFields(nextData);
  dataset = normalizeData(nextData, inferred);
  fields = inferred;

  buildOptions(el.xField, fields.numeric, false);
  buildOptions(el.yField, fields.numeric, false);
  buildOptions(el.plotBy, fields.categorical);
  buildColorByOptions();
  buildOptions(el.symbolBy, fields.categorical);
  buildOptions(el.rowBy, fields.categorical, true);
  buildOptions(el.colBy, fields.categorical, true);

  const firstNumeric = fields.numeric[0] || "";
  const secondNumeric = fields.numeric[1] || fields.numeric[0] || "";
  el.xField.value = firstNumeric;
  el.yField.value = secondNumeric;
  el.plotBy.value = fields.categorical[0] || "";
  el.colorBy.value = "__plotby__";
  el.connectSeq.value = "x";
  el.plotTitle.value = "auto";
  el.barStat.value = "mean";
  el.barStack.value = "group";
  el.boxConnect.value = "off";
  el.fitLine.value = "off";
  el.fitLineWidth.value = "1";
  el.fitReport.value = "off";
  el.linkAxes.value = "both";

  rebuildFilters();
  updateXOptionsForPlotType();
  enforceBarFields();
  enforceBoxFields();
}

function rebuildFilters() {
  el.filtersContainer.innerHTML = "";
  state.filterCount = 0;
  const defaultCount = Math.min(2, fields.categorical.length);
  for (let i = 0; i < defaultCount; i += 1) {
    addFilterRow(fields.categorical[i] || "");
  }
}

function applyFilterGroups(groups) {
  el.filtersContainer.innerHTML = "";
  state.filterCount = 0;
  if (!groups.length) {
    rebuildFilters();
    return;
  }
  groups.slice(0, 10).forEach((group) => {
    addFilterRow(group.field || "", group.values || [], group.min, group.max);
  });
}

function addFilterRow(selectedField = "", selectedValues = null, minValue = null, maxValue = null) {
  if (state.filterCount >= 10) return;
  const row = document.createElement("div");
  row.className = "filter-row";

  const fieldWrap = document.createElement("div");
  const select = document.createElement("select");
  buildOptions(select, [...fields.categorical, ...fields.numeric], true);
  select.value = selectedField;
  const chips = document.createElement("div");
  chips.className = "chip-group";
  const range = document.createElement("div");
  range.className = "filter-range";
  const minInput = document.createElement("input");
  minInput.type = "number";
  minInput.className = "filter-min";
  minInput.placeholder = "min";
  const maxInput = document.createElement("input");
  maxInput.type = "number";
  maxInput.className = "filter-max";
  maxInput.placeholder = "max";
  range.appendChild(minInput);
  range.appendChild(maxInput);
  fieldWrap.appendChild(select);
  fieldWrap.appendChild(chips);
  fieldWrap.appendChild(range);

  const removeBtn = document.createElement("button");
  removeBtn.className = "ghost filter-remove";
  removeBtn.textContent = "Remove";

  row.appendChild(fieldWrap);
  row.appendChild(removeBtn);
  el.filtersContainer.appendChild(row);
  state.filterCount += 1;

  let pendingValues = Array.isArray(selectedValues) ? selectedValues.map(String) : null;
  if (minValue !== null && minValue !== undefined) minInput.value = minValue;
  if (maxValue !== null && maxValue !== undefined) maxInput.value = maxValue;

  const refresh = () => {
    const field = select.value;
    const isNumeric = fields.numeric.includes(field);
    chips.style.display = isNumeric ? "none" : "flex";
    range.style.display = isNumeric ? "grid" : "none";
    if (!field) {
      chips.innerHTML = "";
      return;
    }
    if (isNumeric) return;
    buildChips(chips, uniqueValues(dataset, field));
    if (pendingValues) {
      const inputs = chips.querySelectorAll("input");
      inputs.forEach((input) => {
        input.checked = pendingValues.includes(input.value);
      });
      pendingValues = null;
    }
  };

  select.addEventListener("change", refresh);
  removeBtn.addEventListener("click", () => {
    row.remove();
    state.filterCount = Math.max(0, state.filterCount - 1);
  });

  refresh();
}

function applyDefaultColorBy() {
  if (el.colorBy.value === "__plotby__") {
    return;
  }
  if (!el.colorBy.value && el.plotBy.value) {
    el.colorBy.value = "__plotby__";
  }
}

function quantile(sorted, q) {
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function buildQQ(data, yField) {
  const sorted = data.map((row) => row[yField]).sort((a, b) => a - b);
  const n = sorted.length;
  const quantiles = [];
  const normals = [];
  for (let i = 0; i < n; i += 1) {
    const q = (i + 0.5) / n;
    quantiles.push(quantile(sorted, q));
    normals.push(Math.sqrt(2) * inverseErf(2 * q - 1));
  }
  return { quantiles, normals };
}

function inverseErf(x) {
  const a = 0.147;
  const ln = Math.log(1 - x * x);
  const first = 2 / (Math.PI * a) + ln / 2;
  const second = ln / a;
  const result = Math.sign(x) * Math.sqrt(Math.sqrt(first * first - second) - first);
  return result;
}

function buildBarSeries(data, xField, yField, stat) {
  const labels = uniqueValues(data, xField);
  const values = labels.map((label) => {
    const arr = data.filter((row) => row[xField] === label).map((row) => {
      if (stat === "count") return 1;
      return row[yField];
    });
    return computeStat(arr, stat);
  });
  return { labels, values };
}

function computeStat(values, stat) {
  if (stat === "count") return values.length;
  const cleaned = values.filter((v) => Number.isFinite(v));
  if (!cleaned.length) return 0;
  if (stat === "sum") return cleaned.reduce((sum, v) => sum + v, 0);
  if (stat === "mean") return cleaned.reduce((sum, v) => sum + v, 0) / cleaned.length;
  if (stat === "median") {
    const sorted = [...cleaned].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 0) {
      return (sorted[mid - 1] + sorted[mid]) / 2;
    }
    return sorted[mid];
  }
  return cleaned.reduce((sum, v) => sum + v, 0) / cleaned.length;
}

function computeMoments(values) {
  const n = values.length;
  if (!n) {
    return { mean: 0, median: 0, stddev: 0, skewness: 0, kurtosis: 0 };
  }
  const mean = values.reduce((sum, v) => sum + v, 0) / n;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(n / 2);
  const median = n % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  let m2 = 0;
  let m3 = 0;
  let m4 = 0;
  values.forEach((v) => {
    const d = v - mean;
    m2 += d * d;
    m3 += d * d * d;
    m4 += d * d * d * d;
  });
  m2 /= n;
  m3 /= n;
  m4 /= n;
  const stddev = Math.sqrt(m2);
  const skewness = m2 === 0 ? 0 : m3 / Math.pow(m2, 1.5);
  const kurtosis = m2 === 0 ? 0 : m4 / (m2 * m2);
  return { mean, median, stddev, skewness, kurtosis };
}

function mostFrequent(values) {
  if (!values.length) return "";
  const counts = new Map();
  values.forEach((value) => {
    counts.set(value, (counts.get(value) || 0) + 1);
  });
  let top = values[0];
  let max = 0;
  counts.forEach((count, value) => {
    if (count > max) {
      max = count;
      top = value;
    }
  });
  return top;
}

function buildTraces(config, data, rowBy, colBy) {
  const scheme = colorSchemes[config.colorScheme] || colorSchemes.aurora;
  const plotGroups = config.plotBy ? uniqueValues(data, config.plotBy) : ["All"];
  const colorByField = resolveColorBy(config);
  const colorGroups = colorByField ? uniqueValues(data, colorByField) : [null];
  const symbolGroups = config.symbolBy ? uniqueValues(data, config.symbolBy) : [null];
  const rows = rowBy ? uniqueValues(data, rowBy) : [null];
  const cols = colBy ? uniqueValues(data, colBy) : [null];
  const solidSymbols = ["circle", "square", "diamond", "triangle-up", "triangle-down", "cross", "x"];
  const hollowSymbols = ["circle-open", "square-open", "diamond-open", "triangle-up-open", "triangle-down-open", "cross-open", "x-open"];

  const traces = [];
  const fitStats = [];
  const summaryStats = [];
  const colorLegend = [];
  const symbolLegend = [];
  rows.forEach((rowValue, rIndex) => {
    cols.forEach((colValue, cIndex) => {
      const paneData = data.filter((row) => {
        if (rowBy && row[rowBy] !== rowValue) return false;
        if (colBy && row[colBy] !== colValue) return false;
        return true;
      });

      const axisId = rIndex * cols.length + cIndex + 1;

      if (config.plotType === "scatter") {
        if (config.connectLines === "on") {
          plotGroups.forEach((group, groupIndex) => {
            const subset = config.plotBy
              ? paneData.filter((row) => row[config.plotBy] === group)
              : paneData;
            if (!subset.length) return;
            const sorted = sortSequence(subset, config.connectSeq, config.xField, config.yField);
            traces.push({
              type: "scatter",
              mode: "lines",
              name: config.plotBy ? String(group) : "All",
              showlegend: false,
              line: {
                color: scheme[groupIndex % scheme.length],
                width: Number(config.lineWidth),
                dash: config.lineType
              },
              x: sorted.map((row) => row[config.xField]),
              y: sorted.map((row) => row[config.yField]),
              xaxis: "x" + axisId,
              yaxis: "y" + axisId
            });
          });
        }

        if (config.fitLine === "on") {
          plotGroups.forEach((group, groupIndex) => {
            const subset = config.plotBy
              ? paneData.filter((row) => row[config.plotBy] === group)
              : paneData;
            const points = subset
              .map((row) => [row[config.xField], row[config.yField]])
              .filter((pair) => Number.isFinite(pair[0]) && Number.isFinite(pair[1]));
            if (points.length < 2) return;
            const fit = linearFit(points);
            if (!fit) return;
            const xs = points.map((pair) => pair[0]);
            const minX = Math.min(...xs);
            const maxX = Math.max(...xs);
            traces.push({
              type: "scatter",
              mode: "lines",
              name: config.plotBy ? `${group} fit` : "Fit",
              showlegend: false,
              line: {
                color: scheme[groupIndex % scheme.length],
                width: Number(config.fitLineWidth) || 1,
                dash: "dot"
              },
              x: [minX, maxX],
              y: [fit.intercept + fit.slope * minX, fit.intercept + fit.slope * maxX],
              xaxis: "x" + axisId,
              yaxis: "y" + axisId
            });
            fitStats.push({
              group: config.plotBy ? String(group) : "All",
              row: rowBy ? String(rowValue) : "",
              col: colBy ? String(colValue) : "",
              slope: fit.slope,
              intercept: fit.intercept,
              r2: fit.r2
            });
          });
        }

        plotGroups.forEach((plotGroup, plotIndex) => {
          const baseData = config.plotBy
            ? paneData.filter((row) => row[config.plotBy] === plotGroup)
            : paneData;
          if (!baseData.length) return;

          colorGroups.forEach((colorGroup, colorIndex) => {
            const colorFiltered = colorByField
              ? baseData.filter((row) => row[colorByField] === colorGroup)
              : baseData;
            if (!colorFiltered.length) return;

            symbolGroups.forEach((symbolGroup, symbolIndex) => {
              const symbolFiltered = config.symbolBy
                ? colorFiltered.filter((row) => row[config.symbolBy] === symbolGroup)
                : colorFiltered;
              if (!symbolFiltered.length) return;

              const symbol = getSymbol(config.symbolScheme, symbolIndex, solidSymbols, hollowSymbols);
              traces.push({
                type: "scatter",
                mode: "markers",
                name: config.plotBy ? String(plotGroup) : "All",
                showlegend: false,
                marker: {
                  color: colorByField ? scheme[colorIndex % scheme.length] : scheme[plotIndex % scheme.length],
                  size: Number(config.symbolSize),
                  symbol: config.symbolBy ? symbol : getSymbol(config.symbolScheme, 0, solidSymbols, hollowSymbols)
                },
                x: symbolFiltered.map((row) => row[config.xField]),
                y: symbolFiltered.map((row) => row[config.yField]),
                xaxis: "x" + axisId,
                yaxis: "y" + axisId
              });
            });
          });
        });
      }

      if (config.plotType === "box") {
        const groupField = config.plotBy || "";
        const boxGroups = groupField ? uniqueValues(paneData, groupField) : ["All"];
        const statKey = config.boxConnect;

        boxGroups.forEach((group, groupIndex) => {
          const subset = groupField
            ? paneData.filter((row) => row[groupField] === group)
            : paneData;
          if (!subset.length) return;

          if (config.xField) {
            const xGroups = uniqueValues(subset, config.xField);
            xGroups.forEach((xValue) => {
              const bucket = subset
                .filter((row) => row[config.xField] === xValue)
                .map((row) => row[config.yField])
                .filter((v) => Number.isFinite(v));
              if (!bucket.length) return;
              summaryStats.push({
                row: rowBy ? String(rowValue) : "",
                col: colBy ? String(colValue) : "",
                x: String(xValue),
                group: groupField ? String(group) : "All",
                ...computeMoments(bucket)
              });
            });
          }

          const yValues = subset.map((row) => row[config.yField]).filter((v) => Number.isFinite(v));
          const xValues = config.xField ? subset.map((row) => row[config.xField]) : [];
          traces.push({
            type: "box",
            name: groupField ? String(group) : "All",
            offsetgroup: groupField ? String(group) : "All",
            marker: { color: scheme[groupIndex % scheme.length] },
            y: yValues,
            x: config.xField ? xValues : undefined,
            xaxis: "x" + axisId,
            yaxis: "y" + axisId
          });

          if (statKey !== "off" && config.xField) {
            const lineX = [];
            const lineY = [];
            const xGroups = uniqueValues(subset, config.xField);
            xGroups.forEach((xValue) => {
              const bucket = subset
                .filter((row) => row[config.xField] === xValue)
                .map((row) => row[config.yField])
                .filter((v) => Number.isFinite(v));
              if (!bucket.length) return;
              lineX.push(xValue);
              lineY.push(statKey === "median" ? computeStat(bucket, "median") : computeStat(bucket, "mean"));
            });
            if (lineX.length) {
              traces.push({
                type: "scatter",
                mode: "lines+markers",
                name: statKey === "median" ? `${group} median` : `${group} mean`,
                showlegend: false,
                marker: { color: scheme[groupIndex % scheme.length], size: 6 },
                line: { color: scheme[groupIndex % scheme.length], width: 1, dash: "dot" },
                x: lineX,
                y: lineY,
                xaxis: "x" + axisId,
                yaxis: "y" + axisId
              });
            }
          }
        });
      }

      if (config.plotType === "bar") {
        const groupField = colorByField || config.plotBy || "";
        const barGroups = groupField ? uniqueValues(paneData, groupField) : ["All"];
        barGroups.forEach((group, index) => {
          const subset = groupField ? paneData.filter((row) => row[groupField] === group) : paneData;
          if (!subset.length) return;
          const xGroups = uniqueValues(subset, config.xField);
          xGroups.forEach((xValue) => {
            const bucket = subset
              .filter((row) => row[config.xField] === xValue)
              .map((row) => row[config.yField])
              .filter((v) => Number.isFinite(v));
            if (!bucket.length) return;
            summaryStats.push({
              row: rowBy ? String(rowValue) : "",
              col: colBy ? String(colValue) : "",
              x: String(xValue),
              group: groupField ? String(group) : "All",
              ...computeMoments(bucket)
            });
          });
          const barData = buildBarSeries(subset, config.xField, config.yField, config.barStat);
          traces.push({
            type: "bar",
            name: groupField ? String(group) : config.barStat,
            x: barData.labels,
            y: barData.values,
            marker: { color: scheme[index % scheme.length] },
            xaxis: "x" + (rIndex * cols.length + cIndex + 1),
            yaxis: "y" + (rIndex * cols.length + cIndex + 1)
          });
        });
      }

      if (config.plotType === "qq") {
        const qq = buildQQ(paneData, config.yField);
        traces.push({
          type: "scatter",
          mode: "markers",
          name: "Quantile",
          x: qq.normals,
          y: qq.quantiles,
          marker: { color: scheme[2], size: Number(config.symbolSize) },
          xaxis: "x" + (rIndex * cols.length + cIndex + 1),
          yaxis: "y" + (rIndex * cols.length + cIndex + 1)
        });
      }
    });
  });

  if (colorByField && config.plotType !== "bar") {
    colorGroups.forEach((group, index) => {
      colorLegend.push({
        type: "scatter",
        mode: "markers",
        name: String(group),
        x: [null],
        y: [null],
        marker: { color: scheme[index % scheme.length], size: Number(config.symbolSize) },
        showlegend: true,
        legendgroup: "color",
        legend: "legend",
        xaxis: "x1",
        yaxis: "y1"
      });
    });
  }

  if (config.symbolBy && config.plotType !== "bar") {
    symbolGroups.forEach((group, index) => {
      symbolLegend.push({
        type: "scatter",
        mode: "markers",
        name: String(group),
        x: [null],
        y: [null],
        marker: {
          color: "#293241",
          size: Number(config.symbolSize),
          symbol: getSymbol(config.symbolScheme, index, solidSymbols, hollowSymbols)
        },
        showlegend: true,
        legendgroup: "symbol",
        legend: "legend2",
        xaxis: "x1",
        yaxis: "y1"
      });
    });
  }

  return {
    traces: [...traces, ...colorLegend, ...symbolLegend],
    rows: rows.length,
    cols: cols.length,
    rowValues: rows,
    colValues: cols,
    fitStats,
    summaryStats
  };
}









function enforceBarFields() {
  if (el.plotType.value !== "bar") return;
  if (!fields.categorical.includes(el.xField.value)) {
    el.xField.value = fields.categorical[0] || "";
  }
  if (el.barStat.value !== "count") {
    const firstNumeric = fields.numeric[0] || "";
    if (firstNumeric && !fields.numeric.includes(el.yField.value)) {
      el.yField.value = firstNumeric;
    }
  }
}

function linearFit(points) {
  const n = points.length;
  if (n < 2) return null;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  let sumYY = 0;
  points.forEach(([x, y]) => {
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
    sumYY += y * y;
  });
  const denom = n * sumXX - sumX * sumX;
  if (denom === 0) return null;
  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  const rDenom = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));
  const r = rDenom === 0 ? 0 : (n * sumXY - sumX * sumY) / rDenom;
  const r2 = r * r;
  return { slope, intercept, r2 };
}

function enforceBoxFields() {
  if (el.plotType.value !== "box") return;
  if (!fields.categorical.includes(el.xField.value)) {
    el.xField.value = fields.categorical[0] || "";
  }
  const firstNumeric = fields.numeric[0] || "";
  if (firstNumeric && !fields.numeric.includes(el.yField.value)) {
    el.yField.value = firstNumeric;
  }
}

function updateXOptionsForPlotType() {
  if (el.plotType.value === "bar" || el.plotType.value === "box") {
    const prev = el.xField.value;
    buildOptions(el.xField, fields.categorical, false);
    if (fields.categorical.includes(prev)) {
      el.xField.value = prev;
    }
  } else {
    const prev = el.xField.value;
    buildOptions(el.xField, fields.numeric, false);
    if (fields.numeric.includes(prev)) {
      el.xField.value = prev;
    }
  }
}

function getSymbol(scheme, index, solidSymbols, hollowSymbols) {
  if (scheme === "paired") {
    const base = Math.floor(index / 2) % solidSymbols.length;
    return index % 2 === 0 ? solidSymbols[base] : hollowSymbols[base];
  }
  if (scheme === "hollow") {
    return hollowSymbols[index % hollowSymbols.length];
  }
  return solidSymbols[index % solidSymbols.length];
}

function resolveColorBy(config) {
  if (config.colorBy === "__plotby__") {
    return config.plotBy || "";
  }
  return config.colorBy || "";
}

function sortSequence(rows, mode, xField, yField) {
  if (mode === "y") {
    return [...rows].sort((a, b) => (a[yField] ?? 0) - (b[yField] ?? 0));
  }
  if (mode === "table") {
    return rows;
  }
  return [...rows].sort((a, b) => (a[xField] ?? 0) - (b[xField] ?? 0));
}

function buildLayout(config, grid, rowBy, colBy) {
  const labels = config.axisLabels.split("/").map((label) => label.trim());
  const xTitle = labels[0] || config.xField;
  const yTitle = labels[1] || config.yField;
  const resolvedTitle =
    !config.plotTitle || config.plotTitle.toLowerCase() === "auto"
      ? `${yTitle} vs ${xTitle}`
      : config.plotTitle;
  const colorByField = resolveColorBy(config);

  const layout = {
    title: resolvedTitle,
    paper_bgcolor: "#f8f4ef",
    plot_bgcolor: "#f8f4ef",
    margin: { t: 48, l: 50, r: 30, b: 50 },
    showlegend: true,
    legend: {
      title: { text: colorByField ? `Color by:<br>${colorByField}` : "" },
      font: { size: 10 },
      x: 1.02,
      y: 1,
      xanchor: "left",
      yanchor: "top",
      borderwidth: 0
    },
    legend2: {
      title: { text: config.symbolBy ? `Symbol by:<br>${config.symbolBy}` : "" },
      font: { size: 10 },
      x: 1.02,
      y: 0,
      xanchor: "left",
      yanchor: "bottom",
      borderwidth: 0
    },
    barmode: config.plotType === "bar" ? config.barStack : undefined,
    boxmode: config.plotType === "box" ? "group" : undefined,
    grid: {
      rows: grid.rows,
      columns: grid.cols,
      pattern: "independent"
    }
  };

  const count = grid.rows * grid.cols;
  for (let i = 1; i <= count; i += 1) {
    layout["xaxis" + (i === 1 ? "" : i)] = {
      title: xTitle,
      nticks: Number(config.ticks),
      minor: { ticks: "outside", nticks: Number(config.minorTicks) }
    };
    layout["yaxis" + (i === 1 ? "" : i)] = {
      title: yTitle,
      nticks: Number(config.ticks),
      minor: { ticks: "outside", nticks: Number(config.minorTicks) }
    };

    if (rowBy || colBy) {
      const rowIdx = Math.floor((i - 1) / grid.cols);
      const colIdx = (i - 1) % grid.cols;
      const rowLabel = rowBy ? `${rowBy}: ${grid.rowValues[rowIdx] || ""}` : "";
      const colLabel = colBy ? `${colBy}: ${grid.colValues[colIdx] || ""}` : "";
      layout.annotations = layout.annotations || [];
      layout.annotations.push({
        text: [rowLabel, colLabel].filter(Boolean).join(" | "),
        x: (colIdx + 0.5) / grid.cols,
        y: 1 - rowIdx / grid.rows + 0.02,
        xref: "paper",
        yref: "paper",
        showarrow: false,
        font: { size: 12, color: "#3d405b" }
      });
    }
  }

  if (config.linkAxes !== "none") {
    const baseX = "x";
    const baseY = "y";
    for (let i = 2; i <= count; i += 1) {
      if (config.linkAxes === "both" || config.linkAxes === "x") {
        layout["xaxis" + i].matches = baseX;
      }
      if (config.linkAxes === "both" || config.linkAxes === "y") {
        layout["yaxis" + i].matches = baseY;
      }
    }
  }

  return layout;
}

function renderPlot(plot) {
  el.plotArea.innerHTML = "";
  const plotNode = document.createElement("div");
  plotNode.style.width = "100%";
  plotNode.style.height = "100%";
  el.plotArea.appendChild(plotNode);

  Plotly.newPlot(plotNode, plot.traces, plot.layout, { responsive: true });
  state.activePlot = plot.id;
  updatePlotCount();
  renderFitReport(plot);
}

function renderFitReport(plot) {
  const report = el.fitReportTable;
  if (plot.fitReport !== "on") {
    report.classList.add("hidden");
    report.innerHTML = "";
    return;
  }
  const isFit = plot.plotType === "scatter";
  const statsSource = isFit ? plot.fitStats : plot.summaryStats;
  if (!statsSource || !statsSource.length) {
    report.classList.add("hidden");
    report.innerHTML = "";
    return;
  }
  report.classList.remove("hidden");
  const showRow = statsSource.some((stat) => stat.row);
  const showCol = statsSource.some((stat) => stat.col);
  const rows = statsSource
    .map((stat) => {
      const cells = [];
      if (showRow) cells.push(`<td>${stat.row || ""}</td>`);
      if (showCol) cells.push(`<td>${stat.col || ""}</td>`);
      if (!isFit) cells.push(`<td>${stat.x || ""}</td>`);
      cells.push(`<td>${stat.group}</td>`);
      if (isFit) {
        cells.push(`<td>${stat.slope.toFixed(4)}</td>`);
        cells.push(`<td>${stat.intercept.toFixed(4)}</td>`);
        cells.push(`<td>${stat.r2.toFixed(4)}</td>`);
      } else {
        cells.push(`<td>${stat.mean.toFixed(4)}</td>`);
        cells.push(`<td>${stat.median.toFixed(4)}</td>`);
        cells.push(`<td>${stat.stddev.toFixed(4)}</td>`);
        cells.push(`<td>${stat.skewness.toFixed(4)}</td>`);
        cells.push(`<td>${stat.kurtosis.toFixed(4)}</td>`);
      }
      return `<tr>${cells.join("")}</tr>`;
    })
    .join("");
  const headerCells = [];
  if (showRow) headerCells.push("<th>Row</th>");
  if (showCol) headerCells.push("<th>Column</th>");
  if (!isFit) headerCells.push("<th>X</th>");
  headerCells.push("<th>Group</th>");
  if (isFit) {
    headerCells.push("<th>Slope</th><th>Intercept</th><th>R2</th>");
  } else {
    headerCells.push("<th>Mean</th><th>Median</th><th>Stddev</th><th>Skewness</th><th>Kurtosis</th>");
  }
  report.innerHTML = `
    <table>
      <thead>
        <tr>
          ${headerCells.join("")}
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function updatePlotCount() {
  el.plotCount.textContent = `${state.plots.length} plots`;
}

function buildConfig() {
  return {
    plotType: el.plotType.value,
    plotTitle: el.plotTitle.value,
    xField: el.xField.value,
    yField: el.yField.value,
    plotBy: el.plotBy.value,
    colorBy: el.colorBy.value,
    symbolBy: el.symbolBy.value,
    symbolScheme: el.symbolScheme.value,
    colorScheme: el.colorScheme.value,
    symbolSize: el.symbolSize.value,
    lineWidth: el.lineWidth.value,
    lineType: el.lineType.value,
    connectLines: el.connectLines.value,
    connectSeq: el.connectSeq.value,
    fitLine: el.fitLine.value,
    fitLineWidth: el.fitLineWidth.value,
    fitReport: el.fitReport.value,
    linkAxes: el.linkAxes.value,
    rowBy: el.rowBy.value,
    colBy: el.colBy.value,
    barStat: el.barStat.value,
    barStack: el.barStack.value,
    boxConnect: el.boxConnect.value,
    axisLabels: el.axisLabels.value,
    ticks: el.ticks.value,
    minorTicks: el.minorTicks.value
  };
}

function handlePlot() {
  enforceBarFields();
  enforceBoxFields();
  const config = buildConfig();
  const filters = readFilters();
  const filtered = applyFilters(dataset, filters, config.xField, config.yField);
  const rowBy = el.rowBy.value;
  const colBy = el.colBy.value;
  const grid = buildTraces(config, filtered, rowBy, colBy);
  const layout = buildLayout(config, grid, rowBy, colBy);

  const plot = {
    id: `plot-${Date.now()}`,
    plotType: config.plotType,
    traces: grid.traces,
    layout,
    timestamp: new Date().toLocaleTimeString(),
    fitStats: grid.fitStats,
    summaryStats: grid.summaryStats,
    fitReport: config.fitReport
  };

  state.plots.unshift(plot);
  renderPlot(plot);
  updatePlotCount();
}

function applyPreset(type) {
  if (type === "weekend") {
    el.filterXMin.value = "";
    el.filterXMax.value = "";
    el.filterYMin.value = "";
    el.filterYMax.value = "";
  }
  if (type === "outliers") {
    el.filterYMin.value = "60";
    el.filterYMax.value = "";
  }
}

function handleFileLoad() {
  const files = el.csvFile.files ? Array.from(el.csvFile.files) : [];
  if (!files.length) return;
  const file = files[files.length - 1];
  const reader = new FileReader();
  reader.onload = (event) => {
    const text = String(event.target.result || "");
    const parsed = parseCsv(text);
    state.datasets = { [file.name]: parsed };
    state.datasetOrder = [file.name];
    setDataset(parsed);
    if (el.datasetName) {
      el.datasetName.textContent = file.name;
    }
    if (el.statusPill) {
      el.statusPill.textContent = "Loaded 1 file";
    }
    el.csvFile.value = "";
  };
  reader.readAsText(file);
}

function rebuildDatasetSelect() {
  if (el.datasetName) {
    const name = state.datasetOrder[0] || "No file loaded";
    el.datasetName.textContent = name;
  }
}





function init() {
  el.plotButton.addEventListener("click", handlePlot);
  el.presetWeekend.addEventListener("click", () => applyPreset("weekend"));
  el.presetOutliers.addEventListener("click", () => applyPreset("outliers"));
  el.csvFile.addEventListener("change", handleFileLoad);
  el.addFilter.addEventListener("click", () => addFilterRow());
  el.plotBy.addEventListener("change", applyDefaultColorBy);
  el.saveFilters.addEventListener("click", () => {
    const payload = getFilterConfig();
    downloadJson(payload, "filters-config.json");
  });
  el.loadFilters.addEventListener("click", () => {
    el.loadFiltersFile.click();
  });
  el.loadFiltersFile.addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      try {
        const payload = JSON.parse(String(loadEvent.target.result || "{}"));
        applyFilterConfig(payload);
      } catch (error) {
        alert("Invalid filters config file.");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  });
  el.savePlot.addEventListener("click", () => {
    const payload = getPlotConfig();
    downloadJson(payload, "plot-config.json");
  });
  el.loadPlot.addEventListener("click", () => {
    el.loadPlotFile.click();
  });
  el.loadPlotFile.addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      try {
        const payload = JSON.parse(String(loadEvent.target.result || "{}"));
        applyPlotConfig(payload);
      } catch (error) {
        alert("Invalid plot config file.");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  });
  el.plotType.addEventListener("change", () => {
    updateXOptionsForPlotType();
    enforceBarFields();
    enforceBoxFields();
  });
  el.toggleFull.addEventListener("click", () => {
    document.body.classList.toggle("full-plot-mode");
    el.toggleFull.textContent = document.body.classList.contains("full-plot-mode") ? "Restore" : "Expand";
    const plotNode = el.plotArea.querySelector("div");
    if (plotNode) {
      Plotly.Plots.resize(plotNode);
    }
  });

  updatePlotCount();
}

document.addEventListener("DOMContentLoaded", () => {
  try {
    init();
  } catch (error) {
    if (el.datasetName) {
      el.datasetName.textContent = "JS error";
    }
    if (el.statusPill) {
      el.statusPill.textContent = "Init failed";
    }
    // eslint-disable-next-line no-console
    console.error(error);
  }
});







