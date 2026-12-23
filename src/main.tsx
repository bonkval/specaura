import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import "@fontsource-variable/inter";
import Showcase from "./Showcase";
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Showcase />
  </React.StrictMode>,
);
