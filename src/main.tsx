import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/jetbrains-mono";
import "./styles.css";
import { Root } from "./Root";
import { ViewProvider } from "./lib/view";
import { ThemeProvider } from "./lib/theme";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <ViewProvider>
        <Root />
      </ViewProvider>
    </ThemeProvider>
  </StrictMode>,
);
