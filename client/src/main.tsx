import "@fontsource-variable/fraunces";
import "@fontsource-variable/fraunces/wght-italic.css";
import "@fontsource-variable/nunito-sans";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

import "./lib/session-events";

window.addEventListener("pageshow", event => {
  if (event.persisted) window.location.reload();
});

createRoot(document.getElementById("root")!).render(<App />);
