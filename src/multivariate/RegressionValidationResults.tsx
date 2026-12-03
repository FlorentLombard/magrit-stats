import { For, Show, createMemo, createSignal } from "solid-js";
import * as Plot from "@observablehq/plot";
import { fitExtent } from "../store/MapStore";
import { layersDescriptionStore } from "../store/LayersDescriptionStore";
import Chart from "./Chart";
import { csv, download } from "./exports";
import { makeMap, type ResidualRepresentation } from "./integration";
import { centeredR2, predict, type RegressionValidation } from "./regression-validation";
import { ensureIds, ID, type AnalysisRecord } from "./store";
import Table from "./Table";

export function ResidualRepresentationSelect(props: {
  t: (fr: string, en: string) => string;
  value: ResidualRepresentation;
  onChange: (value: ResidualRepresentation) => void;
}) {
  return (
    <label>
      {props.t("Représentation des résidus", "Residual representation")}
      <select value={props.value} onChange={(e) => props.onChange(e.currentTarget.value as ResidualRepresentation)}>
        <option value="choropleth">{props.t("Aplats de couleurs", "Color fills")}</option>
        <option value="proportionalSymbols">{props.t("Symboles proportionnels", "Proportional symbols")}</option>
      </select>
    </label>
  );
}

export function RegressionValidationResults(props: {
  a: AnalysisRecord;
  t: (fr: string, en: string) => string;
  onMap: () => void;
  representation: ResidualRepresentation;
  onRepresentation: (value: ResidualRepresentation) => void;
}) {
  const t = props.t;
  const fit = () => props.a.result;
  const validation = (): RegressionValidation | undefined => {
    const saved = fit().validation;
    return Array.isArray(saved?.points) ? saved : undefined;
  };
  const [targetId, setTargetId] = createSignal("");
  const [error, setError] = createSignal("");
  const supports = (fields: { name: string; dataType: string }[]) =>
    fit().x.every((field: string) => fields?.some((f) => f.name === field && f.dataType === "number"));
  const layers = () => layersDescriptionStore.layers.filter((layer) =>
    layer.id !== props.a.layerId && !layer.statsAnalysisId && layer.data?.features?.length && supports(layer.fields),
  );
  const tables = () => layersDescriptionStore.tables.filter((table) => table.data.length && supports(table.fields));
  const targetLayer = () => layers().find((layer) => layer.id === targetId());
  const target = () => targetLayer() ?? tables().find((table) => table.id === targetId());
  const rows = () => targetLayer()?.data.features.map((feature) => feature.properties ?? {})
    ?? tables().find((table) => table.id === targetId())?.data
    ?? [];
  const predictions = createMemo(() => predict(fit(), rows()));
  const nPredicted = () => predictions().filter((value) => value !== null).length;
  const mapResiduals = () => {
    const points = validation()?.points;
    if (!points) return;
    try {
      makeMap(
        { ...props.a, result: { ...fit(), indices: points.map((point) => point.row) } },
        "residual", `${props.a.name} · ${t("Résidus de validation", "Validation residuals")}`, "REG_validation",
        points.map((point) => point.residual), props.representation,
      );
      setError("");
      props.onMap();
    } catch (e) {
      setError(String(e));
    }
  };
  const mapPredictions = () => {
    const layer = targetLayer();
    if (!layer) return;
    try {
      const values = predictions();
      ensureIds(layer.id);
      const features = layer.data.features;
      const id = makeMap(
        {
          ...props.a,
          layerId: layer.id,
          keys: features.map((feature) => String(feature.properties?.[ID])),
          result: { ...fit(), indices: features.map((_, i) => i) },
        },
        "predicted", `${layer.name} · ${t("Prédiction", "Prediction")} · ${fit().y}`, "REG_prediction", values,
      );
      fitExtent(id);
      setError("");
      props.onMap();
    } catch (e) {
      setError(String(e));
    }
  };
  const exportPredictions = () => {
    const layer = target();
    if (!layer) return;
    const values = predictions();
    const fields = layer.fields.map((field) => field.name).filter((field) => field !== ID);
    let output = "prediction";
    while (fields.includes(output)) output += "_";
    download(`${layer.name}-prediction.csv`, "\uFEFF" + csv([
      [...fields, output],
      ...rows().map((row, i) => [...fields.map((field) => row[field]), values[i]]),
    ]), "text/csv;charset=utf-8");
  };

  return (
    <>
      <Show when={validation()} fallback={
        <p>{t("Cette analyse a été enregistrée sans jeu de validation. Relancez le calcul pour évaluer la prédiction.", "This model was saved without a validation set. Refit it to assess predictions.")}</p>
      }>
        {(validated) => {
          const points = () => validated().points.map((point) => ({
            x: point.observed,
            y: point.predicted,
            key: props.a.keys[point.row],
            label: props.a.labels[point.row],
          }));
          return (
            <section>
              <h4>{t("Validation sur les observations réservées", "Validation on held-out observations")}</h4>
              <p>{t(
                "Le partage aléatoire est reproductible. Les scores de validation portent sur les lignes complètes réservées. Le biais est la moyenne d’observé moins prédit. Des observations voisines peuvent se retrouver dans les deux échantillons.",
                "The random split is reproducible. Validation metrics use complete held-out rows. Bias is the mean of observed minus predicted. Nearby observations may occur in both samples.",
              )}</p>
              <Table
                title={t("Scores de régression", "Regression metrics")}
                headers={[t("Échantillon", "Sample"), "n", "R²", "MAE", "RMSE", t("Biais", "Bias")]}
                rows={() => [
                  [t("Entraînement", "Training"), fit().n, centeredR2(fit().observed, fit().rmse ** 2), fit().mae, fit().rmse, fit().bias],
                  [t("Validation", "Validation"), validated().points.length, validated().r2 ?? centeredR2(validated().points.map((point) => point.observed), validated().rmse ** 2), validated().mae, validated().rmse, validated().bias],
                ]}
              />
              <p>{validated().reserved - validated().points.length} {t("ligne(s) de validation incomplète(s) écartée(s).", "incomplete validation row(s) excluded.")}</p>
              <Chart
                title={t("Observé et prédit · validation", "Observed and predicted · validation")}
                points={points}
                options={() => {
                  const vals = points().flatMap((point) => [point.x, point.y]);
                  const limits = vals.reduce(([low, high], value) => [Math.min(low, value), Math.max(high, value)], [Infinity, -Infinity]);
                  return {
                    x: { label: t("Observé", "Observed"), domain: limits },
                    y: { label: t("Prédit", "Predicted"), domain: limits, grid: true },
                    marks: [
                      Plot.line(limits.map((value) => ({ x: value, y: value })), { x: "x", y: "y", strokeDasharray: "5,4" }),
                      Plot.dot(points(), { x: "x", y: "y", title: "label", fill: "#287c66", r: 4, tip: true }),
                    ],
                  };
                }}
              />
              <button onClick={() => download(
                `${props.a.name}-validation.csv`,
                "\uFEFF" + csv([
                  ["id", "label", "observed", "predicted", "residual"],
                  ...validated().points.map((point) => [
                    props.a.keys[point.row], props.a.labels[point.row], point.observed, point.predicted, point.residual,
                  ]),
                ]),
                "text/csv;charset=utf-8",
              )}>{t("Exporter la validation (CSV)", "Export validation (CSV)")}</button>
              <ResidualRepresentationSelect t={t} value={props.representation} onChange={props.onRepresentation} />
              <button onClick={mapResiduals}>{t("Cartographier les résidus de validation", "Map validation residuals")}</button>
            </section>
          );
        }}
      </Show>
      <section>
        <h4>{t("Prédire sur de nouvelles données", "Predict on new data")}</h4>
        <p>{t("Importez une autre couche ou une table contenant les mêmes variables explicatives numériques et les mêmes unités.", "Import another layer or table with the same numeric predictors and units.")} <strong>{fit().x.join(", ")}</strong></p>
        <label>
          {t("Données à prédire", "Prediction data")}
          <select value={targetId()} onChange={(e) => setTargetId(e.currentTarget.value)}>
            <option value="">—</option>
            <optgroup label={t("Couches", "Layers")}>
              <For each={layers()}>{(layer) => <option value={layer.id}>{layer.name}</option>}</For>
            </optgroup>
            <optgroup label={t("Tables", "Tables")}>
              <For each={tables()}>{(table) => <option value={table.id}>{table.name}</option>}</For>
            </optgroup>
          </select>
        </label>
        <Show when={target()}>
          <p>{nPredicted()} / {predictions().length} {t("entités prédites. Les prédicteurs manquants laissent la prédiction vide.", "features predicted. Missing predictors leave the prediction blank.")}</p>
          <button onClick={exportPredictions} disabled={!nPredicted()}>{t("Exporter les prédictions (CSV)", "Export predictions (CSV)")}</button>
          <Show when={targetLayer()}>
            <button onClick={mapPredictions} disabled={!nPredicted()}>{t("Cartographier les prédictions", "Map predictions")}</button>
          </Show>
        </Show>
      </section>
      <Show when={error()}><p role="alert">{error()}</p></Show>
    </>
  );
}
