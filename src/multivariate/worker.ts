import { regression, pca, cluster } from "./engine";
import { validatedRegression } from "./regression-validation";
self.onmessage = (e) => {
  const { id, method, args } = e.data;
  try {
    const functions = { regression, pca, cluster, validatedRegression };
    const result = (functions[method as keyof typeof functions] as Function)(...args);
    self.postMessage({ id, result });
  } catch (error) {
    self.postMessage({ id, error: error instanceof Error ? error.message : String(error) });
  }
};
