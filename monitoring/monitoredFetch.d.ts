export function monitoredFetch(source: string, report: (source: string, service: string, kind: string) => Promise<void>): typeof fetch;
