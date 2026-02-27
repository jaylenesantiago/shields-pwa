import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AppRoutes from "./app/routes";
import "./App.css";

type TabKey = "documents" | "serviceCalls" | "troubleshoot";

const STORAGE_KEY = "shields_user_name_v1";

export default function App() {
  const savedName = useMemo(() => localStorage.getItem(STORAGE_KEY) || "", []);
  const [nameInput, setNameInput] = useState(savedName);
  const [userName, setUserName] = useState(savedName);
  const [isLoggedIn, setIsLoggedIn] = useState(Boolean(savedName));
  const [activeTab, setActiveTab] = useState<TabKey>("documents");

  const nav = useNavigate();
  const loc = useLocation();

  useEffect(() => {
    if (savedName) {
      setIsLoggedIn(true);
      setUserName(savedName);
      setNameInput(savedName);
    }
  }, [savedName]);

  useEffect(() => {
    if (loc.pathname.startsWith("/service-calls")) setActiveTab("serviceCalls");
    else if (loc.pathname.startsWith("/troubleshoot")) setActiveTab("troubleshoot");
    else if (loc.pathname.startsWith("/documents")) setActiveTab("documents");
  }, [loc.pathname]);

  const handleLogin = () => {
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    localStorage.setItem(STORAGE_KEY, cleaned);
    setUserName(cleaned);
    setIsLoggedIn(true);
    nav("/documents");
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setActiveTab("documents");
    nav("/documents");
    const stillSaved = localStorage.getItem(STORAGE_KEY) || "";
    setNameInput(stillSaved);
  };

  if (!isLoggedIn) {
    return (
      <div className="screen">
        <header className="brandBar">
          <div className="headerLeft">
            <img className="brandLogo" src="/logo.png" alt="Shields Business Solutions" />
          </div>
          <div className="headerRight" />
        </header>

        <main className="wrap">
          <div className="login">
            <div className="loginTitle">Log In</div>

            <input
              className="input"
              placeholder="Enter your name"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              autoCapitalize="words"
              autoCorrect="off"
            />

            <button className="primaryBtn" onClick={handleLogin} disabled={!nameInput.trim()}>
              Log In
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="screen">
      <header className="brandBar">
        <div className="headerUserArea">
          <div className="headerUser">{userName}</div>
          <button className="headerLogout" type="button" onClick={handleLogout}>
            Log Out
          </button>
        </div>

        <div className="headerLeft">
          <img className="brandLogo" src="/logo.png" alt="Shields Business Solutions" />
        </div>

        <div className="headerRight" />
      </header>

      <main className="wrap">
        <nav className="tabs">
          <button
            className={`tabBtn ${activeTab === "documents" ? "active" : ""}`}
            onClick={() => nav("/documents")}
          >
            Documents
          </button>

          <button
            className={`tabBtn ${activeTab === "serviceCalls" ? "active" : ""}`}
            onClick={() => nav("/service-calls")}
          >
            Service Calls
          </button>

          <button
            className={`tabBtn ${activeTab === "troubleshoot" ? "active" : ""}`}
            onClick={() => nav("/troubleshoot")}
          >
            Troubleshoot
          </button>
        </nav>

        <div className="divider" />

        <section className="content">
          <AppRoutes />
        </section>
      </main>
    </div>
  );
}
