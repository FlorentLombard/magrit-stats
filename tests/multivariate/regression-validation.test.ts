import { describe, expect, it } from "vitest";
import { regression } from "../../src/multivariate/engine";
import { predict, validatedRegression } from "../../src/multivariate/regression-validation";

const rows = Array.from({ length: 40 }, (_, i) => ({
  x: i,
  z: i % 7,
  y: 8 + 0.75 * i - 2 * (i % 7) + Math.sin(i),
}));

describe("held-out multiple regression", () => {
  it("uses a reproducible, disjoint split and computes scores from the held-out residuals", () => {
    const fit = validatedRegression(rows, "y", ["x", "z"], true, "exclude", 25, 42);
    const points = fit.validation.points;
    expect(fit.n).toBe(30);
    expect(points).toHaveLength(10);
    expect(points.every(({ row }) => !fit.indices.includes(row))).toBe(true);
    expect(validatedRegression(rows, "y", ["x", "z"], true, "exclude", 25, 42).indices).toEqual(fit.indices);
    const training = regression(fit.indices.map((i) => rows[i]), "y", ["x", "z"]);
    expect(fit.coefficients).toEqual(training.coefficients);
    const residuals = points.map(({ row, predicted }) => rows[row].y - predicted);
    expect(fit.validation.bias).toBeCloseTo(residuals.reduce((sum, e) => sum + e, 0) / 10);
    expect(fit.validation.mae).toBeCloseTo(residuals.reduce((sum, e) => sum + Math.abs(e), 0) / 10);
    expect(fit.validation.rmse).toBeCloseTo(Math.sqrt(residuals.reduce((sum, e) => sum + e * e, 0) / 10));
  });

  it("keeps held-out values out of the fit and predicts without a response column", () => {
    const fit = validatedRegression(rows, "y", ["x", "z"], true, "median", 25, 42);
    const heldOut = new Set(fit.validation.points.map(({ row }) => row));
    const perturbed = rows.map((row, i) => heldOut.has(i) ? { ...row, y: row.y + 1000 } : row);
    const next = validatedRegression(perturbed, "y", ["x", "z"], true, "median", 25, 42);
    expect(next.coefficients).toEqual(fit.coefficients);
    expect(next.validation.bias - fit.validation.bias).toBeCloseTo(1000);
    const [intercept, x, z] = fit.coefficients;
    const values = predict(fit, [{ x: 41, z: 2 }, { x: 41, z: null }, { x: 41 }]);
    expect(values[0]).toBeCloseTo(intercept.estimate + 41 * x.estimate + 2 * z.estimate);
    expect(values.slice(1)).toEqual([null, null]);
  });

  it("predicts without a constant and rejects a split too small to fit", () => {
    const fit = validatedRegression(rows, "y", ["x", "z"], false, "exclude", 25, 42);
    expect(predict(fit, [{ x: 0, z: 0 }])).toEqual([0]);
    expect(() => validatedRegression(rows.slice(0, 4), "y", ["x", "z"], true, "exclude", 50, 42)).toThrow();
  });
});
