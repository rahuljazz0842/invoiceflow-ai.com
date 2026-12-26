export function monitorHandler(service: string, handler: (req: Request) => Promise<Response>) {
  async function report() {
    try {
      const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      if (!key) return;
      await fetch(Deno.env.get("SUPABASE_URL") + "/rest/v1/rpc/report_incident", {
        method: "POST", signal: AbortSignal.timeout(2000),
        headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
        body: JSON.stringify({source_name:"Backend",service_name:service,error_kind:"Service failure"})
      });
    } catch { /* Preserve the original service response. */ }
  }
  return async (request: Request) => {
    try {
      const response = await handler(request);
      if (response.status >= 500) await report();
      return response;
    } catch (error) { await report(); throw error; }
  };
}
