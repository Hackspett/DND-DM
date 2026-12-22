import React from "react";
import ReactDOM from "react-dom/client";
import { MantineProvider, createTheme } from "@mantine/core";
import App from "./app.component";
import "@mantine/core/styles.css";
import "./global.styles.css";

const theme = createTheme({
  primaryColor: "dndTeal",
  primaryShade: { light: 5, dark: 5 },
  colors: {
    dark: [
      "#f0e2d4",
      "#d9c5b2",
      "#bca491",
      "#9d8572",
      "#806856",
      "#624c3d",
      "#49362b",
      "#34251d",
      "#241813",
      "#17110e",
    ],
    dndTeal: [
      "#e9f4f1",
      "#d0e5e1",
      "#b7d6d2",
      "#9cc6c2",
      "#82b5b1",
      "#689e9a",
      "#54827f",
      "#406966",
      "#2d504e",
      "#1e3837",
    ],
  },
  fontFamily: '"DM Sans", sans-serif',
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <MantineProvider theme={theme} forceColorScheme="dark">
      <App />
    </MantineProvider>
  </React.StrictMode>,
);
