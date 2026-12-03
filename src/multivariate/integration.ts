import { produce, unwrap } from "solid-js/store";
import { layersDescriptionStore, setLayersDescriptionStore } from "../store/LayersDescriptionStore";
import { applicationSettingsStore } from "../store/ApplicationSettingsStore";
import { coordsPointOnFeature } from "../helpers/geo";
import { generateIdLayer } from "../helpers/layers";
import { generateIdLegend } from "../helpers/legends";
import { getPossibleLegendPosition } from "../components/LegendRenderer/common";
import { ID, AnalysisRecord } from "./store";
export function outputColumns(a: AnalysisRecord): Record<string, (number | string | null)[]> {
  const r = a.result;
  if (a.kind === "regression")
    return {
      observed: r.observed,
      predicted: r.predicted,
      residual: r.residuals,
      residual_std: r.standardizedResiduals,
      residual_abs: r.residuals.map(Math.abs),
    };
  if (a.kind === "cluster") return { class: r.labels.map(String), silhouette: r.silhouette };
  const result: Record<string, number[]> = {};
  r.eigenvalues.forEach((_: number, j: number) => {
    result[`CP${j + 1}`] = r.scores.map((v: number[]) => v[j]);
    result[`contrib_CP${j + 1}`] = r.individualContributions.map((v: number[]) => v[j]);
    result[`cos2_CP${j + 1}`] = r.individualCos2.map((v: number[]) => v[j]);
  });
  result.cos2_plan12 = r.individualCos2.map((v: number[]) => v[0] + (v[1] || 0));
  return result;
}
export function addColumns(a: AnalysisRecord, prefix: string) {
  if (!/^[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_]*$/.test(prefix))
    throw Error("Préfixe : lettres, chiffres et _ / Prefix: letters, digits and _.");
  const cols = outputColumns(a),
    names = Object.keys(cols).map((k) => `${prefix}_${k}`),
    layer = layersDescriptionStore.layers.find((l) => l.id === a.layerId)!;
  if (names.some((k) => layer.fields.some((f) => f.name === k)))
    throw Error("Ces noms existent déjà. Choisissez un autre préfixe / Names already exist; choose another prefix.");
  const rowByKey = new Map(a.result.indices.map((row: number, i: number) => [a.keys[row], i]));
  setLayersDescriptionStore(
    produce((s: any) => {
      const l = s.layers.find((v: any) => v.id === a.layerId);
      l.data.features.forEach((f: any) => {
        const i = rowByKey.get(f.properties[ID]) as number | undefined;
        Object.entries(cols).forEach(([key, values], j) => {
          f.properties[names[j]] = i === undefined ? null : values[i];
        });
      });
      Object.keys(cols).forEach((key, j) =>
        l.fields.push({
          name: names[j],
          dataType: key === "class" ? "string" : "number",
          type: key === "class" ? "categorical" : "ratio",
          hasMissingValues: rHasMissing(a, cols[key]),
        }),
      );
      const rec = l.multivariate.find((r: any) => r.id === a.id);
      if (rec) rec.fields.push(...names);
    }),
  );
  return names;
}
function rHasMissing(a: AnalysisRecord, v: any[]) {
  return a.result.excluded.length > 0 || v.some((x) => x === null);
}
export type ResidualRepresentation = "choropleth" | "proportionalSymbols";

