import { createMemo } from "solid-js";
import { layersDescriptionStore } from "../store/LayersDescriptionStore";
import { mapStore } from "../store/MapStore";
import {
  categoricalChoroplethPolygonRenderer,
  categoricalChoroplethPointRenderer,
  categoricalChoroplethLineRenderer,
} from "../components/MapRenderer/CategoricalChoroplethMapRenderer";
import { AnalysisRecord, ID } from "./store";
export default function ComparisonMaps(props: { a: AnalysisRecord; b: AnalysisRecord }) {
  const prepared = (a: AnalysisRecord) => {
    const source = layersDescriptionStore.layers.find((l) => l.id === a.layerId);
    if (!source) return null;
    const lookup = new Map(a.result.indices.map((row: number, i: number) => [a.keys[row], String(a.result.labels[i])]));
    const data = JSON.parse(JSON.stringify(source.data));
    data.features.forEach((f: any) => (f.properties.__comparison = lookup.get(f.properties[ID]) ?? null));
    return {
      ...source,
      id: "compare-" + a.id,
      data,
      visible: true,
      fillOpacity: 1,
      strokeColor: "#555",
      strokeWidth: 0.5,
      rendererParameters: {
        variable: "__comparison",
        mapping: [
          ...a.classNames.map((name, i) => ({
            value: String(i + 1),
            categoryName: name,
            color: a.colors[i % a.colors.length],
            count: a.result.groups[i].length,
            show: true,
          })),
          { value: null, categoryName: "No data", color: "#ddd", count: 0, show: true },
        ],
      },
    } as any;
  };
  const a = createMemo(() => prepared(props.a)),
    b = createMemo(() => prepared(props.b));
  const draw = (l: any) =>
    l?.type === "polygon"
      ? categoricalChoroplethPolygonRenderer(l)
      : l?.type === "point"
        ? categoricalChoroplethPointRenderer(l)
        : l?.type === "linestring"
          ? categoricalChoroplethLineRenderer(l)
          : null;
  return (
    <div class="mv-comparison-maps">
      <section>
        <h4>{props.a.name}</h4>
        <svg width="450" height="430" viewBox={`0 0 ${mapStore.mapDimensions.width} ${mapStore.mapDimensions.height}`}>
          {draw(a())}
        </svg>
      </section>
      <section>
        <h4>{props.b.name}</h4>
        <svg width="450" height="430" viewBox={`0 0 ${mapStore.mapDimensions.width} ${mapStore.mapDimensions.height}`}>
          {draw(b())}
        </svg>
      </section>
    </div>
  );
}
