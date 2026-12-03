import fs from "node:fs";
import { regression, pca, cluster, hierarchy, cutTree, adjustedRand } from "../src/multivariate/engine.ts";
const rows = JSON.parse(fs.readFileSync("validation/fixture.json", "utf8"));
const result: any = {
  regression: regression(rows, "y", ["x", "z", "w"]),
  noIntercept: regression(rows, "y", ["x", "z", "w"], false),
  pca: pca(rows, ["x", "z", "w", "y"]),
  pcaCentered: pca(rows, ["x", "z", "w", "y"], false),
  clusters: {},
};
for (const distance of ["euclidean", "manhattan"] as const)
  for (const method of ["single", "complete", "average", "ward"] as const) {
    if (distance === "manhattan" && method === "ward") continue;
    result.clusters[`${distance}_${method}`] = cluster(
      rows,
      ["x", "z", "w", "y"],
      true,
      "exclude",
      distance,
      method,
      4,
    );
  }
const scaled = result.pca.data.map((r: number[]) => r.map((v, j) => (v - result.pca.means[j]) / result.pca.sds[j]));
result.pcaWard = {
  tree: hierarchy(result.pca.scores),
  labels: cutTree(hierarchy(result.pca.scores), 4).labels,
  ari: adjustedRand(cutTree(hierarchy(scaled), 4).labels, cutTree(hierarchy(result.pca.scores), 4).labels).ari,
};
fs.writeFileSync("validation/javascript-results.json", JSON.stringify(result, null, 2));
const timings = [];
for (const n of [100, 250, 500, 1000, 1500]) {
  const data = Array.from({ length: n }, (_, i) => [
    Math.sin(i * 0.91),
    Math.cos(i * 0.51),
    i / n,
    Math.sin(i * 0.3) * Math.cos(i),
  ]);
  const start = performance.now();
  const t = hierarchy(data);
  const elapsed = performance.now() - start;
  timings.push({
    n,
    milliseconds: elapsed,
    typedArrayBytes: n * n * 16 + n * 5,
    serializedTreeBytes: JSON.stringify(t).length,
    heapUsedBytes: process.memoryUsage().heapUsed,
  });
  console.log(n, elapsed.toFixed(1));
}
fs.writeFileSync("validation/benchmarks.json", JSON.stringify(timings, null, 2));
