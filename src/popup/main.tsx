import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-700.css";
import "@fontsource/fraunces/latin-700.css";
import "../dev/chrome-mock";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { PopupApp } from "./PopupApp";
import "./popup.css";

const root = document.getElementById("root");
if (!root) throw new Error("Popup root was not found.");

createRoot(root).render(
  <StrictMode>
    <PopupApp />
  </StrictMode>,
);