export function makeMap(
  a: AnalysisRecord, column: string, title: string, prefix: string,
  explicitValues?: (number | null)[],
  representation: ResidualRepresentation = "choropleth",
) {
  const source = layersDescriptionStore.layers.find((l) => l.id === a.layerId)!;
  const values = explicitValues ?? outputColumns(a)[column];
  if (!values) throw Error("Variable absente / Missing output.");
  const field = `${prefix}_${column}`;
  const rowByKey = new Map(a.result.indices.map((row: number, i: number) => [a.keys[row], i]));
  const data = JSON.parse(JSON.stringify(unwrap(source.data)));
  data.features.forEach((f: any) => {
    const ix = rowByKey.get(f.properties[ID]) as number | undefined;
    f.properties[field] = ix === undefined ? null : values[ix];
  });
  const symbols = representation === "proportionalSymbols";
  if (symbols) {
    for (const feature of data.features) {
      if (!feature.geometry) continue;
      const coordinates = feature.geometry.type === "Point"
        ? feature.geometry.coordinates
        : coordsPointOnFeature(feature.geometry);
      feature.geometry = { type: "Point", coordinates, originalCoordinates: coordinates };
    }
    data.features = data.features.filter((feature: any) =>
      feature.geometry && Number.isFinite(feature.properties[field]),
    ).sort((a: any, b: any) => Math.abs(b.properties[field]) - Math.abs(a.properties[field]));
  }
  const id = generateIdLayer(),
    categorical = column === "class",
    signed = /residual$|residual_std|CP\d+$/.test(column) && !column.includes("cos2") && !column.includes("contrib");
  const numeric = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  if (!numeric.length && !categorical) throw Error("Aucune valeur cartographiable / No finite value to map.");
  const extent = Math.max(...numeric.map(Math.abs), 1e-12),
    lo = Math.min(...numeric),
    hi = Math.max(...numeric),
    breaks = signed
      ? [-extent, -extent * 0.6, -extent * 0.2, extent * 0.2, extent * 0.6, extent]
      : Array.from({ length: 6 }, (_, i) => (hi > lo ? lo : lo - 0.5) + ((hi > lo ? hi - lo : 1) * i) / 5);
  const colors = signed
    ? ["#2166ac", "#67a9cf", "#f7f7f7", "#ef8a62", "#b2182b"]
    : ["#eff3ff", "#bdd7e7", "#6baed6", "#3182bd", "#08519c"];
  const mapping = Array.from({ length: a.result.k || 0 }, (_, i) => ({
    value: String(i + 1),
    categoryName: a.classNames[i] || `Classe ${i + 1}`,
    color: a.colors[i % a.colors.length],
    count: a.result.labels.filter((v: number) => v === i + 1).length,
    show: true,
  }));
  mapping.push({
    value: null as any,
    categoryName: "No data",
    color: "#dddddd",
    count: data.features.length - values.length,
    show: true,
  });
  const layer: any = {
    ...JSON.parse(JSON.stringify(unwrap(source))),
    id,
    name: title,
    data,
    fields: [
      ...source.fields.filter((f) => f.name !== field),
      {
        name: field,
        dataType: categorical ? "string" : "number",
        type: categorical ? "categorical" : "ratio",
        hasMissingValues: values.length < data.features.length || values.some((value) => value === null),
      },
    ],
    multivariate: [],
    statsAnalysisId: a.id,
    type: symbols ? "point" : source.type,
    representationType: categorical ? "categoricalChoropleth" : representation,
    visible: true,
    fillOpacity: 1,
    strokeColor: "#444444",
    strokeWidth: 0.35,
    strokeOpacity: 1,
    dropShadow: null,
    rendererParameters: symbols
      ? {
          variable: field,
          symbolType: "circle",
          referenceRadius: 22,
          referenceValue: extent,
          avoidOverlapping: false,
          iterations: 100,
          movable: false,
          colorMode: "positiveNegative",
          color: ["#b2182b", "#2166ac"],
        }
      : categorical
      ? { variable: field, mapping }
      : {
          variable: field,
          method: "manual",
          classes: 5,
          breaks,
          palette: {
            id: "stats-diverging",
            name: signed ? "RdBu" : "Blues",
            number: 5,
            type: signed ? "diverging" : "sequential",
            colors,
            provenance: "user",
            reversed: false,
          },
          noDataColor: "#dddddd",
          entitiesByClass: Array.from(
            { length: 5 },
            (_, i) =>
              numeric.filter((v) => v >= breaks[i] && (i === 4 ? v <= breaks[i + 1] : v < breaks[i + 1])).length,
          ),
        },
  };
  const defaults = applicationSettingsStore.defaultLegendSettings;
  const legendBase = {
    id: generateIdLegend(),
    layerId: id,
    title: { ...defaults.title, text: title },
    subtitle: { ...defaults.subtitle, text: a.name },
    note: { ...defaults.note, text: "Magrit – Analyse multivariée" },
    position: getPossibleLegendPosition(150, 300),
    visible: true,
    roundDecimals: 2,
    backgroundRect: { visible: false },
  };
  const signedLegend = [Math.min(0, lo), Math.max(0, hi)].filter((value) => value !== 0);
  const legend = symbols ? {
    ...legendBase,
    type: "proportional",
    layout: "vertical",
    values: signedLegend.length ? signedLegend : [0],
    spacing: 10,
    labels: { ...defaults.labels },
    symbolType: "circle",
  } : {
    ...legendBase,
    type: categorical ? "categoricalChoropleth" : "choropleth",
    orientation: "vertical",
    boxWidth: 35,
    boxHeight: 25,
    boxSpacing: 0,
    boxSpacingNoData: 10,
    boxCornerRadius: 0,
    labels: { ...defaults.labels },
    noDataLabel: "No data",
    noDataBox: true,
    stroke: false,
    tick: false,
  };
  setLayersDescriptionStore(
    produce((s: any) => {
      s.layers.forEach((l: any) => {
        if (l.id === a.layerId || l.statsAnalysisId) l.visible = false;
      });
      s.layers.push(layer);
      s.layoutFeaturesAndLegends.forEach((l: any) => {
        if (s.layers.find((p: any) => p.id === l.layerId && !p.visible)) l.visible = false;
      });
      s.layoutFeaturesAndLegends.push(legend);
    }),
  );
  return id;
}
export function syncClassMaps(a: AnalysisRecord) {
  setLayersDescriptionStore(
    produce((s: any) => {
      const indices = new Map(a.result.indices.map((row: number, i: number) => [a.keys[row], i]));
      const source = s.layers.find((l: any) => l.id === a.layerId);
      if (source) {
        source.data.features.forEach((f: any) => {
          const i = indices.get(f.properties[ID]) as number | undefined;
          a.fields.forEach((field: string) => {
            if (field.endsWith("_class")) f.properties[field] = i === undefined ? null : String(a.result.labels[i]);
            else if (field.endsWith("_silhouette"))
              f.properties[field] = i === undefined ? null : a.result.silhouette[i];
          });
        });
      }
      s.layers
        .filter((l: any) => l.statsAnalysisId === a.id && l.representationType === "categoricalChoropleth")
        .forEach((l: any) => {
          const variable = l.rendererParameters.variable;
          l.data.features.forEach((f: any) => {
            const i = indices.get(f.properties[ID]) as number | undefined;
            f.properties[variable] = i === undefined ? null : String(a.result.labels[i]);
          });
          l.rendererParameters.mapping = Array.from({ length: a.result.k }, (_, i) => ({
            value: String(i + 1),
            categoryName: a.classNames[i],
            color: a.colors[i % a.colors.length],
            count: a.result.groups[i].length,
            show: true,
          })).concat([
            {
              value: null as any,
              categoryName: "No data",
              color: "#ddd",
              count: a.keys.length - a.result.n,
              show: true,
            },
          ]);
        });
    }),
  );
}
