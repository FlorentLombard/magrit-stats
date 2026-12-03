export function compute(method: string, args: unknown[], signal?: AbortSignal): Promise<any> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    const abort = () => {
      worker.terminate();
      reject(Error("Calcul annulé / Computation cancelled."));
    };
    signal?.addEventListener("abort", abort, { once: true });
    const finish = () => {
      worker.terminate();
      signal?.removeEventListener("abort", abort);
    };
    worker.onmessage = (e) => {
      finish();
      if (e.data.error) reject(Error(e.data.error));
      else resolve(e.data.result);
    };
    worker.onerror = (e) => {
      finish();
      reject(Error(e.message));
    };
    worker.postMessage({ id: 1, method, args });
  });
}
