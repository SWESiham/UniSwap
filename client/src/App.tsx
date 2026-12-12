import { BrowserRouter } from "react-router-dom";
import "./App.css";
import { AppRoutes } from "./routes/AppRoutes";
import { SiteFooter } from "./components/SiteFooter";

function App() {
  return (
    <BrowserRouter>
      <div className="app-root">
        <div className="app-main">
          <AppRoutes />
        </div>
        <SiteFooter />
      </div>
    </BrowserRouter>
  );
}

export default App
