import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { SiteMotion } from "./SiteMotion";
import "./index.css";
import "./refine.css";
import "./account.css";
import "./motors.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <SiteMotion><App /></SiteMotion>
  </React.StrictMode>
);
