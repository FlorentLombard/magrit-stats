import { createEffect, onCleanup, For } from "solid-js";
import * as Plot from "@observablehq/plot";
import { selection, selectKeys } from "./store";
import { exportSvg } from "./exports";
import { mainPlotSvg } from "./svg-export";
export default function Chart(props: {
  title: string;
  options: () => any;
  points?: () => { x: number; y: number; key: string; label: string; color?: string }[];
  onSelect?: (keys: string[]) => void;
}) {
  let host!: HTMLDivElement;
  let plot: any;
  createEffect(() => {
    const opts = props.options();
    plot = Plot.plot({
      width: 760,
      height: 400,
      marginLeft: 70,
      marginRight: 35,
      style: { background: "white", color: "#263238", fontSize: "12px", fontFamily: "var(--bulma-family-primary, system-ui)" },
      ...opts,
    });
    host.replaceChildren(plot);
  });
  // Selection is drawn over the plot through its public scale API. Ctrl/Shift adds.
  createEffect(() => {
    const keys = selection();
    const points = props.points?.() || [];
    if (!plot?.scale) return;
    plot.querySelector("[data-selection-overlay]")?.remove();
    const sx = plot.scale("x"),
      sy = plot.scale("y");
    if (!sx?.apply || !sy?.apply) return;
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("data-selection-overlay", "");
    g.setAttribute("pointer-events", "none");
    for (const p of points)
      if (keys.includes(p.key)) {
        const c = document.createElementNS(g.namespaceURI, "circle");
        c.setAttribute("cx", String(sx.apply(p.x)));
        c.setAttribute("cy", String(sy.apply(p.y)));
        c.setAttribute("r", "7");
        c.setAttribute("fill", "none");
        c.setAttribute("stroke", "#e4a300");
        c.setAttribute("stroke-width", "3");
        g.appendChild(c);
      }
    (mainPlotSvg(plot)).appendChild(g);
  });
  const click = (e: MouseEvent) => {
    const pts = props.points?.();
    if (!pts?.length || !plot?.scale) return;
    const svg = mainPlotSvg(plot),
      rect = svg.getBoundingClientRect(),
      x = ((e.clientX - rect.left) * Number(svg.getAttribute("width"))) / rect.width,
      y = ((e.clientY - rect.top) * Number(svg.getAttribute("height"))) / rect.height,
      sx = plot.scale("x"),
      sy = plot.scale("y");
    if (!sx?.apply || !sy?.apply) return;
    let best: any,
      d = 144;
    pts.forEach((p) => {
      const q = (sx.apply(p.x) - x) ** 2 + (sy.apply(p.y) - y) ** 2;
      if (q < d) {
        best = p;
        d = q;
      }
    });
    if (best) {
      selectKeys([best.key], e.ctrlKey || e.shiftKey || e.metaKey);
      props.onSelect?.([best.key]);
    }
  };
  return (
    <section class="mv-chart">
      <div class="mv-chart-title">
        <h4>{props.title}</h4>
        <span>
          <button
            onClick={() =>
              exportSvg(mainPlotSvg(plot), props.title)
            }
          >
            SVG
          </button>
          <button
            onClick={() =>
              exportSvg(
                mainPlotSvg(plot),
                props.title,
                true,
              )
            }
          >
            PNG ×3
          </button>
        </span>
      </div>
      <div ref={host} onClick={click} />
    </section>
  );
}
