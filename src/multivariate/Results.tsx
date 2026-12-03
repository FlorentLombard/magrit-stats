import { For, Show, createSignal, createMemo } from "solid-js";
import * as Plot from "@observablehq/plot";
import jStat from "jstat";
import Chart from "./Chart";
import Table, { fmt } from "./Table";
import { AnalysisRecord, selectKeys, COLORS } from "./store";
import { mean, cutTree, profiles } from "./engine";
import { exportSvg } from "./exports";
import { correlationCircleDimensions } from "./svg-export";
export const pointKeys = (a: AnalysisRecord) => a.result.indices.map((row: number) => a.keys[row]);
export function RegressionResults(props: { a: AnalysisRecord; t: (fr: string, en: string) => string }) {
  const r = () => props.a.result,
    t = props.t,
    keys = () => pointKeys(props.a),
    labels = () => r().indices.map((i: number) => props.a.labels[i]);
  const points = (x: number[], y: number[]) =>
    x
      .map((v, i) => ({ x: v, y: y[i], key: keys()[i], label: labels()[i] }))
      .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  const scatter = (title: string, x: () => number[], y: () => number[], extra: () => any[] = () => []) => (
    <Chart
      title={title}
      points={() => points(x(), y())}
      options={() => ({
        x: { label: title.split(" / ")[0] },
        y: { grid: true },
        marks: [
          ...extra(),
          Plot.dot(points(x(), y()), {
            x: "x",
            y: "y",
            fill: "#287c66",
            r: 4,
            title: (d: any) => `${d.label}\nx=${fmt(d.x)}; y=${fmt(d.y)}`,
            tip: true,
          }),
        ],
      })}
    />
  );
  return (
    <>
      <p class="mv-notice">
        {t(
          "Performances sur l’échantillon d’ajustement ; aucune validation externe. Résidu = observé − prédit. Les tests supposent des erreurs indépendantes, homoscédastiques et normalement distribuées pour les petits échantillons. L’autocorrélation spatiale peut invalider les p-values. Une association ne démontre pas une causalité.",
          "Training performance only; no external validation. Residual = observed − predicted. Tests assume independent, homoscedastic errors and normality in small samples. Spatial autocorrelation can invalidate p-values. Association does not establish causality.",
        )}
      </p>
      <p>
        <strong>{r().y}</strong> ={" "}
        {r()
          .coefficients.map(
            (c: any, i: number) =>
              `${i ? " + " : ""}${fmt(c.estimate)}${c.term === "(Intercept)" ? "" : ` × ${c.term}`}`,
          )
          .join("")}
      </p>
      <Table
        title={t("Indicateurs du modèle", "Model metrics")}
        headers={["n", "df", "R²", "R² ajusté / adjusted", "RMSE", "MAE", "σ", "F", "p(F)", "Condition"]}
        rows={() => [
          [r().n, r().df, r().r2, r().adjustedR2, r().rmse, r().mae, r().sigma, r().f, r().fP, r().condition],
        ]}
      />
      <p>
        {t(
          "R² : fraction de variation expliquée (non centrée sans constante). R² ajusté : correction pour le nombre de paramètres. RMSE = √moyenne(résidu²) ; MAE = moyenne(|résidu|). IC à 95 % fondés sur Student. Les coefficients standardisés sont b × écart-type(X) / écart-type(Y).",
          "R²: explained variation (uncentered without intercept). Adjusted R² penalizes parameter count. RMSE = √mean(residual²); MAE = mean(|residual|). Student 95% confidence intervals. Standardized coefficients = b × SD(X) / SD(Y).",
        )}
      </p>
      <Table
        title={t("Coefficients et IC à 95 %", "Coefficients and 95% CI")}
        headers={["Terme / Term", "b brut / raw", "β standardisé", "SE", "t", "p", "IC inf.", "IC sup."]}
        rows={() =>
          r().coefficients.map((c: any) => [c.term, c.estimate, c.standardized, c.se, c.t, c.p, c.lower, c.upper])
        }
      />
      <Table title={"VIF"} headers={["X", "VIF"]} rows={() => r().x.map((v: string, i: number) => [v, r().vif[i]])} />
      <Show when={r().vif.some((v: number) => v > 5)}>
        <p class="mv-warning">
          {t(
            "VIF > 5 : multicolinéarité importante. Les coefficients peuvent être instables.",
            "VIF > 5: substantial multicollinearity. Coefficients may be unstable.",
          )}
        </p>
      </Show>
      <div class="mv-plots">
        {scatter(
          t("Observé / prédit", "Observed / predicted"),
          () => r().observed,
          () => r().predicted,
          () => [
            Plot.line(
              [
                [Math.min(...r().observed, ...r().predicted), Math.min(...r().observed, ...r().predicted)],
                [Math.max(...r().observed, ...r().predicted), Math.max(...r().observed, ...r().predicted)],
              ],
              { stroke: "#777", strokeDasharray: "4,4" },
            ),
          ],
        )}
        {scatter(
          t("Résidus / valeurs prédites", "Residuals / fitted values"),
          () => r().predicted,
          () => r().residuals,
          () => [Plot.ruleY([0])],
        )}
        <Chart
          title={t("Histogramme des résidus", "Residual histogram")}
          options={() => ({
            marks: [
              Plot.rectY(r().residuals, Plot.binX({ y: "count" }, { x: (d: number) => d, thresholds: 15 })),
              Plot.ruleY([0]),
            ],
          })}
        />
        <Chart
          title={"QQ-plot"}
          points={() => {
            const s = r()
              .residuals.map((v: number, i: number) => ({ v, i }))
              .sort((a: any, b: any) => a.v - b.v);
            return s.map((o: any, i: number) => ({
              x: jStat.normal.inv((i + 0.5) / s.length, 0, 1),
              y: o.v,
              key: keys()[o.i],
              label: labels()[o.i],
            }));
          }}
          options={() => {
            const a = r()
              .residuals.map((v: number, i: number) => ({ v, i }))
              .sort((a: any, b: any) => a.v - b.v);
            const pts = a.map((o: any, i: number) => ({
              x: jStat.normal.inv((i + 0.5) / a.length, 0, 1),
              y: o.v,
              label: labels()[o.i],
            }));
            return {
              x: { label: "Quantiles N(0,1)" },
              y: { label: "Résidus / Residuals" },
              marks: [Plot.dot(pts, { x: "x", y: "y", fill: "#287c66", title: "label", tip: true })],
            };
          }}
        />
        <Chart
          title={t("Coefficients et intervalles de confiance", "Coefficients and confidence intervals")}
          options={() => ({
            x: { grid: true },
            marks: [
              Plot.ruleX([0]),
              Plot.ruleY(r().coefficients, { y: "term", x1: "lower", x2: "upper", stroke: "#287c66" }),
              Plot.dot(r().coefficients, { x: "estimate", y: "term", fill: "#287c66", tip: true }),
            ],
          })}
        />
        <Chart
          title={t("Coefficients standardisés", "Standardized coefficients")}
          options={() => ({
            marks: [
              Plot.ruleX([0]),
              Plot.barX(
                r().coefficients.filter((c: any) => c.standardized !== null),
                { x: "standardized", y: "term", fill: "#287c66", tip: true },
              ),
            ],
          })}
        />
        {scatter(
          t("Distances de Cook", "Cook distances"),
          () => r().cook.map((_: number, i: number) => i + 1),
          () => r().cook,
          () => [Plot.ruleY([4 / r().n], { stroke: "red", strokeDasharray: "4,4" })],
        )}
        {scatter(
          t("Leviers et résidus standardisés", "Leverage and standardized residuals"),
          () => r().leverage,
          () => r().standardizedResiduals,
          () => [
            Plot.ruleY([0]),
            Plot.ruleX([(2 * r().coefficients.length) / r().n], { stroke: "red", strokeDasharray: "4,4" }),
          ],
        )}
      </div>
      <Table
        title={t("Diagnostics individuels", "Individual diagnostics")}
        headers={["ID", "Observé", "Prédit", "Résidu", "Résidu std", "Levier", "Cook"]}
        keys={keys}
        rows={() =>
          r().indices.map((row: number, i: number) => [
            props.a.labels[row],
            r().observed[i],
            r().predicted[i],
            r().residuals[i],
            r().standardizedResiduals[i],
            r().leverage[i],
            r().cook[i],
          ])
        }
      />
    </>
  );
}
export function PcaResults(props: { a: AnalysisRecord; t: (fr: string, en: string) => string; onCluster: () => void }) {
  const [ax, setAx] = createSignal(0),
    [ay, setAy] = createSignal(1),
    [colorMode, setColorMode] = createSignal("contribution"),
    [colorField, setColorField] = createSignal(""),
    [classId, setClassId] = createSignal("");
  const r = () => props.a.result,
    t = props.t,
    keys = () => pointKeys(props.a);
  const scores = () =>
    r().scores.map((v: number[], i: number) => ({
      x: v[ax()],
      y: v[ay()],
      key: keys()[i],
      label: props.a.labels[r().indices[i]],
      index: i,
      color: scoreColor(i),
    }));
  const scoreColor = (i: number) => {
    const a = props.a.parameters.classifications?.find((a: any) => a.id === classId());
    if (a) return a.colors[(a.labels[keys()[i]] || 1) - 1];
    const vals = props.a.parameters.colorValues?.[colorField()];
    return vals?.[r().indices[i]] ?? "#287c66";
  };
  const variables = () =>
    r().variables.map((v: string, j: number) => ({
      name: v,
      x: r().correlations[j][ax()],
      y: r().correlations[j][ay()],
      quality:
        colorMode() === "contribution"
          ? r().variableContributions[j][ax()] + r().variableContributions[j][ay()]
          : r().variableCos2[j][ax()] + r().variableCos2[j][ay()],
    }));
  const axis = (j: number) => `CP${j + 1} (${fmt(r().explained[j])} %)`;
  const circle = Array.from({ length: 101 }, (_, i) => ({
    x: Math.cos((i * 2 * Math.PI) / 100),
    y: Math.sin((i * 2 * Math.PI) / 100),
  }));
  const bar = (title: string, values: () => number[], names: () => string[]) => (
    <Chart
      title={title}
      options={() => ({
        marginBottom: 85,
        x: { tickRotate: -40 },
        marks: [
          Plot.barY(
            values().map((v, i) => ({ name: names()[i], value: v })),
            { x: "name", y: "value", fill: "#287c66", tip: true },
          ),
        ],
      })}
    />
  );
  return (
    <>
      <p>
        {t(
          "L’ACP résume les variables par des axes orthogonaux. La contribution mesure le rôle dans la construction d’un axe ; le cos² mesure la qualité de représentation. Le signe des axes est arbitraire. Variance et standardisation calculées avec le diviseur n − 1 (convention prcomp).",
          "PCA summarizes variables along orthogonal axes. Contribution measures influence on an axis; squared cosine measures representation quality. Axis signs are arbitrary. Variance and scaling use n − 1 (prcomp convention).",
        )}
      </p>
      <div class="mv-inline">
        <label>
          Axe X{" "}
          <select value={ax()} onChange={(e) => setAx(+e.currentTarget.value)}>
            <For each={r().eigenvalues}>{(_: number, i) => <option value={i()}>{axis(i())}</option>}</For>
          </select>
        </label>
        <label>
          Axe Y{" "}
          <select value={ay()} onChange={(e) => setAy(+e.currentTarget.value)}>
            <For each={r().eigenvalues}>{(_: number, i) => <option value={i()}>{axis(i())}</option>}</For>
          </select>
        </label>
        <label>
          {t("Couleur des variables", "Variable color")}
          <select value={colorMode()} onChange={(e) => setColorMode(e.currentTarget.value)}>
            <option value="contribution">Contribution</option>
            <option value="quality">Cos²</option>
          </select>
        </label>
        <button class="button is-success" onClick={props.onCluster}>
          {t("Lancer une CAH sur cette ACP", "Cluster this PCA")}
        </button>
      </div>
      <Show when={ax() === ay()}>
        <p class="mv-warning">{t("Choisissez deux axes différents.", "Choose two distinct axes.")}</p>
      </Show>
      <div class="mv-inline">
        <label>
          {t("Colorer les individus par variable", "Color individuals by variable")}
          <select
            value={colorField()}
            onChange={(e) => {
              setColorField(e.currentTarget.value);
              setClassId("");
            }}
          >
            <option value="">—</option>
            <For each={Object.keys(props.a.parameters.colorValues || {})}>{(v) => <option>{v}</option>}</For>
          </select>
        </label>
        <label>
          {t("Colorer par classification", "Color by classification")}
          <select value={classId()} onChange={(e) => setClassId(e.currentTarget.value)}>
            <option value="">—</option>
            <For each={props.a.parameters.classifications || []}>
              {(a: any) => <option value={a.id}>{a.name}</option>}
            </For>
          </select>
        </label>
      </div>
      <div class="mv-plots">
        <Chart
          title={t("Cercle des corrélations", "Correlation circle")}
          options={() => ({
            ...correlationCircleDimensions,
            x: { domain: [-1.15, 1.15], label: axis(ax()) },
            y: { domain: [-1.15, 1.15], label: axis(ay()) },
            color: { scheme: "viridis", legend: true },
            marks: [
              Plot.line(circle, { x: "x", y: "y", stroke: "#888" }),
              Plot.ruleX([0]),
              Plot.ruleY([0]),
              Plot.arrow(variables(), { x1: 0, y1: 0, x2: "x", y2: "y", stroke: "quality", strokeWidth: 2, tip: true }),
              Plot.text(variables(), { x: "x", y: "y", text: "name", dy: -12, fontSize: 12 }),
            ],
          })}
        />
        <Chart
          title={t("Projection des individus", "Individual scores")}
          points={scores}
          options={() => ({
            x: { label: axis(ax()), grid: true },
            y: { label: axis(ay()), grid: true },
            color: { legend: !!colorField(), scheme: "viridis" },
            marks: [
              Plot.ruleX([0]),
              Plot.ruleY([0]),
              Plot.dot(scores(), { x: "x", y: "y", fill: "color", r: 4, title: "label", tip: true }),
            ],
          })}
        />
        <Chart
          title={t("Variance expliquée et cumulée", "Explained and cumulative variance")}
          options={() => ({
            y: { domain: [0, 100], label: "%" },
            marks: [
              Plot.barY(
                r().explained.map((v: number, i: number) => ({
                  cp: `CP${i + 1}`,
                  variance: v,
                  cumulative: r().cumulative[i],
                })),
                { x: "cp", y: "variance", fill: "#287c66", tip: true },
              ),
              Plot.lineY(
                r().cumulative.map((v: number, i: number) => ({ cp: `CP${i + 1}`, value: v })),
                { x: "cp", y: "value", stroke: "#dd6677", marker: "circle", tip: true },
              ),
            ],
          })}
        />
        <Chart
          title={t("Matrice de corrélation", "Correlation matrix")}
          options={() => ({
            marginBottom: 100,
            marginLeft: 120,
            x: { tickRotate: -45 },
            color: { scheme: "RdBu", domain: [-1, 1], legend: true },
            marks: [
              Plot.cell(
                r().correlationMatrix.flatMap((row: number[], i: number) =>
                  row.map((v: number, j: number) => ({ x: r().variables[i], y: r().variables[j], v })),
                ),
                { x: "x", y: "y", fill: "v", tip: true },
              ),
            ],
          })}
        />
        {bar(
          t("Contributions des variables à l’axe X (%)", "Variable contributions to X (%)"),
          () => r().variableContributions.map((v: number[]) => v[ax()]),
          () => r().variables,
        )}
        {bar(
          t("Cos² des variables sur l’axe X", "Variable cos² on X"),
          () => r().variableCos2.map((v: number[]) => v[ax()]),
          () => r().variables,
        )}
        {bar(
          t("Contributions des individus à l’axe X (%)", "Individual contributions to X (%)"),
          () => r().individualContributions.map((v: number[]) => v[ax()]),
          () => r().indices.map((i: number) => props.a.labels[i]),
        )}
        {bar(
          t("Cos² des individus sur le plan", "Individual cos² on the plane"),
          () => r().individualCos2.map((v: number[]) => v[ax()] + v[ay()]),
          () => r().indices.map((i: number) => props.a.labels[i]),
        )}
        <Chart
          title={t("Biplot symétrique (α = 1/2)", "Symmetric biplot (α = 1/2)")}
          options={() => {
            const d = r().eigenvalues.map((l: number) => Math.sqrt(l * (r().n - 1))),
              s = r().scores.map((v: number[], i: number) => ({
                x: d[ax()] > 1e-12 ? v[ax()] / Math.sqrt(d[ax()]) : 0,
                y: d[ay()] > 1e-12 ? v[ay()] / Math.sqrt(d[ay()]) : 0,
                label: props.a.labels[r().indices[i]],
              })),
              v = r().rotation.map((v: number[], j: number) => ({
                x: v[ax()] * Math.sqrt(d[ax()]),
                y: v[ay()] * Math.sqrt(d[ay()]),
                label: r().variables[j],
              }));
            return {
              x: { label: axis(ax()) },
              y: { label: axis(ay()) },
              marks: [
                Plot.dot(s, { x: "x", y: "y", fill: "#287c66", title: "label", tip: true }),
                Plot.arrow(v, { x1: 0, y1: 0, x2: "x", y2: "y", stroke: "#b2182b" }),
                Plot.text(v, { x: "x", y: "y", text: "label", dy: -10 }),
              ],
            };
          }}
        />
      </div>
      <p>
        {t(
          "Biplot : individus U√D ; variables V√D, où Z = UDVᵀ. Aucune dilatation supplémentaire des vecteurs.",
          "Biplot: individuals U√D; variables V√D, where Z = UDVᵀ. No additional arrow rescaling.",
        )}
      </p>
      <Table
        title={t("Valeurs propres", "Eigenvalues")}
        headers={["CP", "λ", "Variance %", "Cumul %"]}
        rows={() => r().eigenvalues.map((v: number, i: number) => [i + 1, v, r().explained[i], r().cumulative[i]])}
      />
      <Table
        title={t("Corrélations des variables", "Variable correlations")}
        headers={["Variable", ...r().eigenvalues.map((_: number, i: number) => `CP${i + 1}`)]}
        rows={() => r().variables.map((v: string, j: number) => [v, ...r().correlations[j]])}
      />
      <For each={["correlationMatrix", "rotation", "coordinates", "variableContributions", "variableCos2"]}>
        {(key) => (
          <Table
            title={key}
            headers={[
              "Variable",
              ...(key === "correlationMatrix"
                ? r().variables
                : r().eigenvalues.map((_: number, i: number) => `CP${i + 1}`)),
            ]}
            rows={() => r().variables.map((v: string, j: number) => [v, ...r()[key][j]])}
          />
        )}
      </For>
      <For each={["scores", "individualContributions", "individualCos2"]}>
        {(key) => (
          <Table
            title={key}
            headers={["ID", ...r().eigenvalues.map((_: number, i: number) => `CP${i + 1}`)]}
            keys={keys}
            rows={() => r().indices.map((v: number, j: number) => [props.a.labels[v], ...r()[key][j]])}
          />
        )}
      </For>
    </>
  );
}
export function Dendrogram(props: {
  a: AnalysisRecord;
  onCut: (k: number) => void;
  t: (fr: string, en: string) => string;
}) {
  const [zoom, setZoom] = createSignal(1);
  let svg!: SVGSVGElement;
  const r = () => props.a.result;
  const nodes = createMemo(() => {
    const r0 = r(),
      n = r0.n,
      pos: any[] = Array.from({ length: n }, (_, i) => ({ id: i, height: 0, members: [i] }));
    r0.tree.merges.forEach((m: any, i: number) =>
      pos.push({
        id: n + i,
        height: m.height,
        members: [...pos[m.left].members, ...pos[m.right].members],
        left: m.left,
        right: m.right,
      }),
    );
    let at = 0;
    const order = (id: number) => {
      const p = pos[id];
      if (p.left === undefined) p.x = at++;
      else {
        order(p.left);
        order(p.right);
        p.x = (pos[p.left].x + pos[p.right].x) / 2;
      }
    };
    order(2 * n - 2);
    return pos;
  });
  const h = () => r().tree.merges.at(-1).height || 1,
    w = () => Math.max(740, r().n * 9) * zoom(),
    x = (node: any) => 55 + (node.x / (r().n - 1)) * (w() - 85),
    y = (height: number) => 355 - (height / h()) * 310;
  const cutHeight = () =>
    r().k === 1
      ? h() * 1.04
      : r().k === r().n
        ? 0
        : (r().tree.merges[r().n - r().k - 1]?.height + r().tree.merges[r().n - r().k]?.height) / 2;
  const clickCut = (e: PointerEvent) => {
    const rect = svg.getBoundingClientRect();
    const height = ((355 - ((e.clientY - rect.top) * 430) / rect.height) / 310) * h();
    const k = r().n - r().tree.merges.filter((m: any) => m.height <= height).length;
    props.onCut(Math.max(1, Math.min(r().n, k)));
  };
  return (
    <section class="mv-dendrogram">
      <div class="mv-chart-title">
        <h4>{props.t("Dendrogramme — cliquer pour déplacer la coupure", "Dendrogram — click to move the cut")}</h4>
        <span>
          <button onClick={() => exportSvg(svg, "dendrogram")}>SVG</button>
          <button onClick={() => exportSvg(svg, "dendrogram", true)}>PNG ×3</button>
        </span>
      </div>
      <label>
        Zoom{" "}
        <input
          type="range"
          min="1"
          max="5"
          step=".25"
          value={zoom()}
          onInput={(e) => setZoom(+e.currentTarget.value)}
        />
      </label>
      <div class="mv-dendro-scroll">
        <svg ref={svg} width={w()} height="430" viewBox={`0 0 ${w()} 430`} onPointerDown={clickCut}>
          <For each={[0, 0.25, 0.5, 0.75, 1]}>
            {(v) => (
              <>
                <line x1="50" x2={w() - 20} y1={y(v * h())} y2={y(v * h())} stroke="#eee" />
                <text x="3" y={y(v * h())} font-size="11">
                  {fmt(v * h())}
                </text>
              </>
            )}
          </For>
          <For each={nodes().filter((p) => p.left !== undefined)}>
            {(node) => {
              const left = () => nodes()[node.left],
                right = () => nodes()[node.right],
                color = () =>
                  new Set(node.members.map((i: number) => r().labels[i])).size === 1
                    ? props.a.colors[(r().labels[node.members[0]] - 1) % props.a.colors.length]
                    : "#777";
              return (
                <path
                  d={`M${x(left())},${y(left().height)} V${y(node.height)} H${x(right())} V${y(right().height)}`}
                  fill="none"
                  stroke={color()}
                  stroke-width="2"
                  style={{ cursor: "pointer" }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    selectKeys(
                      node.members.map((i: number) => props.a.keys[r().indices[i]]),
                      e.ctrlKey || e.shiftKey,
                    );
                  }}
                >
                  <title>
                    {node.members.length} individus ; h={fmt(node.height)}
                  </title>
                </path>
              );
            }}
          </For>
          <line
            x1="50"
            x2={w() - 20}
            y1={y(cutHeight())}
            y2={y(cutHeight())}
            stroke="#cc0000"
            stroke-dasharray="6,4"
            stroke-width="2"
          />
          <For each={nodes().slice(0, r().n)}>
            {(node) => (
              <g transform={`translate(${x(node)},365) rotate(65)`}>
                <text
                  font-size="10"
                  fill={props.a.colors[(r().labels[node.id] - 1) % props.a.colors.length]}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    selectKeys([props.a.keys[r().indices[node.id]]], e.ctrlKey || e.shiftKey);
                  }}
                >
                  {props.a.labels[r().indices[node.id]]}
                </text>
              </g>
            )}
          </For>
        </svg>
      </div>
    </section>
  );
}
export function ClusterResults(props: {
  a: AnalysisRecord;
  t: (fr: string, en: string) => string;
  onCut: (k: number) => void;
}) {
  const [variable, setVariable] = createSignal(0),
    [ax, setAx] = createSignal(0),
    [ay, setAy] = createSignal(1);
  const t = props.t,
    r = () => props.a.result,
    keys = () => pointKeys(props.a);
  const profile = () =>
    r().profiles.classes.flatMap((c: any) =>
      r().variables.map((v: string, j: number) => ({
        variable: v,
        value: c.standardized[j],
        class: props.a.classNames[c.class - 1],
        color: props.a.colors[(c.class - 1) % props.a.colors.length],
      })),
    );
  const color = () => ({ domain: props.a.classNames, range: props.a.colors, legend: true });
  const pts = () =>
    r().indices.map((row: number, i: number) => ({
      x: r().projection?.[i]?.[ax()] ?? 0,
      y: r().projection?.[i]?.[ay()] ?? 0,
      key: keys()[i],
      label: props.a.labels[row],
      class: props.a.classNames[r().labels[i] - 1],
      color: props.a.colors[(r().labels[i] - 1) % props.a.colors.length],
    }));
  return (
    <>
      <p>
        {t(
          "La CAH regroupe progressivement les individus proches. Ward.D2 minimise l’augmentation de l’inertie intra-classe et exige la distance euclidienne. Les profils reviennent toujours aux variables initiales. Une silhouette négative signale une affectation discutable.",
          "HAC progressively joins nearby observations. Ward.D2 minimizes within-cluster inertia increase and requires Euclidean distance. Profiles always return to original variables. Negative silhouettes indicate questionable membership.",
        )}
      </p>
      <label>
        {t("Nombre de classes", "Number of clusters")}{" "}
        <input
          aria-label="Nombre de classes / Number of clusters"
          type="number"
          min="1"
          max={r().n}
          value={r().k}
          onChange={(e) => props.onCut(+e.currentTarget.value)}
        />
        <input
          aria-label="Coupure / Cut"
          type="range"
          min="1"
          max={Math.min(r().n, 20)}
          value={r().k}
          onChange={(e) => props.onCut(+e.currentTarget.value)}
        />
      </label>
      <p>
        {r().tree.linkage} / {r().tree.distance}; {t("Silhouette moyenne", "Mean silhouette")}:{" "}
        <strong>{fmt(r().silhouetteMean)}</strong>
      </p>
      <Dendrogram a={props.a} onCut={props.onCut} t={t} />
      <div class="mv-plots">
        <Chart
          title={t(
            "Profils standardisés des classes — variables initiales",
            "Standardized class profiles — original variables",
          )}
          options={() => ({
            marginBottom: 100,
            x: { tickRotate: -40 },
            y: { grid: true, label: "Écarts-types / SD" },
            color: color(),
            marks: [
              Plot.ruleY([0]),
              Plot.lineY(profile(), { x: "variable", y: "value", stroke: "class", marker: "circle", tip: true }),
            ],
          })}
        />
        <Chart
          title={t("Heatmap des profils", "Profile heatmap")}
          options={() => ({
            marginBottom: 100,
            x: { tickRotate: -40 },
            color: { scheme: "RdBu", pivot: 0, legend: true },
            marks: [Plot.cell(profile(), { x: "variable", y: "class", fill: "value", tip: true })],
          })}
        />
        <Chart
          title={t("Profils en barres", "Profile bars")}
          options={() => ({
            marginBottom: 100,
            x: { tickRotate: -50 },
            color: color(),
            marks: [
              Plot.ruleY([0]),
              Plot.barY(profile(), { x: "variable", y: "value", fx: "class", fill: "class", tip: true }),
            ],
          })}
        />
        <Chart
          title={t("Effectifs des classes", "Cluster counts")}
          options={() => ({
            color: color(),
            marks: [
              Plot.barY(r().profiles.classes, {
                x: (d: any) => props.a.classNames[d.class - 1],
                y: "n",
                fill: (d: any) => props.a.classNames[d.class - 1],
                tip: true,
              }),
            ],
          })}
        />
        <Chart
          title={t("Silhouettes individuelles", "Individual silhouettes")}
          options={() => ({
            x: { label: "Silhouette", domain: [-1, 1] },
            y: { axis: null },
            color: color(),
            marks: [
              Plot.ruleX([0]),
              Plot.barX(
                r()
                  .silhouette.map((v: number, i: number) => ({
                    v,
                    i,
                    label: props.a.labels[r().indices[i]],
                    class: props.a.classNames[r().labels[i] - 1],
                  }))
                  .sort((a: any, b: any) => a.class.localeCompare(b.class) || b.v - a.v),
                { x: "v", y: "i", fill: "class", title: "label", tip: true },
              ),
            ],
          })}
        />
        <Chart
          title={t("Hauteurs d’agrégation", "Merge heights")}
          options={() => ({
            x: { label: "Fusion / Merge" },
            y: { label: "Hauteur / Height" },
            marks: [
              Plot.lineY(
                r().tree.merges.map((m: any, i: number) => ({ i: i + 1, height: m.height })),
                { x: "i", y: "height", stroke: "#287c66", tip: true },
              ),
            ],
          })}
        />
        <Chart
          title={t("Sauts d’agrégation", "Merge height jumps")}
          options={() => ({
            marks: [
              Plot.barY(
                r().tree.merges.map((m: any, i: number) => ({
                  i: i + 1,
                  jump: m.height - (r().tree.merges[i - 1]?.height || 0),
                })),
                { x: "i", y: "jump", fill: "#287c66", tip: true },
              ),
            ],
          })}
        />
        <Chart
          title={t("Inertie intra selon le nombre de classes", "Within inertia by cluster count")}
          options={() => ({
            x: { label: "k" },
            y: { label: "Somme des carrés euclidiens / Euclidean SS" },
            marks: [
              Plot.lineY(
                Array.from({ length: Math.min(15, r().n) }, (_, i) => ({
                  k: i + 1,
                  v: profiles(r().inputData, cutTree(r().tree, i + 1).labels).within,
                })),
                { x: "k", y: "v", marker: "circle", stroke: "#287c66", tip: true },
              ),
            ],
          })}
        />
      </div>
      <label>
        {t("Variable du boxplot", "Boxplot variable")}
        <select value={variable()} onChange={(e) => setVariable(+e.currentTarget.value)}>
          <For each={r().variables}>{(v: string, i) => <option value={i()}>{v}</option>}</For>
        </select>
      </label>
      <Chart
        title={t("Distribution par classe", "Distribution by cluster")}
        options={() => ({
          color: color(),
          y: { label: r().variables[variable()] },
          marks: [
            Plot.boxY(
              r().data.map((v: number[], i: number) => ({
                v: v[variable()],
                class: props.a.classNames[r().labels[i] - 1],
              })),
              { x: "class", y: "v", fill: "class" },
            ),
          ],
        })}
      />
      <Show when={r().projection}>
        <div class="mv-inline">
          <label>
            CP X{" "}
            <select value={ax()} onChange={(e) => setAx(+e.currentTarget.value)}>
              <For each={r().projection?.[0]}>{(_: number, i) => <option value={i()}>CP{i() + 1}</option>}</For>
            </select>
          </label>
          <label>
            CP Y{" "}
            <select value={ay()} onChange={(e) => setAy(+e.currentTarget.value)}>
              <For each={r().projection?.[0]}>{(_: number, i) => <option value={i()}>CP{i() + 1}</option>}</For>
            </select>
          </label>
        </div>
        <Chart
          title={t("CAH sur ACP — individus et centres des classes", "HAC on PCA — individuals and cluster centers")}
          points={pts}
          options={() => {
            const centers = r().groups.map((g: number[], i: number) => ({
              x: mean(g.map((j) => pts()[j].x)),
              y: mean(g.map((j) => pts()[j].y)),
              class: props.a.classNames[i],
            }));
            return {
              x: { label: `CP${ax() + 1}` },
              y: { label: `CP${ay() + 1}` },
              color: color(),
              marks: [
                Plot.ruleX([0]),
                Plot.ruleY([0]),
                Plot.line(
                  r().groups.flatMap((g: number[], i: number) =>
                    hull(g.map((j) => pts()[j])).map((p: any) => ({ ...p, class: props.a.classNames[i] })),
                  ),
                  { x: "x", y: "y", stroke: "class", strokeOpacity: 0.5 },
                ),
                Plot.dot(pts(), { x: "x", y: "y", fill: "class", title: "label", r: 4, tip: true }),
                Plot.dot(centers, { x: "x", y: "y", fill: "class", stroke: "black", r: 9, symbol: "cross", tip: true }),
              ],
            };
          }}
        />
        <Chart
          title={t("Profils sur les composantes sélectionnées", "Profiles on selected components")}
          options={() => ({
            color: color(),
            marks: [
              Plot.ruleY([0]),
              Plot.lineY(
                r().groups.flatMap((g: number[], i: number) =>
                  r().selectedComponents.map((c: number) => ({
                    cp: `CP${c + 1}`,
                    value: mean(g.map((j) => r().projection[j][c])),
                    class: props.a.classNames[i],
                  })),
                ),
                { x: "cp", y: "value", stroke: "class", marker: "circle", tip: true },
              ),
            ],
          })}
        />
      </Show>
      <Table
        title={t("Effectifs et silhouettes", "Counts and silhouettes")}
        headers={["Classe", "n", "Proportion", "Silhouette"]}
        rows={() =>
          r().profiles.classes.map((c: any, i: number) => [
            props.a.classNames[i],
            c.n,
            c.proportion,
            r().silhouetteByClass[i],
          ])
        }
      />
      <Table
        title={t("Inerties — espace de classification", "Inertia — clustering space")}
        headers={["Totale", "Intra", "Inter", "Inter / total"]}
        rows={() => {
          const p = profiles(r().inputData, r().labels);
          return [[p.total, p.within, p.between, p.betweenRatio]];
        }}
      />
      <p>
        {t(
          "Inerties : sommes de carrés euclidiens dans l’espace de classification ; pour Manhattan et les liaisons autres que Ward, elles restent descriptives et ne sont pas le critère optimisé.",
          "Inertia: Euclidean sums of squares in the clustering space; for Manhattan and non-Ward linkages these are descriptive, not the optimized criterion.",
        )}
      </p>
      <For each={["means", "medians", "sds", "standardized"]}>
        {(key) => (
          <Table
            title={key + " — " + t("variables initiales", "original variables")}
            headers={["Classe", ...r().variables]}
            rows={() => r().profiles.classes.map((c: any, i: number) => [props.a.classNames[i], ...c[key]])}
          />
        )}
      </For>
      <Table
        title={t("Affectations individuelles", "Individual memberships")}
        headers={["ID", "Classe", "Silhouette"]}
        keys={keys}
        rows={() =>
          r().indices.map((row: number, i: number) => [
            props.a.labels[row],
            props.a.classNames[r().labels[i] - 1],
            r().silhouette[i],
          ])
        }
      />
    </>
  );
}

function hull(points: { x: number; y: number }[]) {
  if (points.length < 3) return [];
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: any, a: any, b: any) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: any[] = [],
    upper: any[] = [];
  for (const a of p) {
    while (lower.length >= 2 && cross(lower.at(-2), lower.at(-1), a) <= 0) lower.pop();
    lower.push(a);
  }
  for (const a of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper.at(-2), upper.at(-1), a) <= 0) upper.pop();
    upper.push(a);
  }
  const h = [...lower.slice(0, -1), ...upper.slice(0, -1)];
  return h.length >= 3 ? [...h, h[0]] : [];
}
