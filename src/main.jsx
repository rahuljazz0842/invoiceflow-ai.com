import "./inputFocus";
import "./style.css";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./PublicApp";

const root = document.getElementById("root");
const page = location.pathname.replace(/\/+$/, "") || "/";
const app = <App page={page} />;
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
