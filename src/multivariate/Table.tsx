import { For, createSignal } from "solid-js";
import { csv, download } from "./exports";
import { selection, selectKeys } from "./store";
export const fmt = (v: any): string =>
  v === null || v === undefined
    ? "—"
    : typeof v === "number"
      ? Number.isFinite(v)
        ? Math.abs(v) < 0.0001 && v !== 0
          ? v.toExponential(3)
          : Number(v.toPrecision(6)).toLocaleString(undefined, { maximumSignificantDigits: 6 })
        : "—"
      : String(v);
export default function Table(props: { title: string; headers: string[]; rows: () => any[][]; keys?: () => string[] }) {
  const [limit, setLimit] = createSignal(100);
  const text = () => csv([props.headers, ...props.rows()]);
  return (
    <section class="mv-table">
      <div class="mv-chart-title">
        <h4>{props.title}</h4>
        <span>
          <button onClick={() => download(props.title + ".csv", "\uFEFF" + text(), "text/csv")}>CSV</button>
          <button onClick={() => navigator.clipboard.writeText(text())}>Copier / Copy</button>
        </span>
      </div>
      <div class="mv-table-scroll">
        <table>
          <thead>
            <tr>
              <For each={props.headers}>{(h) => <th>{h}</th>}</For>
            </tr>
          </thead>
          <tbody>
            <For each={props.rows().slice(0, limit())}>
              {(r, i) => (
                <tr
                  classList={{ "mv-row-selected": selection().includes(props.keys?.()[i()] || "") }}
                  onClick={(e) => {
                    const key = props.keys?.()[i()];
                    if (key) selectKeys([key], e.ctrlKey || e.shiftKey);
                  }}
                >
                  <For each={r}>{(v) => <td>{fmt(v)}</td>}</For>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
      {props.rows().length > limit() && (
        <button onClick={() => setLimit(limit() + 200)}>Afficher la suite / Show more ({props.rows().length})</button>
      )}
    </section>
  );
}
