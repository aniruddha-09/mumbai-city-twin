import "@fontsource/mukta/latin-400.css";
import "@fontsource/mukta/latin-600.css";
import "@fontsource/mukta/latin-700.css";
import "@fontsource/mukta/latin-800.css";
import "@fontsource/mukta/devanagari-700.css";
import "@fontsource/modak/devanagari-400.css";
import "@fontsource/modak/latin-400.css";
import { createRoot } from "react-dom/client";
import { App } from "./ui/app";
import "./ui/style.css";

createRoot(document.getElementById("root")!).render(<App />);
