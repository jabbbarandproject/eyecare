import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./styles/base.css";
// Admin panel styles (Tailwind). Its reset is scoped to `.admin-root`, and the
// storefront's global styles sit in the lower-priority `legacy` layer, so the
// two don't affect each other.
import "./admin/admin.css";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
