export function monitoredFetch(source, report) {
  return async (input, init) => {
    const url = typeof input === "string" ? input : input.url || String(input);
    const path = url.split("?")[0];
    const service = path.includes("/functions/v1/") ? "functions" : path.includes("/storage/v1/") ? "storage" : path.includes("/auth/v1/") ? "authentication" : "database";
    const capture = (kind, status) => {
      if (!path.includes("/rpc/report_incident") && !path.includes("/rpc/incident_overview"))
        void report(source, service, kind, status);
    };
    try {
      const response = await fetch(input, init);
      if (response.status >= 500) capture("Service failure", response.status);
      return response;
    } catch (error) {
      if (error?.name !== "AbortError") capture("Network failure");
      throw error;
    }
  };
}
