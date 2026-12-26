import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const legacyDependencies = ["@firebase/app", "@firebase/auth", "@supabase/supabase-js", "date-fns", "@radix-ui/react-tabs"];
const legacy = name => fileURLToPath(new URL("./workspace/node_modules/" + name, import.meta.url));
const aliases = {};
const root = name => fileURLToPath(new URL("./node_modules/" + name, import.meta.url));
for (const name of legacyDependencies) {
  if (existsSync(root(name))) continue;
  const esm = { "@firebase/app": "@firebase/app/dist/esm/index.esm.js", "@firebase/auth": "@firebase/auth/dist/esm/index.js", "@supabase/supabase-js": "@supabase/supabase-js/dist/index.mjs", "date-fns": "date-fns/index.js", "@radix-ui/react-tabs": "@radix-ui/react-tabs/dist/index.mjs" };
  aliases[name] = legacy(esm[name]);
}
function appRoutes(server) {
  server.middlewares.use((req, res, next) => {
    if (/^\/app(?:\/|\?|$)/.test(req.url || "") && req.headers.accept?.includes("text/html")) req.url = "/app/index.html";
    next();
  });
}
const envDir = existsSync(root("../.env.local")) ? "." : "./workspace";
const publicKeys = [
  "AUTH_PROVIDER", "FIREBASE_API_KEY", "FIREBASE_AUTH_DOMAIN", "FIREBASE_PROJECT_ID",
  "FIREBASE_APP_ID", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "SUBSCRIPTIONS_ENABLED",
  "DEFAULT_CURRENCY", "EMAIL_FUNCTION", "APP_NAME",
].map(key => "EXPO_PUBLIC_" + key);

export default defineConfig(({ mode }) => {
  const values = loadEnv(mode, envDir, "EXPO_PUBLIC_");
  const webEnv = Object.fromEntries(publicKeys.filter(key => values[key]).map(key => [key, values[key]]));
  if (webEnv.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY && !webEnv.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.startsWith("sb_publishable_")) {
    const role = JSON.parse(Buffer.from(webEnv.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.split(".")[1] || "", "base64url").toString()).role;
    if (role !== "anon") throw new Error("Use a Supabase publishable or anon key for the browser.");
  }
  return {
    define: Object.fromEntries(publicKeys.map(key => [
      "import.meta.env." + key, JSON.stringify(webEnv[key]) ?? "undefined",
    ])),
    esbuild: { jsx: "automatic" },
    resolve: { preserveSymlinks: true, alias: aliases, dedupe: ["react", "react-dom"] },
    build: { target: "esnext", rollupOptions: { input: ["index.html", "features/index.html", "screenshots/index.html", "faq/index.html", "app/index.html"] } },
    plugins: [tailwindcss(), { name: "workspace-routes", configureServer: appRoutes, configurePreviewServer: appRoutes }],
  };
});

