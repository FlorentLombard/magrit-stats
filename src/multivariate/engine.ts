/* Statistical extension, GPL-3.0-or-later. All computations are local. */
import { Matrix, SingularValueDecomposition } from "ml-matrix";
import jStat from "jstat";
export type Missing = "exclude" | "median" | "error";
export type Linkage = "ward" | "single" | "complete" | "average";
export type Distance = "euclidean" | "manhattan";
export const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
export const sum = (x: number[]) => x.reduce((a, b) => a + b, 0);
export const sd = (x: number[]) => Math.sqrt(sum(x.map((v) => (v - mean(x)) ** 2)) / (x.length - 1));
export const median = (x: number[]) => {
  const a = [...x].sort((a, b) => a - b);
  return (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2;
};
export const numeric = (v: unknown): number =>
  v === null || v === undefined || typeof v === "boolean" || (typeof v === "string" && !v.trim()) ? NaN : Number(v);
export function prepare(
  rows: Record<string, unknown>[],
  variables: string[],
  missing: Missing = "exclude",
  response?: string,
) {
  if (!variables.length || new Set(variables).size !== variables.length)
    throw Error("Sélectionnez des variables distinctes / Select distinct variables.");
  const all = rows.map((r) => variables.map((v) => numeric(r[v])));
  const med = variables.map((_, j) =>
    median(
      all
        .filter((r) => !response || Number.isFinite(r[variables.indexOf(response)]))
        .map((r) => r[j])
        .filter(Number.isFinite),
    ),
  );
  const indices: number[] = [],
    excluded: number[] = [],
    imputed: { row: number; variable: string }[] = [],
    data: number[][] = [];
  all.forEach((r, i) => {
    const bad = r.some((v) => !Number.isFinite(v));
    if (bad && missing === "error") throw Error(`Valeur manquante / Missing value: ${i + 1}`);
    if (bad && (missing === "exclude" || (response && !Number.isFinite(r[variables.indexOf(response)])))) {
      excluded.push(i);
      return;
    }
    const a = r.map((v, j) => {
      if (Number.isFinite(v)) return v;
      imputed.push({ row: i, variable: variables[j] });
      return med[j];
    });
    if (a.some((v) => !Number.isFinite(v))) throw Error("Variable entièrement manquante / Entirely missing variable.");
    indices.push(i);
    data.push(a);
  });
  if (data.length < 2) throw Error("Au moins deux observations complètes / At least two complete observations.");
  const means = variables.map((_, j) => mean(data.map((r) => r[j]))),
    sds = variables.map((_, j) => sd(data.map((r) => r[j])));
  const constants = variables.filter(
    (_, j) => !Number.isFinite(sds[j]) || sds[j] <= Number.EPSILON * Math.max(1, ...data.map((r) => Math.abs(r[j]))),
  );
  if (constants.length) throw Error(`Variables constantes / Constant variables: ${constants.join(", ")}`);
  return { data, indices, excluded, imputed, means, sds, variables, missing, n: data.length };
}
export function regression(
  rows: Record<string, unknown>[],
  y: string,
  x: string[],
  intercept = true,
  missing: Missing = "exclude",
) {
  if (!x.length || x.includes(y)) throw Error("Y et X doivent être distinctes / Y and X must differ.");
  const prep = prepare(rows, [y, ...x], missing, y),
    { data, n } = prep;
  const p = x.length + (intercept ? 1 : 0),
    df = n - p;
  if (df <= 0)
    throw Error("Nombre insuffisant d’observations pour les tests / Insufficient residual degrees of freedom.");
  const centers = x.map((_, j) => (intercept ? prep.means[j + 1] : 0)),
    scales = x.map((_, j) => prep.sds[j + 1]);
  const a = new Matrix(
    data.map((r) => [...(intercept ? [1] : []), ...x.map((_, j) => (r[j + 1] - centers[j]) / scales[j])]),
  );
  const decomp = new SingularValueDecomposition(a, { autoTranspose: true }),
    s = decomp.diagonal;
  const condition = s[0] / s[s.length - 1];
  if (!Number.isFinite(condition) || condition > 1e12)
    throw Error("Matrice singulière ou presque singulière / Singular or nearly singular matrix.");
  const b = decomp.solve(Matrix.columnVector(data.map((r) => r[0]))).to1DArray();
  const coeff = intercept
    ? [b[0] - sum(x.map((_, j) => (b[j + 1] * centers[j]) / scales[j])), ...x.map((_, j) => b[j + 1] / scales[j])]
    : b.map((v, j) => v / scales[j]);
  const observed = data.map((r) => r[0]),
    predicted = data.map(
      (r) => (intercept ? coeff[0] : 0) + sum(x.map((_, j) => coeff[j + (intercept ? 1 : 0)] * r[j + 1])),
    ),
    residuals = observed.map((v, i) => v - predicted[i]);
  const sse = sum(residuals.map((v) => v * v)),
    sigma2 = sse / df,
    tss = sum(observed.map((v) => (v - (intercept ? mean(observed) : 0)) ** 2));
  const r2 = 1 - sse / tss,
    adjustedR2 = 1 - ((1 - r2) * (n - (intercept ? 1 : 0))) / df;
  const u = decomp.leftSingularVectors,
    v = decomp.rightSingularVectors;
  const leverage = data.map((_, i) => sum(s.map((_, j) => u.get(i, j) ** 2)));
  const cov = v.mmul(Matrix.diag(s.map((q) => sigma2 / (q * q)))).mmul(v.transpose());
  const t = Matrix.zeros(p, p);
  if (intercept) {
    t.set(0, 0, 1);
    scales.forEach((q, j) => {
      t.set(j + 1, j + 1, 1 / q);
      t.set(0, j + 1, -centers[j] / q);
    });
  } else scales.forEach((q, j) => t.set(j, j, 1 / q));
  const rawcov = t.mmul(cov).mmul(t.transpose());
  const critical = jStat.studentt.inv(0.975, df);
  const coefficients = coeff.map((estimate, j) => {
    const se = Math.sqrt(Math.max(0, rawcov.get(j, j))),
      statistic = estimate / se;
    return {
      term: intercept && j === 0 ? "(Intercept)" : x[j - (intercept ? 1 : 0)],
      estimate,
      standardized: intercept && j === 0 ? null : (estimate * prep.sds[j + (intercept ? 0 : 1)]) / prep.sds[0],
      se,
      t: statistic,
      p: 2 * jStat.studentt.cdf(-Math.abs(statistic), df),
      lower: estimate - critical * se,
      upper: estimate + critical * se,
    };
  });
  const standardizedResiduals = residuals.map((e, i) =>
    leverage[i] >= 1 - 1e-14 ? null : e / Math.sqrt(sigma2 * (1 - leverage[i])),
  );
  const cook = residuals.map((e, i) =>
    leverage[i] >= 1 - 1e-14 ? null : (((e * e) / (p * sigma2)) * leverage[i]) / (1 - leverage[i]) ** 2,
  );
  const vif = x.map((_, j) => {
    if (x.length === 1) return 1;
    const z = new Matrix(
      data.map((r) =>
        x.map((_, k) => (k === j ? 0 : (r[k + 1] - prep.means[k + 1]) / scales[k])).filter((_, k) => k !== j),
      ),
    );
    const target = data.map((r) => (r[j + 1] - prep.means[j + 1]) / scales[j]);
    const sv = new SingularValueDecomposition(z, { autoTranspose: true });
    const pred = z.mmul(sv.solve(Matrix.columnVector(target))).to1DArray();
    return sum(target.map((q) => q * q)) / sum(target.map((q, i) => (q - pred[i]) ** 2));
  });
  const f = (tss - sse) / x.length / sigma2;
  return {
    kind: "regression" as const,
    ...prep,
    y,
    x,
    intercept,
    coefficients,
    observed,
    predicted,
    residuals,
    standardizedResiduals,
    leverage,
    cook,
    r2,
    adjustedR2,
    rmse: Math.sqrt(sse / n),
    mae: mean(residuals.map(Math.abs)),
    sigma: Math.sqrt(sigma2),
    df,
    f,
    fP: Math.max(0, 1 - jStat.centralF.cdf(f, x.length, df)),
    vif,
    condition,
    validation: "training only",
  };
}
export function pca(rows: Record<string, unknown>[], variables: string[], scale = true, missing: Missing = "exclude") {
  if (variables.length < 2)
    throw Error("ACP : sélectionnez au moins deux variables / PCA needs at least two variables.");
  const prep = prepare(rows, variables, missing),
    { data, n, means, sds } = prep;
  const z = new Matrix(data.map((r) => r.map((v, j) => (v - means[j]) / (scale ? sds[j] : 1))));
  const sv = new SingularValueDecomposition(z, { autoTranspose: true }),
    rotation = sv.rightSingularVectors.to2DArray();
  const eigenvalues = sv.diagonal.map((v) => (v * v) / (n - 1));
  const scores = z.mmul(sv.rightSingularVectors).to2DArray();
  const total = sum(eigenvalues),
    explained = eigenvalues.map((v) => (v / total) * 100),
    cumulative = explained.map((_, i) => sum(explained.slice(0, i + 1)));
  const coordinates = variables.map((_, j) => eigenvalues.map((l, k) => rotation[j][k] * Math.sqrt(l)));
  const correlations = coordinates.map((r, j) => r.map((v) => v / (scale ? 1 : sds[j])));
  const variableContributions = rotation.map((r) => r.map((v) => 100 * v * v));
  const variableCos2 = correlations.map((r) => r.map((v) => v * v));
  const individualContributions = scores.map((r) =>
    r.map((v, k) => (eigenvalues[k] > total * 1e-14 ? (100 * v * v) / ((n - 1) * eigenvalues[k]) : 0)),
  );
  const individualCos2 = scores.map((r) =>
    r.map((v) => (sum(r.map((q) => q * q)) ? (v * v) / sum(r.map((q) => q * q)) : 0)),
  );
  const correlationMatrix = variables.map((_, j) =>
    variables.map((_, k) => sum(data.map((r) => (r[j] - means[j]) * (r[k] - means[k]))) / ((n - 1) * sds[j] * sds[k])),
  );
  return {
    kind: "pca" as const,
    ...prep,
    scale,
    rotation,
    eigenvalues,
    scores,
    explained,
    cumulative,
    coordinates,
    correlations,
    variableContributions,
    variableCos2,
    individualContributions,
    individualCos2,
    correlationMatrix,
    rank: eigenvalues.filter((v) => v > total * 1e-12).length,
  };
}
export function hierarchy(data: number[][], distance: Distance = "euclidean", linkage: Linkage = "ward") {
  const n = data.length;
  if (n < 2) throw Error("CAH : au moins 2 individus / At least 2 observations.");
  if (n > 1500)
    throw Error("CAH exacte limitée à 1 500 individus dans cette version / Exact HAC limited to 1,500 observations.");
  if (linkage === "ward" && distance !== "euclidean")
    throw Error("Ward.D2 exige la distance euclidienne / Ward.D2 requires Euclidean distance.");
  const dist = (a: number[], b: number[]) =>
    distance === "manhattan"
      ? sum(a.map((v, j) => Math.abs(v - b[j])))
      : Math.sqrt(sum(a.map((v, j) => (v - b[j]) ** 2)));
  const original = new Float64Array(n * n),
    d = new Float64Array(n * n),
    active = new Uint8Array(n).fill(1),
    sizes = new Int32Array(n).fill(1),
    ids = Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < i; j++) {
      const v = dist(data[i], data[j]);
      original[i * n + j] = original[j * n + i] = v;
      d[i * n + j] = d[j * n + i] = linkage === "ward" ? v * v : v;
    }
  const merges: { left: number; right: number; height: number; size: number }[] = [];
  for (let step = 0; step < n - 1; step++) {
    let best = Infinity,
      a = -1,
      b = -1;
    for (let i = 0; i < n; i++)
      if (active[i])
        for (let j = 0; j < i; j++)
          if (active[j] && d[i * n + j] < best) {
            best = d[i * n + j];
            a = j;
            b = i;
          }
    const sa = sizes[a],
      sb = sizes[b];
    merges.push({
      left: ids[a],
      right: ids[b],
      height: linkage === "ward" ? Math.sqrt(Math.max(0, best)) : best,
      size: sa + sb,
    });
    for (let k = 0; k < n; k++)
      if (active[k] && k !== a && k !== b) {
        const da = d[a * n + k],
          db = d[b * n + k],
          sk = sizes[k];
        let next;
        if (linkage === "single") next = Math.min(da, db);
        else if (linkage === "complete") next = Math.max(da, db);
        else if (linkage === "average") next = (sa * da + sb * db) / (sa + sb);
        else next = ((sa + sk) * da + (sb + sk) * db - sk * best) / (sa + sb + sk);
        d[a * n + k] = d[k * n + a] = Math.max(0, next);
      }
    active[b] = 0;
    sizes[a] = sa + sb;
    ids[a] = n + step;
  }
  return { merges, distances: Array.from(original), n, distance, linkage };
}
export function cutTree(tree: ReturnType<typeof hierarchy>, k: number) {
  const { n, merges } = tree;
  if (!Number.isInteger(k) || k < 1 || k > n) throw Error("Nombre de classes invalide / Invalid class count.");
  const members: number[][] = Array.from({ length: n }, (_, i) => [i]),
    active = new Set(Array.from({ length: n }, (_, i) => i));
  merges.forEach((m, i) => {
    members.push([...members[m.left], ...members[m.right]]);
    if (i < n - k) {
      active.delete(m.left);
      active.delete(m.right);
      active.add(n + i);
    }
  });
  const groups = [...active].map((i) => members[i]).sort((a, b) => Math.min(...a) - Math.min(...b));
  const labels = new Array(n);
  groups.forEach((g, c) => g.forEach((i) => (labels[i] = c + 1)));
  const silhouette = labels.map((c, i) => {
    if (k === 1 || k === n) return null;
    const own = groups[c - 1];
    if (own.length === 1) return 0;
    const a = sum(own.filter((j) => j !== i).map((j) => tree.distances[i * n + j])) / (own.length - 1);
    const b = Math.min(
      ...groups.filter((_, q) => q !== c - 1).map((g) => mean(g.map((j) => tree.distances[i * n + j]))),
    );
    return Math.max(a, b) ? (b - a) / Math.max(a, b) : 0;
  });
  return {
    k,
    labels,
    groups,
    silhouette,
    silhouetteMean: k === 1 || k === n ? null : mean(silhouette as number[]),
    silhouetteByClass: groups.map((g) => (k === 1 || k === n ? null : mean(g.map((i) => silhouette[i] as number)))),
  };
}
export function profiles(raw: number[][], labels: number[]) {
  const p = raw[0].length,
    k = Math.max(...labels),
    means = Array.from({ length: p }, (_, j) => mean(raw.map((r) => r[j]))),
    sds = Array.from({ length: p }, (_, j) => sd(raw.map((r) => r[j])));
  const classes = Array.from({ length: k }, (_, q) => {
    const g = raw.filter((_, i) => labels[i] === q + 1);
    const av = means.map((_, j) => mean(g.map((r) => r[j])));
    return {
      class: q + 1,
      n: g.length,
      proportion: g.length / raw.length,
      means: av,
      medians: means.map((_, j) => median(g.map((r) => r[j]))),
      sds: means.map((_, j) => (g.length === 1 ? null : sd(g.map((r) => r[j])))),
      standardized: av.map((v, j) => (sds[j] ? (v - means[j]) / sds[j] : 0)),
    };
  });
  const total = sum(raw.map((r) => sum(r.map((v, j) => (v - means[j]) ** 2)))),
    within = sum(raw.map((r, i) => sum(r.map((v, j) => (v - classes[labels[i] - 1].means[j]) ** 2))));
  return { classes, total, within, between: total - within, betweenRatio: total ? (total - within) / total : 0 };
}
export function cluster(
  rows: Record<string, unknown>[],
  variables: string[],
  scale = true,
  missing: Missing = "exclude",
  distance: Distance = "euclidean",
  linkage: Linkage = "ward",
  k = 4,
) {
  const prep = prepare(rows, variables, missing),
    data = prep.data.map((r) => r.map((v, j) => (scale ? (v - prep.means[j]) / prep.sds[j] : v))),
    tree = hierarchy(data, distance, linkage),
    cut = cutTree(tree, k);
  return {
    kind: "cluster" as const,
    ...prep,
    scale,
    tree,
    ...cut,
    profiles: profiles(prep.data, cut.labels),
    inputData: data,
  };
}
export function adjustedRand(a: (string | number)[], b: (string | number)[]) {
  if (a.length !== b.length || a.length < 2)
    throw Error("Au moins deux individus communs / At least two shared observations.");
  const ua = [...new Set(a)],
    ub = [...new Set(b)],
    counts = ua.map((x) => ub.map((y) => a.filter((v, i) => v === x && b[i] === y).length));
  const choose = (n: number) => (n * (n - 1)) / 2,
    ab = sum(counts.flat().map(choose)),
    ax = sum(counts.map((r) => choose(sum(r)))),
    bx = sum(ub.map((_, j) => choose(sum(counts.map((r) => r[j]))))),
    expected = (ax * bx) / choose(a.length),
    max = (ax + bx) / 2;
  return {
    ari: Math.abs(max - expected) < 1e-14 ? 1 : (ab - expected) / (max - expected),
    counts,
    rows: ua,
    columns: ub,
    n: a.length,
  };
}
export type Result = ReturnType<typeof regression> | ReturnType<typeof pca> | ReturnType<typeof cluster>;
