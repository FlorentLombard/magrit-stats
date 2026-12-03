import { createSignal } from "solid-js";
import { produce } from "solid-js/store";
import { layersDescriptionStore, setLayersDescriptionStore } from "../store/LayersDescriptionStore";
export const ID = "__mgt_stats_id";
export const COLORS = [
  "#4477aa",
  "#ee6677",
  "#228833",
  "#ccbb44",
  "#66ccee",
  "#aa3377",
  "#bbbbbb",
  "#000000",
  "#44aa99",
  "#882255",
  "#999933",
  "#ddcc77",
];
export interface AnalysisRecord {
  id: string;
  name: string;
  created: string;
  kind: "regression" | "pca" | "cluster";
  layerId: string;
  keys: string[];
  labels: string[];
  parameters: Record<string, any>;
  result: any;
  colors: string[];
  classNames: string[];
  fields: string[];
  sourcePca?: string;
}
export type ExplorationMethod = "regression" | "pca" | "cluster";
export const [explorationRequest, openExploration] = createSignal<{ layerId: string; method: ExplorationMethod }>();
export const [panelOpen, setPanelOpen] = createSignal(false);
export const [activeId, setActiveId] = createSignal("");
export const [selection, setSelection] = createSignal<string[]>([]);
export function selectKeys(keys: string[], add = false) {
  setSelection(add ? [...new Set([...selection(), ...keys])] : keys);
}
export function analyses(): AnalysisRecord[] {
  return layersDescriptionStore.layers.flatMap((l) => l.multivariate || []);
}
export function ensureIds(layerId: string) {
  setLayersDescriptionStore(
    produce((s: any) => {
      const l = s.layers.find((v: any) => v.id === layerId);
      const seen = new Set();
      l.data.features.forEach((f: any) => {
        let key = f.properties[ID];
        if (!key || seen.has(key)) {
          key = crypto.randomUUID();
          f.properties[ID] = key;
        }
        seen.add(key);
      });
      if (!l.fields.some((f: any) => f.name === ID))
        l.fields.push({ name: ID, dataType: "string", type: "identifier", hasMissingValues: false });
    }),
  );
}
export function saveAnalysis(a: AnalysisRecord) {
  setLayersDescriptionStore(
    produce((s: any) => {
      const l = s.layers.find((v: any) => v.id === a.layerId);
      l.multivariate ||= [];
      const i = l.multivariate.findIndex((v: any) => v.id === a.id);
      if (i < 0) l.multivariate.push(a);
      else l.multivariate[i] = a;
    }),
  );
  setActiveId(a.id);
}
export function removeAnalysis(a: AnalysisRecord) {
  setLayersDescriptionStore(
    produce((s: any) => {
      const l = s.layers.find((v: any) => v.id === a.layerId);
      l.multivariate = l.multivariate.filter((v: any) => v.id !== a.id);
    }),
  );
  if (activeId() === a.id) setActiveId("");
}
export function selectFromFeature(key: string, event: MouseEvent) {
  if (panelOpen() && key) {
    event.stopPropagation();
    selectKeys([key], event.ctrlKey || event.metaKey || event.shiftKey);
  }
}
