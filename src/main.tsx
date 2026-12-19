import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/jetbrains-mono";
import "./styles.css";
import App from "./App";
import { ViewProvider } from "./lib/view";
import { ThemeProvider } from "./lib/theme";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <ViewProvider>
        <App />
      </ViewProvider>
    </ThemeProvider>
  </StrictMode>,
);
