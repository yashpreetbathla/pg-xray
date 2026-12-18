import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/jetbrains-mono";
import "./styles.css";
import App from "./App";
import { ViewProvider } from "./lib/view";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ViewProvider>
      <App />
    </ViewProvider>
  </StrictMode>,
);
