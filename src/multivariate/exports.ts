import { AnalysisRecord } from "./store";
import { outputColumns } from "./integration";
import { composePlotSvg } from "./svg-export";
export const escape = (s: unknown) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
export function download(name: string, data: string | Blob, type = "text/plain") {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function csv(rows: unknown[][]) {
  return rows
    .map((r) =>
      r
        .map((v) => {
          const s = v === null || v === undefined ? "" : String(v);
          return '"' + s.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
}
export function exportData(a: AnalysisRecord) {
  const cols = outputColumns(a),
    ix = new Map(a.result.indices.map((row: number, i: number) => [row, i]));
  download(
    `${a.name}.csv`,
    "\uFEFF" +
      csv([
        ["id", "label", "included", ...Object.keys(cols)],
        ...a.keys.map((key, row) => [
          key,
          a.labels[row],
          ix.has(row),
          ...Object.values(cols).map((v) => (ix.has(row) ? v[ix.get(row) as number] : null)),
        ]),
      ]),
    "text/csv;charset=utf-8",
  );
}
export function exportSvg(svg: SVGSVGElement, name: string, png = false) {
  const copy = composePlotSvg(svg, name);
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.style.background = "white";
  const text = new XMLSerializer().serializeToString(copy);
  if (!png) {
    download(name + ".svg", text, "image/svg+xml");
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = Number(copy.getAttribute("width") || 800) * 3;
    canvas.height = Number(copy.getAttribute("height") || 460) * 3;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (blob) download(name + ".png", blob);
    });
    URL.revokeObjectURL(url);
  };
  image.src = url;
}
export function report(a: AnalysisRecord, root: HTMLElement) {
  const tables = Array.from(root.querySelectorAll("table"))
    .map((t) => t.outerHTML)
    .join("");
  const graphics = Array.from(root.querySelectorAll(".mv-chart svg,.mv-dendrogram svg"))
    .map((s) => new XMLSerializer().serializeToString(s))
    .join("");
  const analysis = a.kind === "regression"
    ? { ...a, result: Object.fromEntries(Object.entries(a.result).filter(([key]) => key !== "cook" && key !== "leverage")) }
    : a;
  download(
    `${a.name}.html`,
    `<!doctype html><meta charset="utf-8"><title>${escape(a.name)}</title><style>body{font:16px system-ui;max-width:1100px;margin:40px auto}table{border-collapse:collapse;display:block;overflow:auto}td,th{border:1px solid #ccc;padding:6px}svg{max-width:100%;height:auto}</style><h1>${escape(a.name)}</h1><p>Magrit – Analyse multivariée, version dérivée GPL-3.0-or-later. ${escape(a.created)}</p><p>n=${a.result.n}; exclusions=${a.result.excluded.length}; imputations=${a.result.imputed.length}.${a.kind === "regression" ? " Les scores sont présentés par échantillon." : ""}</p><pre>${escape(JSON.stringify(a.parameters, null, 2))}</pre>${tables}${graphics}<script type="application/json" id="analysis">${JSON.stringify(analysis).replaceAll("<", "\\u003c")}</script>`,
    "text/html",
  );
}
