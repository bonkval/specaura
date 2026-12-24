import React, { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import "@fontsource-variable/inter";

const App = import.meta.env.PROD || import.meta.env.MODE === "clinic"
  ? lazy(() => import("./Clinic"))
  : lazy(() => import("./Showcase"));

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Suspense fallback={<p role="status">Opening Specaura…</p>}>
      <App />
    </Suspense>
  </React.StrictMode>,
);