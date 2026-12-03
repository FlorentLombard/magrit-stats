import { For, Show, createMemo, createSignal, createEffect } from "solid-js";
import { Portal } from "solid-js/web";
import { unwrap, produce } from "solid-js/store";
import { useI18nContext } from "../i18n/i18n-solid";
import { layersDescriptionStore, setLayersDescriptionStore } from "../store/LayersDescriptionStore";
import { setTableWindowStore } from "../store/TableWindowStore";
import { globalStore, setGlobalStore } from "../store/GlobalStore";
import { fitExtent, mapStore, setMapStoreBase } from "../store/MapStore";
import { applicationSettingsStore } from "../store/ApplicationSettingsStore";
import { generateIdLayer } from "../helpers/layers";
import { compute } from "./client";
import { cutTree, profiles, adjustedRand } from "./engine";
import {
  AnalysisRecord,
  ID,
  COLORS,
  panelOpen,
  setPanelOpen,
  activeId,
  setActiveId,
  analyses,
  ensureIds,
  saveAnalysis,
  removeAnalysis,
  selection,
  setSelection,
} from "./store";
import { outputColumns, addColumns, makeMap, syncClassMaps } from "./integration";
import { exportData, report, download } from "./exports";
import { RegressionResults, PcaResults, ClusterResults } from "./Results";
import Table, { fmt } from "./Table";
import ComparisonMaps from "./ComparisonMaps";
import "./styles.css";
export function StatsMenu() {
  const { locale } = useI18nContext();
  return (
    <div class="left-menu__section-container mv-menu">
      <p>
        {locale() === "en"
          ? "Multiple regression, PCA and hierarchical clustering."
          : "Régression multiple, ACP et classification hiérarchique."}
      </p>
      <button class="button is-success" onClick={() => setPanelOpen(true)}>
        {locale() === "en" ? "Open statistical analyses" : "Ouvrir les analyses statistiques"}
      </button>
      <p class="mv-muted">
        {locale() === "en"
          ? "Derived version · computations on your device"
          : "Version dérivée · calculs sur votre appareil"}
      </p>
    </div>
  );
}
export default function Panel() {
  const { locale } = useI18nContext();
  const t = (fr: string, en: string) => (locale() === "en" ? en : fr);
  const [layerId, setLayerId] = createSignal(""),
    [method, setMethod] = createSignal("cluster"),
    [variables, setVariables] = createSignal<string[]>([]),
    [dependent, setDependent] = createSignal(""),
    [identifier, setIdentifier] = createSignal(""),
    [missing, setMissing] = createSignal("exclude"),
    [scale, setScale] = createSignal(true),
    [intercept, setIntercept] = createSignal(true),
    [distance, setDistance] = createSignal("euclidean"),
    [linkage, setLinkage] = createSignal("ward"),
    [k, setK] = createSignal(4),
    [name, setName] = createSignal(""),
    [prefix, setPrefix] = createSignal("Analyse1"),
    [sourcePca, setSourcePca] = createSignal(""),
    [components, setComponents] = createSignal<number[]>([0, 1]),
    [threshold, setThreshold] = createSignal(80),
    [busy, setBusy] = createSignal(false),
    [error, setError] = createSignal(""),
    [message, setMessage] = createSignal(""),
    [output, setOutput] = createSignal(""),
    [compareId, setCompareId] = createSignal(""),
    [compact, setCompact] = createSignal(false);
  let root!: HTMLDivElement;
  let controller: AbortController | undefined;
  const layers = () =>
    layersDescriptionStore.layers.filter((l) => l.fields?.length && l.data?.features?.length && l.type !== "raster");
  const layer = () => layersDescriptionStore.layers.find((l) => l.id === layerId());
  const fields = () => layer()?.fields.filter((f) => f.dataType === "number" && f.name !== ID) || [];
  const current = createMemo(() => analyses().find((a) => a.id === activeId()));
  const pcas = () => analyses().filter((a) => a.kind === "pca");
  const pca = () => pcas().find((a) => a.id === sourcePca());
  createEffect(() => {
    if (!layerId() && layers().length) setLayerId(layers()[0].id);
  });
  const changeLayer = (id: string) => {
    setLayerId(id);
    setVariables([]);
    setDependent("");
    setIdentifier("");
  };
  const update = (a: AnalysisRecord, patch: Partial<AnalysisRecord>) =>
    saveAnalysis({ ...JSON.parse(JSON.stringify(unwrap(a))), ...patch });
  const recut = (count: number) => {
    const a = current();
    if (!a) return;
    try {
      const cut = cutTree(a.result.tree, count);
      const next = {
        ...JSON.parse(JSON.stringify(unwrap(a))),
        result: {
          ...JSON.parse(JSON.stringify(unwrap(a.result))),
          ...cut,
          profiles: profiles(a.result.data, cut.labels),
        },
        classNames: Array.from({ length: count }, (_, i) => a.classNames[i] || `${t("Classe", "Cluster")} ${i + 1}`),
      };
      saveAnalysis(next);
      syncClassMaps(next);
      setMessage(
        t(
          "Coupure et cartes associées actualisées. Les anciennes coupes restent disponibles si vous dupliquez l’analyse avant modification.",
          "Cut and associated maps updated. Duplicate the analysis first to retain the previous cut.",
        ),
      );
    } catch (e) {
      setError(String(e));
    }
  };
  const run = async () => {
    setBusy(true);
    setError("");
    setMessage("");
    controller = new AbortController();
    try {
      const source = method() === "cluster-pca" ? pca() : null;
      if (method() === "cluster-pca" && !source) throw Error(t("Sélectionnez une ACP.", "Select a PCA."));
      const lid = source?.layerId || layerId();
      if (!lid) throw Error(t("Importez une couche géographique.", "Import a geographic layer."));
      ensureIds(lid);
      const l = layersDescriptionStore.layers.find((l) => l.id === lid)!;
      const rows = JSON.parse(JSON.stringify(unwrap(l.data.features.map((f) => f.properties))));
      const allKeys = rows.map((r: any) => String(r[ID])),
        labels = rows.map((r: any, i: number) => String(r[identifier()] ?? r.NOM ?? r.NAME_LATN ?? r.DEP ?? i + 1));
      let result: any;
      let args: any[];
      let vars = variables();
      if (method() === "regression") {
        args = [rows, dependent(), vars, intercept(), missing()];
        result = await compute("regression", args, controller.signal);
      } else if (method() === "pca") {
        args = [rows, vars, scale(), missing()];
        result = await compute("pca", args, controller.signal);
      } else if (source) {
        const src = source.result;
        const selected = components().filter((i) => i < src.eigenvalues.length);
        if (!selected.length) throw Error(t("Sélectionnez des composantes.", "Select components."));
        if (selected.some((c) => src.eigenvalues[c] < 1e-12 * src.eigenvalues[0]))
          throw Error(
            t("Une composante sélectionnée a une variance nulle.", "A selected component has zero variance."),
          );
        const scored = src.scores.map((v: number[]) => Object.fromEntries(selected.map((c) => [`CP${c + 1}`, v[c]])));
        result = await compute(
          "cluster",
          [scored, selected.map((c) => `CP${c + 1}`), scale(), "error", distance(), linkage(), k()],
          controller.signal,
        );
        const indexByKey = new Map(allKeys.map((key: string, i: number) => [key, i]));
        const sourceKeys = src.indices.map((row: number) => source.keys[row]);
        if (sourceKeys.some((key: string) => !indexByKey.has(key)))
          throw Error(
            t(
              "La couche a changé : certains individus de l’ACP sont absents.",
              "Layer changed: some PCA observations are absent.",
            ),
          );
        result = {
          ...result,
          variables: src.variables,
          data: src.data,
          indices: sourceKeys.map((key: string) => indexByKey.get(key)),
          excluded: allKeys.map((_: string, i: number) => i).filter((i: number) => !sourceKeys.includes(allKeys[i])),
          imputed: src.imputed,
          profiles: profiles(src.data, result.labels),
          projection: src.scores,
          selectedComponents: selected,
        };
        vars = src.variables;
      } else
        result = await compute(
          "cluster",
          [rows, vars, scale(), missing(), distance(), linkage(), k()],
          controller.signal,
        );
      const id = crypto.randomUUID(),
        kind = result.kind as AnalysisRecord["kind"];
      const usedName = name().trim() || `${method().toUpperCase()} ${analyses().length + 1}`;
      const a: AnalysisRecord = {
        id,
        name: usedName,
        created: new Date().toISOString(),
        kind,
        layerId: lid,
        keys: allKeys,
        labels,
        parameters: {
          method: method(),
          variables: vars,
          y: dependent(),
          scale: scale(),
          intercept: intercept(),
          missing: missing(),
          distance: distance(),
          linkage: linkage(),
          components: components(),
          sourcePca: source?.id,
        },
        result,
        colors: [...COLORS],
        classNames: Array.from({ length: result.k || 0 }, (_, i) => `${t("Classe", "Cluster")} ${i + 1}`),
        fields: [],
        sourcePca: source?.id,
      };
      saveAnalysis(a);
      setPrefix(`${kind === "pca" ? "ACP" : kind === "cluster" ? "CAH" : "REG"}${analyses().length}`);
      setOutput(Object.keys(outputColumns(a))[0]);
      setSelection([]);
      setMessage(t("Analyse conservée dans le projet.", "Analysis retained in the project."));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  const map = () => {
    const a = current();
    if (!a) return;
    try {
      makeMap(
        a,
        output() || Object.keys(outputColumns(a))[0],
        `${a.name} · ${output() || Object.keys(outputColumns(a))[0]}`,
        prefix(),
      );
      setCompact(true);
      setMessage(
        t(
          "Carte créée : ses couleurs, sa légende et sa mise en page sont modifiables dans les outils natifs de Magrit.",
          "Map created: edit colors, legend and layout using Magrit’s native tools.",
        ),
      );
    } catch (e) {
      setError(String(e));
    }
  };
  const add = () => {
    try {
      if (current()) {
        addColumns(current()!, prefix());
        setMessage(t("Colonnes ajoutées à la table attributaire.", "Columns added to the attribute table."));
      }
    } catch (e) {
      setError(String(e));
    }
  };
  const enrichPca = (a: AnalysisRecord) => {
    const l = layersDescriptionStore.layers.find((l) => l.id === a.layerId);
    const colorValues = Object.fromEntries(
      (l?.fields || [])
        .filter((f) => f.name !== ID)
        .map((f) => [f.name, l?.data.features.map((v) => v.properties?.[f.name])]),
    );
    const classifications = analyses()
      .filter((c) => c.kind === "cluster" && c.layerId === a.layerId)
      .map((c) => ({
        id: c.id,
        name: c.name,
        colors: c.colors,
        labels: Object.fromEntries(c.result.indices.map((row: number, i: number) => [c.keys[row], c.result.labels[i]])),
      }));
    return { ...a, parameters: { ...a.parameters, colorValues, classifications } };
  };
  const launchPcaCluster = (a: AnalysisRecord) => {
    setMethod("cluster-pca");
    setSourcePca(a.id);
    setScale(false);
    setComponents(Array.from({ length: Math.min(2, a.result.rank) }, (_, i) => i));
    setName(`${a.name} · CAH`);
    root.querySelector(".mv-form")?.scrollIntoView();
  };
  const comparison = () => {
    const a = current(),
      b = analyses().find((a) => a.id === compareId());
    if (!a || !b || a.kind !== "cluster" || b.kind !== "cluster") return null;
    const bm = new Map(b.result.indices.map((row: number, i: number) => [b.keys[row], b.result.labels[i]]));
    const common = a.result.indices
      .map((row: number, i: number) => ({ key: a.keys[row], label: a.result.labels[i] }))
      .filter((v: any) => bm.has(v.key));
    if (common.length < 2) return null;
    return adjustedRand(
      common.map((v: any) => v.label),
      common.map((v: any) => bm.get(v.key)) as number[],
    );
  };
  const alignColors = () => {
    const a = current(),
      b = analyses().find((v) => v.id === compareId()),
      c = comparison();
    if (!a || !b || !c) return;
    const used = new Set<number>(),
      colors = [...b.colors];
    c.columns.forEach((value, j) => {
      const ordered = c.rows
        .map((v, i) => ({ i, count: c.counts[i][j], value: Number(v) }))
        .sort((x, y) => y.count - x.count);
      const best = ordered.find((v) => !used.has(v.i));
      if (best) {
        used.add(best.i);
        colors[Number(value) - 1] = a.colors[best.value - 1];
      }
    });
    const next = { ...JSON.parse(JSON.stringify(unwrap(b))), colors };
    saveAnalysis(next);
    syncClassMaps(next);
    setActiveId(a.id);
    setMessage(
      t(
        "Couleurs rapprochées par correspondance gloutonne des effectifs communs.",
        "Colors matched greedily using common membership counts.",
      ),
    );
  };
  const exportProject = () => {
    const project = {
      version: globalStore.version,
      applicationSettings: unwrap(applicationSettingsStore),
      layers: unwrap(layersDescriptionStore.layers),
      layoutFeaturesAndLegends: unwrap(layersDescriptionStore.layoutFeaturesAndLegends),
      tables: unwrap(layersDescriptionStore.tables),
      map: unwrap(mapStore),
    };
    download("magrit-analyse-multivariee.mjson", JSON.stringify(project), "application/json");
  };
  const loadDemo = async () => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("./dataset/stats_demo.geojson");
      if (!response.ok) throw Error("Demo unavailable");
      const data = await response.json();
      const id = generateIdLayer();
      setLayersDescriptionStore(
        produce((s: any) => {
          s.layers.forEach((l: any) => (l.visible = false));
          s.layoutFeaturesAndLegends.forEach((l: any) => (l.visible = false));
          s.layers.push({
            id,
            name: "France métropolitaine · régions NUTS 2",
            data,
            type: "polygon",
            representationType: "default",
            fields: Object.keys(data.features[0].properties).map((name) => ({
              name,
              dataType: typeof data.features[0].properties[name] === "number" ? "number" : "string",
              type: typeof data.features[0].properties[name] === "number" ? "ratio" : "identifier",
              hasMissingValues: data.features.some((f: any) => f.properties[name] === null),
            })),
            visible: true,
            fillColor: "#d8e8e1",
            fillOpacity: 1,
            strokeColor: "#444",
            strokeWidth: 0.5,
            strokeOpacity: 1,
            dropShadow: null,
            shapeRendering: "auto",
          });
        }),
      );
      setMapStoreBase("projection", { type: "d3", value: "geoMercator", name: "Mercator" });
      setGlobalStore("userHasAddedLayer", true);
      setTimeout(() => fitExtent(id), 100);
      changeLayer(id);
      setIdentifier("NAME_LATN");
      setVariables(["POP_65P_RT_2023", "HIGH_EDU_2023", "UNEMP_25P_2023", "INC_PPS_2021"]);
      setDependent("LIFE_EXP_2022");
      setName("France · CAH directe");
      setMessage(
        t(
          "Données réelles Eurostat / GISCO reprises du jeu fourni par Magrit. Consulter SOURCES_DEMO.md.",
          "Real Eurostat / GISCO data from Magrit’s bundled dataset. See SOURCES_DEMO.md.",
        ),
      );
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Show when={panelOpen()}>
      <Portal>
        <div
          classList={{ "mv-panel": true, "mv-compact": compact() }}
          ref={root}
          role="region"
          aria-label="Analyse statistique multivariée"
        >
          <header class="mv-header">
            <div>
              <strong>Magrit · {t("Analyse multivariée", "Multivariate analysis")}</strong>
              <small>{t("Version dérivée de Magrit / RIATE · GPL v3+", "Derived from Magrit / RIATE · GPL v3+")}</small>
            </div>
            <div>
              <button onClick={() => setCompact(!compact())}>
                {compact() ? t("Agrandir", "Expand") : t("Voir la carte", "View map")}
              </button>
              <button onClick={() => setPanelOpen(false)}>{t("Fermer", "Close")}</button>
            </div>
          </header>
          <div class="mv-body">
            <div class="mv-toolbar">
              <button onClick={loadDemo} disabled={busy()}>
                {t("Charger les données pédagogiques", "Load teaching data")}
              </button>
              <a href="./stats-demo.mjson" download="stats-demo.mjson">
                {t("Projet complet de démonstration", "Complete demonstration project")}
              </a>
              <button onClick={exportProject}>{t("Enregistrer le projet complet", "Save complete project")}</button>
            </div>
            <details class="mv-help">
              <summary>
                {t(
                  "Aide : parcours pédagogique, conventions et limites",
                  "Help: learning path, conventions and limits",
                )}
              </summary>
              <p>
                {t(
                  "Commencez par une CAH directe, interprétez les profils puis les cartes. Étudiez ensuite l’ACP, cartographiez les scores et comparez la CAH directe à une CAH sur les composantes. Terminez par une régression et la carte des résidus.",
                  "Start with direct HAC, interpret profiles and maps. Then study PCA, map scores, and compare direct HAC with clustering on components. Finish with regression and a residual map.",
                )}
              </p>
              <p>
                {t(
                  "Centrer-réduire donne la même importance aux variables, quels que soient leurs unités. Une ACP seulement centrée privilégie les fortes variances. Ne pas réduire à nouveau les scores conserve la pondération de l’ACP. Toutes les composantes conservent les distances euclidiennes du jeu prétraité.",
                  "Scaling gives variables equal weight regardless of units. Centered-only PCA emphasizes high variances. Do not rescale scores to preserve PCA weighting. Retaining all components preserves Euclidean distances of the preprocessed data.",
                )}
              </p>
              <p>
                {t(
                  "Valeurs manquantes : exclusion complète, refus, ou médiane par variable (calculée uniquement sur les individus à Y observé pour la régression). Les Y manquants sont toujours exclus. L’imputation sous-estime l’incertitude et modifie distances et corrélations.",
                  "Missing data: complete-case exclusion, reject, or variable median (computed among observed-response rows for regression). Missing responses are always excluded. Imputation understates uncertainty and alters distances and correlations.",
                )}
              </p>
              <p>
                {t(
                  "CAH exacte : distance euclidienne ou Manhattan ; Ward.D2 uniquement euclidien. Calcul dans un Web Worker annulable. Maximum 1 500 individus ; complexité temporelle O(n³), mémoire O(n²). Les performances réellement mesurées figurent dans la documentation.",
                  "Exact HAC: Euclidean or Manhattan; Ward.D2 requires Euclidean. Runs in a cancellable Web Worker. Maximum 1,500 observations; O(n³) time, O(n²) memory. See documentation for measured performance.",
                )}
              </p>
              <p>
                {t(
                  "Sélection : cliquez sur un point, une ligne de tableau ou une branche. Ctrl / Maj ajoute des individus. Sur la carte, ouvrez ce panneau pour activer la sélection liée. Les identifiants internes sont persistants.",
                  "Selection: click a point, table row, or dendrogram branch. Ctrl / Shift adds observations. Keep this panel open to activate linked map selection. Internal identifiers persist.",
                )}
              </p>
              <p>
                Références : R stats::lm, prcomp, hclust ; cluster::silhouette ; Jolliffe & Cadima (2016), Ward (1963).{" "}
                <a
                  href="https://stat.ethz.ch/R-manual/R-devel/library/stats/html/prcomp.html"
                  target="_blank"
                  rel="noreferrer"
                >
                  R documentation
                </a>
              </p>
            </details>
            <section class="mv-form">
              <h3>{t("Nouvelle analyse", "New analysis")}</h3>
              <div class="mv-form-grid">
                <label>
                  {t("Méthode", "Method")}
                  <select
                    value={method()}
                    onChange={(e) => {
                      setMethod(e.currentTarget.value);
                      setScale(e.currentTarget.value !== "cluster-pca");
                    }}
                  >
                    <option value="cluster">{t("CAH directe — sans ACP", "Direct HAC — no PCA")}</option>
                    <option value="pca">
                      {t("Analyse en composantes principales", "Principal component analysis")}
                    </option>
                    <option value="cluster-pca">{t("CAH sur une ACP conservée", "HAC on a saved PCA")}</option>
                    <option value="regression">
                      {t("Régression linéaire multiple", "Multiple linear regression")}
                    </option>
                  </select>
                </label>
                <label>
                  {t("Couche géographique", "Geographic layer")}
                  <select value={layerId()} onChange={(e) => changeLayer(e.currentTarget.value)}>
                    <option value="">—</option>
                    <For each={layers()}>{(l) => <option value={l.id}>{l.name}</option>}</For>
                  </select>
                </label>
                <label>
                  {t("Nom de l’analyse", "Analysis name")}
                  <input
                    value={name()}
                    onInput={(e) => setName(e.currentTarget.value)}
                    placeholder={t("Nom facultatif", "Optional name")}
                  />
                </label>
                <label>
                  {t("Identifiant affiché", "Display identifier")}
                  <select value={identifier()} onChange={(e) => setIdentifier(e.currentTarget.value)}>
                    <option value="">{t("Numéro de ligne", "Row number")}</option>
                    <For each={layer()?.fields.filter((f) => f.name !== ID) || []}>
                      {(f) => <option>{f.name}</option>}
                    </For>
                  </select>
                </label>
                <Show when={method() === "regression"}>
                  <label>
                    Y{" "}
                    <select
                      value={dependent()}
                      onChange={(e) => {
                        setDependent(e.currentTarget.value);
                        setVariables(variables().filter((v) => v !== e.currentTarget.value));
                      }}
                    >
                      <option value="">—</option>
                      <For each={fields()}>{(f) => <option>{f.name}</option>}</For>
                    </select>
                  </label>
                  <label class="mv-checkbox">
                    <input
                      type="checkbox"
                      checked={intercept()}
                      onChange={(e) => setIntercept(e.currentTarget.checked)}
                    />
                    {t("Avec constante", "With intercept")}
                  </label>
                </Show>
                <Show when={method() !== "cluster-pca"}>
                  <label>
                    {t("Valeurs manquantes", "Missing values")}
                    <select value={missing()} onChange={(e) => setMissing(e.currentTarget.value)}>
                      <option value="exclude">{t("Exclure les lignes incomplètes", "Exclude incomplete rows")}</option>
                      <option value="error">{t("Refuser si valeur manquante", "Reject missing values")}</option>
                      <option value="median">
                        {t("Imputation par médiane (exploratoire)", "Median imputation (exploratory)")}
                      </option>
                    </select>
                  </label>
                </Show>
                <Show when={method() !== "regression"}>
                  <label class="mv-checkbox">
                    <input type="checkbox" checked={scale()} onChange={(e) => setScale(e.currentTarget.checked)} />
                    {method() === "cluster-pca"
                      ? t("Option avancée : réduire à nouveau les scores", "Advanced: rescale scores")
                      : t("Centrer et réduire les variables", "Center and scale variables")}
                  </label>
                </Show>
                <Show when={method().startsWith("cluster")}>
                  <label>
                    {t("Distance", "Distance")}
                    <select
                      value={distance()}
                      onChange={(e) => {
                        setDistance(e.currentTarget.value);
                        if (e.currentTarget.value === "manhattan" && linkage() === "ward") setLinkage("average");
                      }}
                    >
                      <option value="euclidean">Euclidean</option>
                      <option value="manhattan">Manhattan</option>
                    </select>
                  </label>
                  <label>
                    {t("Agrégation", "Linkage")}
                    <select value={linkage()} onChange={(e) => setLinkage(e.currentTarget.value)}>
                      <option value="ward" disabled={distance() !== "euclidean"}>
                        Ward.D2
                      </option>
                      <option value="single">{t("Simple", "Single")}</option>
                      <option value="complete">{t("Complète", "Complete")}</option>
                      <option value="average">{t("Moyenne", "Average")}</option>
                    </select>
                  </label>
                  <label>
                    {t("Nombre de classes", "Cluster count")}
                    <input type="number" min="1" max="1500" value={k()} onInput={(e) => setK(+e.currentTarget.value)} />
                  </label>
                </Show>
              </div>
              <Show when={method() !== "cluster-pca"}>
                <fieldset>
                  <legend>
                    {method() === "regression"
                      ? t("Variables explicatives X", "Explanatory variables X")
                      : t("Variables quantitatives", "Quantitative variables")}
                  </legend>
                  <div class="mv-variables">
                    <For each={fields().filter((f) => method() !== "regression" || f.name !== dependent())}>
                      {(f) => (
                        <label class="mv-checkbox">
                          <input
                            type="checkbox"
                            checked={variables().includes(f.name)}
                            onChange={(e) =>
                              setVariables(
                                e.currentTarget.checked
                                  ? [...variables(), f.name]
                                  : variables().filter((v) => v !== f.name),
                              )
                            }
                          />
                          {f.name}
                        </label>
                      )}
                    </For>
                  </div>
                </fieldset>
              </Show>
              <Show when={method() === "cluster-pca"}>
                <label>
                  ACP / PCA{" "}
                  <select
                    value={sourcePca()}
                    onChange={(e) => {
                      setSourcePca(e.currentTarget.value);
                      setComponents([0, 1]);
                      setScale(false);
                    }}
                  >
                    <option value="">—</option>
                    <For each={pcas()}>{(a) => <option value={a.id}>{a.name}</option>}</For>
                  </select>
                </label>
                <div class="mv-inline">
                  <label>
                    {t("Seuil d’inertie cumulée (%)", "Cumulative variance threshold (%)")}
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={threshold()}
                      onInput={(e) => setThreshold(+e.currentTarget.value)}
                    />
                  </label>
                  <button
                    onClick={() => {
                      const r = pca()?.result;
                      if (r) {
                        const j = r.cumulative.findIndex((v: number) => v >= threshold() - 1e-10);
                        setComponents(Array.from({ length: j < 0 ? r.rank : j + 1 }, (_, i) => i));
                      }
                    }}
                  >
                    {t("Sélectionner selon le seuil", "Select by threshold")}
                  </button>
                  <button onClick={() => setComponents(Array.from({ length: pca()?.result.rank || 0 }, (_, i) => i))}>
                    {t("Toutes les composantes non nulles", "All nonzero components")}
                  </button>
                </div>
                <div class="mv-variables">
                  <For each={pca()?.result.eigenvalues || []}>
                    {(_: number, i) => (
                      <label class="mv-checkbox">
                        <input
                          type="checkbox"
                          checked={components().includes(i())}
                          onChange={(e) =>
                            setComponents(
                              e.currentTarget.checked
                                ? [...components(), i()].sort((a, b) => a - b)
                                : components().filter((v) => v !== i()),
                            )
                          }
                        />
                        CP{i() + 1} ({fmt(pca()?.result.explained[i()])} %)
                      </label>
                    )}
                  </For>
                </div>
                <Show when={scale()}>
                  <p class="mv-warning">
                    {t(
                      "Réduire les scores donne le même poids aux composantes et change les distances. L’équivalence avec la CAH directe est perdue.",
                      "Rescaling scores gives all components equal weight and changes distances. Equivalence with direct HAC is lost.",
                    )}
                  </p>
                </Show>
              </Show>
              <Show when={method() === "regression"}>
                <p class="mv-muted">
                  {t(
                    "Les X sont normalisés en interne pour la stabilité de la SVD. Les coefficients sont restitués dans les unités brutes et standardisées ; cela ne change pas les prédictions.",
                    "X columns are internally normalized for SVD stability. Coefficients are returned in raw and standardized units; predictions are unchanged.",
                  )}
                </p>
              </Show>
              <Show when={(layer()?.data.features.length || 0) > 500 && method().startsWith("cluster")}>
                <p class="mv-warning">
                  {t(
                    "CAH : ce volume peut nécessiter un temps de calcul élevé. Le calcul exact reste annulable.",
                    "HAC: this volume may require substantial computation. The exact calculation can be cancelled.",
                  )}
                </p>
              </Show>
              <button class="button is-success" disabled={busy()} onClick={run}>
                {busy()
                  ? t("Calcul en cours…", "Computing…")
                  : t("Calculer et conserver l’analyse", "Compute and retain analysis")}
              </button>
              <Show when={busy()}>
                <button onClick={() => controller?.abort()}>{t("Annuler le calcul", "Cancel computation")}</button>
              </Show>
            </section>
            <Show when={error()}>
              <p role="alert" class="mv-error">
                {error()}
              </p>
            </Show>
            <Show when={message()}>
              <p role="status" class="mv-notice">
                {message()}
              </p>
            </Show>
            <section class="mv-history">
              <h3>
                {t("Analyses conservées", "Saved analyses")} ({analyses().length})
              </h3>
              <div class="mv-history-list">
                <For each={analyses()}>
                  {(a) => (
                    <button
                      classList={{ active: activeId() === a.id }}
                      onClick={() => {
                        setActiveId(a.id);
                        setOutput(Object.keys(outputColumns(a))[0]);
                        setCompact(false);
                      }}
                    >
                      {a.name} · {a.result.n}
                    </button>
                  )}
                </For>
              </div>
            </section>
            <Show when={current()} keyed>
              {(a) => (
                <section class="mv-results">
                  <div class="mv-result-title">
                    <h3>{a.name}</h3>
                    <button
                      onClick={() => {
                        const copy = JSON.parse(JSON.stringify(unwrap(a)));
                        copy.id = crypto.randomUUID();
                        copy.name += " · copie";
                        copy.fields = [];
                        saveAnalysis(copy);
                      }}
                    >
                      {t("Dupliquer", "Duplicate")}
                    </button>
                    <button onClick={() => removeAnalysis(a)}>{t("Retirer l’analyse", "Remove analysis")}</button>
                  </div>
                  <label>
                    {t("Renommer", "Rename")}
                    <input value={a.name} onChange={(e) => update(a, { name: e.currentTarget.value })} />
                  </label>
                  <p>
                    <strong>n = {a.result.n}</strong> · {t("exclus", "excluded")} : {a.result.excluded.length} ·{" "}
                    {t("cellules imputées", "imputed cells")} : {a.result.imputed.length} ·{" "}
                    {t("sélection", "selection")} : {selection().length}{" "}
                    <button onClick={() => setSelection([])}>{t("Effacer la sélection", "Clear selection")}</button>
                  </p>
                  <div class="mv-actions">
                    <label>
                      {t("Préfixe des nouvelles colonnes", "New column prefix")}
                      <input value={prefix()} onInput={(e) => setPrefix(e.currentTarget.value)} />
                    </label>
                    <button onClick={add}>{t("Ajouter les résultats à la table", "Add results to table")}</button>
                    <button
                      onClick={() => {
                        setTableWindowStore({
                          show: true,
                          editable: true,
                          identifier: { type: "layer", id: a.layerId },
                        });
                      }}
                    >
                      {t("Table attributaire", "Attribute table")}
                    </button>
                    <button onClick={() => exportData(a)}>CSV ({t("individus", "observations")})</button>
                    <button onClick={() => report(a, root)}>HTML ({t("rapport", "report")})</button>
                    <label>
                      {t("Résultat à cartographier", "Result to map")}
                      <select
                        value={output() || Object.keys(outputColumns(a))[0]}
                        onChange={(e) => setOutput(e.currentTarget.value)}
                      >
                        <For each={Object.keys(outputColumns(a))}>{(key) => <option>{key}</option>}</For>
                      </select>
                    </label>
                    <button class="button is-success" onClick={map}>
                      {t("Créer la carte native", "Create native map")}
                    </button>
                  </div>
                  <Show when={a.result.excluded.length}>
                    <details>
                      <summary>{t("Individus exclus", "Excluded observations")}</summary>
                      <p>{a.result.excluded.map((row: number) => a.labels[row]).join(", ")}</p>
                    </details>
                  </Show>
                  <Show when={a.kind === "regression"}>
                    <RegressionResults a={a} t={t} />
                    <Table
                      title={t("Comparer les modèles conservés", "Compare saved models")}
                      headers={["Modèle", "Y", "X", "n", "R²", "R² ajusté", "RMSE", "MAE"]}
                      rows={() =>
                        analyses()
                          .filter((b) => b.kind === "regression")
                          .map((b) => [
                            b.name,
                            b.result.y,
                            b.result.x.join(" + "),
                            b.result.n,
                            b.result.r2,
                            b.result.adjustedR2,
                            b.result.rmse,
                            b.result.mae,
                          ])
                      }
                    />
                  </Show>
                  <Show when={a.kind === "pca"}>
                    <PcaResults a={enrichPca(a)} t={t} onCluster={() => launchPcaCluster(a)} />
                  </Show>
                  <Show when={a.kind === "cluster"}>
                    <div class="mv-class-edit">
                      <For each={a.classNames}>
                        {(label, i) => (
                          <label>
                            <input
                              type="color"
                              value={a.colors[i() % a.colors.length]}
                              onChange={(e) => {
                                const colors = [...a.colors];
                                colors[i()] = e.currentTarget.value;
                                const next = { ...JSON.parse(JSON.stringify(unwrap(a))), colors };
                                saveAnalysis(next);
                                syncClassMaps(next);
                              }}
                            />
                            <input
                              aria-label={`Classe ${i() + 1}`}
                              value={label}
                              onChange={(e) => {
                                const names = [...a.classNames];
                                names[i()] = e.currentTarget.value;
                                const next = { ...JSON.parse(JSON.stringify(unwrap(a))), classNames: names };
                                saveAnalysis(next);
                                syncClassMaps(next);
                              }}
                            />
                            <button
                              onClick={() =>
                                setSelection(a.result.groups[i()].map((ix: number) => a.keys[a.result.indices[ix]]))
                              }
                            >
                              {t("Sélectionner", "Select")}
                            </button>
                          </label>
                        )}
                      </For>
                    </div>
                    <ClusterResults a={a} t={t} onCut={recut} />
                    <section>
                      <h3>{t("Comparer deux classifications", "Compare two classifications")}</h3>
                      <select value={compareId()} onChange={(e) => setCompareId(e.currentTarget.value)}>
                        <option value="">—</option>
                        <For each={analyses().filter((b) => b.kind === "cluster" && b.id !== a.id)}>
                          {(b) => <option value={b.id}>{b.name}</option>}
                        </For>
                      </select>
                      <Show when={comparison()} keyed>
                        {(c) => (
                          <>
                            <ComparisonMaps a={a} b={analyses().find((b) => b.id === compareId())!} />
                            <p>
                              ARI = <strong>{fmt(c.ari)}</strong> · n {t("commun", "common")} = {c.n}
                            </p>
                            <Table
                              title={t("Table de contingence", "Contingency table")}
                              headers={["A / B", ...c.columns.map(String)]}
                              rows={() => c.counts.map((row: number[], i: number) => [c.rows[i], ...row])}
                            />
                            <button onClick={alignColors}>
                              {t("Rapprocher les couleurs de B avec A", "Match B colors to A")}
                            </button>
                            <Table
                              title={t("Comparaison des effectifs et profils", "Count and profile comparison")}
                              headers={["Analyse", "Classe", "n", ...a.result.variables]}
                              rows={() =>
                                [a, analyses().find((b) => b.id === compareId())!].flatMap((b) =>
                                  b.result.profiles.classes.map((c: any) => [
                                    b.name,
                                    c.class,
                                    c.n,
                                    ...a.result.variables.map(
                                      (v: string) => c.standardized[b.result.variables.indexOf(v)] ?? null,
                                    ),
                                  ]),
                                )
                              }
                            />
                          </>
                        )}
                      </Show>
                    </section>
                  </Show>
                </section>
              )}
            </Show>
          </div>
        </div>
      </Portal>
    </Show>
  );
}
