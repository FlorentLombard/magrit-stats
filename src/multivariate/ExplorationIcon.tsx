import { Match, Switch } from "solid-js";
import type { ExplorationMethod } from "./store";

export default function ExplorationIcon(props: { method: ExplorationMethod }) {
  return (
    <svg aria-hidden="true" class="multivariate-icon" viewBox="0 0 48 48" fill="none"
      stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <Switch>
        <Match when={props.method === "regression"}>
          <path d="M7 36V8m0 28h24l12-10M7 36l13-10h23M19 36l12-10M14 31h23" />
          <path d="M9 29l29-15" stroke-dasharray="2 3" opacity=".65" />
          <path d="M12 25h.1m3-8h.1m3 11h.1m2-9h.1m4 3h.1m1-11h.1m3 7h.1m4 4h.1m2-13h.1m3 6h.1" stroke-width="3.5" />
        </Match>
        <Match when={props.method === "cluster"}>
          <path d="M14 18V8h20v15M6 39V18h16v21m6 0V23h12v16M11 39V30h6v9" />
          <path d="M4 27h39" stroke-dasharray="2 3" opacity=".6" />
        </Match>
        <Match when={props.method === "pca"}>
          <circle cx="24" cy="24" r="18" />
          <path d="M4 24h40M24 4v40" opacity=".45" />
          <path d="M24 24l12-10m-5 0 5 0-1 5M24 24l-11-8m1 5-1-5 5 0M24 24l5 14m2-5-2 5-4-3" />
        </Match>
      </Switch>
    </svg>
  );
}
