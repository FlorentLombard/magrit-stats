// @vitest-environment node
import { describe, it, expect } from "vitest";
import { regression, pca, cluster, hierarchy, cutTree, prepare, adjustedRand } from "../../src/multivariate/engine";
const rows = Array.from({ length: 20 }, (_, i) => ({
  x: i + 1,
  z: Math.sin(i * 0.8),
  y: 4 + 2 * (i + 1) - 3 * Math.sin(i * 0.8) + Math.cos(i * 1.7) * 0.4,
}));
describe("Multivariate numerical safeguards", () => {
  it("OLS recovers known coefficients and diagnostic identities", () => {
    const r = regression(rows, "y", ["x", "z"]);
    expect(r.coefficients[1].estimate).toBeCloseTo(2, 2);
    expect(r.coefficients[2].estimate).toBeCloseTo(-3, 1);
    expect(r.leverage.reduce((a, b) => a + b, 0)).toBeCloseTo(3, 10);
    expect(r.residuals.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 9);
  });
  it("Rejects constant and singular designs", () => {
    expect(() =>
      regression(
        rows.map((r) => ({ ...r, z: r.x * 2 })),
        "y",
        ["x", "z"],
      ),
    ).toThrow(/singuli/);
    expect(() =>
      pca(
        rows.map((r) => ({ ...r, z: 1 })),
        ["x", "z"],
      ),
    ).toThrow(/constant/);
  });
  it("Preserves source row indices with missing values", () => {
    const r = regression(
      rows.map((r, i) => (i === 3 ? { ...r, z: null } : r)),
      "y",
      ["x", "z"],
    );
    expect(r.excluded).toEqual([3]);
    expect(r.indices[3]).toBe(4);
    expect(r.n).toBe(19);
  });
  it("Handles blanks and explicit missing strategies", () => {
    expect(
      prepare(
        [
          { a: 1, b: 2 },
          { a: 2, b: "" },
          { a: 3, b: 5 },
        ],
        ["a", "b"],
      ).indices,
    ).toEqual([0, 2]);
    expect(() =>
      prepare(
        [
          { a: 1, b: 2 },
          { a: 2, b: null },
        ],
        ["a", "b"],
        "error",
      ),
    ).toThrow();
    expect(
      prepare(
        [
          { a: 1, b: 2 },
          { a: 2, b: null },
          { a: 3, b: 6 },
        ],
        ["a", "b"],
        "median",
      ).data[1][1],
    ).toBe(4);
  });
  it("PCA preserves Euclidean distances across all components", () => {
    const p = pca(rows, ["x", "z", "y"]);
    const z = p.data.map((r) => r.map((v, j) => (v - p.means[j]) / p.sds[j]));
    for (let i = 1; i < z.length; i++) {
      const a = z[i].reduce((s, v, j) => s + (v - z[0][j]) ** 2, 0),
        b = p.scores[i].reduce((s, v, j) => s + (v - p.scores[0][j]) ** 2, 0);
      expect(a).toBeCloseTo(b, 9);
    }
    const a = cutTree(hierarchy(z), 4).labels,
      b = cutTree(hierarchy(p.scores), 4).labels;
    expect(adjustedRand(a, b).ari).toBe(1);
    expect(p.individualContributions.reduce((s, r) => s + r[0], 0)).toBeCloseTo(100, 10);
  });
  it("Ward and Manhattan are incompatible", () => {
    expect(() => hierarchy([[0], [1]], "manhattan", "ward")).toThrow(/Ward/);
  });
  it("Every linkage gives a full monotone hierarchy, duplicate-safe", () => {
    for (const distance of ["euclidean", "manhattan"] as const)
      for (const method of ["single", "complete", "average", "ward"] as const) {
        if (distance === "manhattan" && method === "ward") continue;
        const t = hierarchy(
          [
            [0, 0],
            [0, 0],
            [2, 1],
            [9, 9],
          ],
          distance,
          method,
        );
        expect(t.merges).toHaveLength(3);
        expect(t.merges[0].height).toBe(0);
        expect(cutTree(t, 2).labels).toEqual([1, 1, 1, 2]);
        expect(cutTree(t, 1).silhouetteMean).toBeNull();
        expect(cutTree(t, 4).silhouetteMean).toBeNull();
      }
  });
  it("Rejects undersized regressions and invalid cuts", () => {
    expect(() => regression(rows.slice(0, 3), "y", ["x", "z"])).toThrow();
    expect(() => cutTree(hierarchy([[1], [2]]), 3)).toThrow();
  });
  it("ARI is invariant to class numbering", () => expect(adjustedRand([1, 1, 2, 2], [8, 8, 7, 7]).ari).toBe(1));
  it("Rejects excessive exact HAC sizes", () =>
    expect(() => hierarchy(Array.from({ length: 1501 }, (_, i) => [i]))).toThrow(/1,500/));
});
