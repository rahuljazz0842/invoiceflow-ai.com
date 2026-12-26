import { createServer } from "vite";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

import { guides } from "./src/guides.js";

const server = await createServer({
  configLoader: "native",
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const { default: App } = await server.ssrLoadModule("/src/PublicApp.jsx");
  const origin = "https://www.invoiceflowx.com";
  const pages = ["/", "/features", "/screenshots", "/faq"];
  const template = await readFile("dist/features/index.html", "utf8");
  const landingPages = [
    { page: "/uk", title: "Invoice Software for UK Freelancers and Agencies", description: "Create PDF invoices, track part payments and follow up on overdue invoices with InvoiceFlow. Book a demo for the £9 per month UK pilot." },
    ...guides.map(guide => ({ ...guide, page: "/guides/" + guide.slug })),
  ];
  for (const { page, title, description } of landingPages) {
    const html = template
      .replace(/<title>.*?<\/title>/, "<title>" + title + " | InvoiceFlow</title>")
      .replace(/(<meta name="description" content=")[^"]*/, "$1" + description)
      .replace(origin + "/features", origin + page);
    await mkdir("dist" + page, { recursive: true });
    await writeFile("dist" + page + "/index.html", html);
    pages.push(page);
  }
  await writeFile("dist/sitemap.xml", '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + pages.map(page => "  <url><loc>" + origin + page + "</loc></url>").join("\n") + "\n</urlset>\n");
  for (const page of pages) {
    const path = "dist" + (page === "/" ? "" : page) + "/index.html";
    const html = await readFile(path, "utf8");
    const markup = renderToString(createElement(App, { page }));
    await writeFile(path, html.replace('<div id="root"></div>', () => '<div id="root">' + markup + '</div>'));
  }
} finally {
  await server.close();
}
