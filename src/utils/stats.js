/** Small, dependency-free statistics for trend analysis. */

export const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
export const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Solve A·x = b (Gaussian elimination with partial pivoting). */
function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
    x[r] = s / M[r][r];
  }
  return x;
}

/**
 * Seasonal trend model for monthly data: y = a + b·t + Σk (ck cos 2πkt + dk sin 2πkt), k = 1..2.
 * t in decimal years. Returns predict(t) and a prediction interval that widens away from the data.
 */
export function seasonalTrendFit(points) {
  const t0 = mean(points.map((p) => p.t));
  const feats = (t) => { const w = 2 * Math.PI * t; return [1, t - t0, Math.cos(w), Math.sin(w), Math.cos(2 * w), Math.sin(2 * w)]; };
  const X = points.map((p) => feats(p.t));
  const k = X[0].length;
  const XtX = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0)));
  const Xty = Array.from({ length: k }, (_, i) => X.reduce((s, r, n) => s + r[i] * points[n].y, 0));
  const beta = solve(XtX, Xty);
  const predict = (t) => feats(t).reduce((s, f, i) => s + f * beta[i], 0);
  const resid = points.map((p) => p.y - predict(p.t));
  const sigma = Math.sqrt(resid.reduce((s, r) => s + r * r, 0) / Math.max(1, points.length - k));
  const sxx = points.reduce((s, p) => s + (p.t - t0) ** 2, 0);
  const band = (t, z = 1.645) => z * sigma * Math.sqrt(1 + 1 / points.length + (t - t0) ** 2 / sxx);
  const ssTot = points.reduce((s, p) => s + (p.y - mean(points.map((q) => q.y))) ** 2, 0);
  return { beta, slopePerYear: beta[1], predict, band, sigma, r2: 1 - resid.reduce((s, r) => s + r * r, 0) / ssTot };
}

/** Theil–Sen robust slope (median of pairwise slopes) — standard for climate trend estimation. */
export function theilSen(points) {
  const slopes = [];
  for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) if (points[j].x !== points[i].x) slopes.push((points[j].y - points[i].y) / (points[j].x - points[i].x));
  const slope = median(slopes);
  const intercept = median(points.map((p) => p.y - slope * p.x));
  const resid = points.map((p) => p.y - (intercept + slope * p.x));
  const sigma = Math.sqrt(resid.reduce((s, r) => s + r * r, 0) / Math.max(1, points.length - 2));
  return { slope, intercept, sigma, predict: (x) => intercept + slope * x };
}

const erf = (x) => {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x >= 0 ? y : -y;
};
const normCdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));

/** Mann–Kendall trend test (two-sided). p < 0.05 → statistically significant monotonic trend. */
export function mannKendall(values) {
  const n = values.length;
  let s = 0;
  for (let i = 0; i < n - 1; i++) for (let j = i + 1; j < n; j++) s += Math.sign(values[j] - values[i]);
  const varS = (n * (n - 1) * (2 * n + 5)) / 18;
  const z = s > 0 ? (s - 1) / Math.sqrt(varS) : s < 0 ? (s + 1) / Math.sqrt(varS) : 0;
  const p = 2 * (1 - normCdf(Math.abs(z)));
  return { s, z, p, significant: p < 0.05, direction: z > 0 ? "increasing" : z < 0 ? "decreasing" : "no trend" };
}

export const rollingMean = (points, window = 12) =>
  points.map((p, i) => (i + 1 < window ? null : { ...p, y: mean(points.slice(i + 1 - window, i + 1).map((q) => q.y)) })).filter(Boolean);

/**
 * Sen's slope with its confidence interval (Gilbert 1987). Returns { slope, lo, hi } in units per x.
 * alpha = 0.10 → 90% interval, the convention used in climate trend reporting.
 */
export function senSlopeCI(points, alpha = 0.1) {
  const slopes = [];
  for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) if (points[j].x !== points[i].x) slopes.push((points[j].y - points[i].y) / (points[j].x - points[i].x));
  slopes.sort((a, b) => a - b);
  const n = points.length, N = slopes.length;
  const varS = (n * (n - 1) * (2 * n + 5)) / 18;
  const z = alpha === 0.05 ? 1.96 : 1.645;
  const C = z * Math.sqrt(varS);
  const m1 = Math.max(0, Math.round((N - C) / 2) - 1), m2 = Math.min(N - 1, Math.round((N + C) / 2));
  return { slope: median(slopes), lo: slopes[m1], hi: slopes[m2] };
}
