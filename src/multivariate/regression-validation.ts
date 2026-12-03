import { mean, numeric, regression } from "./engine";
import type { Missing } from "./engine";

type Row = Record<string, unknown>;
type FittedModel = Pick<ReturnType<typeof regression>, "x" | "intercept" | "coefficients">;

export function predict(model: FittedModel, rows: Row[]) {
  const offset = Number(model.intercept);
  return rows.map((row) => {
    const values = model.x.map((field) => numeric(row[field]));
    if (!values.every(Number.isFinite)) return null;
    const intercept = model.intercept ? model.coefficients[0].estimate : 0;
    const prediction = values.reduce(
      (value, x, j) => value + x * model.coefficients[j + offset].estimate,
      intercept,
    );
    return Number.isFinite(prediction) ? prediction : null;
  });
}

export function centeredR2(observed: number[], meanSquaredError: number) {
  const average = mean(observed);
  const variance = mean(observed.map((value) => (value - average) ** 2));
  return variance > 0 ? 1 - meanSquaredError / variance : null;
}

export function validatedRegression(
  rows: Row[],
  y: string,
  x: string[],
  intercept: boolean,
  missing: Missing,
  validationPercent: number,
  seed: number,
) {
  if (!Number.isInteger(validationPercent) || validationPercent < 1 || validationPercent > 99)
    throw Error("Part de validation : 1 à 99 % / Validation share: 1 to 99%.");
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw Error("Graine : entier de 0 à 4 294 967 295 / Seed: integer from 0 to 4,294,967,295.");
  const shuffled = rows.map((_, i) => i);
  let state = seed >>> 0;
  for (let i = shuffled.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((state / 0x100000000) * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const nValidation = Math.max(2, Math.round(rows.length * validationPercent / 100));
  if (rows.length - nValidation <= x.length + Number(intercept))
    throw Error("Effectif d’entraînement insuffisant / Insufficient training observations.");
  const validationRows = shuffled.slice(0, nValidation).sort((a, b) => a - b);
  const trainingRows = shuffled.slice(nValidation).sort((a, b) => a - b);
  const { cook: _cook, leverage: _leverage, ...fit } = regression(
    trainingRows.map((i) => rows[i]), y, x, intercept, missing,
  );
  const predictions = predict(fit, validationRows.map((i) => rows[i]));
  const validation = validationRows.flatMap((row, i) => {
    const observed = numeric(rows[row][y]);
    const predicted = predictions[i];
    return predicted === null || !Number.isFinite(observed)
      ? []
      : [{ row, observed, predicted, residual: observed - predicted }];
  });
  if (validation.length < 2)
    throw Error("Au moins deux observations complètes en validation / At least two complete validation observations.");
  const residuals = validation.map((point) => point.residual);
  const mse = mean(residuals.map((v) => v * v));
  return {
    ...fit,
    indices: fit.indices.map((i) => trainingRows[i]),
    excluded: fit.excluded.map((i) => trainingRows[i]),
    imputed: fit.imputed.map((entry) => ({ ...entry, row: trainingRows[entry.row] })),
    bias: mean(fit.residuals),
    validation: {
      points: validation,
      reserved: validationRows.length,
      mae: mean(residuals.map(Math.abs)),
      rmse: Math.sqrt(mse),
      r2: centeredR2(validation.map((point) => point.observed), mse),
      bias: mean(residuals),
    },
  };
}

export type RegressionValidation = ReturnType<typeof validatedRegression>["validation"];
