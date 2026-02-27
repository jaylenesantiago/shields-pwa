import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { deleteDraft, listDraftsNewestFirst } from "../../data/serviceCallsRepo";

export default function ServiceCallsListPage() {
  const navigate = useNavigate();

  const [all, setAll] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [dateFilter, setDateFilter] = useState("");
  const [terminalSearch, setTerminalSearch] = useState("");

  useEffect(() => {
    (async () => {
      setLoading(true);
      const items = await listDraftsNewestFirst();
      setAll(items as any[]);
      setLoading(false);
    })();
  }, []);

  const submitted = useMemo(() => all.filter((d) => d.status === "submitted"), [all]);
  const drafts = useMemo(() => all.filter((d) => d.status === "draft"), [all]);

  const filteredSubmitted = useMemo(() => {
    const term = terminalSearch.trim().toLowerCase();

    return submitted.filter((c) => {
      const dateOk = dateFilter
        ? new Date(c.createdAt).toISOString().slice(0, 10) === dateFilter
        : true;

      const termOk = term ? String(c.terminalId || "").toLowerCase().includes(term) : true;

      return dateOk && termOk;
    });
  }, [submitted, dateFilter, terminalSearch]);

  return (
    <div style={{ padding: 16, color: "#fff" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <button
          onClick={() => navigate("/service-calls/new")}
          aria-label="Create call"
          style={{
            background: "transparent",
            border: " 2px solid #ff0000",
            color: "#ff0000",
            fontSize: 44,
            fontWeight: 900,
            lineHeight: "44px",
            padding: 0,
            cursor: "pointer",
          }}
        >
          +
        </button>

        <div style={{ fontSize: 14, opacity: 0.75 }}>Saved offline</div>
      </div>

      <div
        style={{
          background: "#000000",
          color: "#ffffff",
          borderRadius: 22,
          border: " 2px solid #ff0000",
          padding: 20,
        }}
      >
        <div style={{ fontSize: 34, fontWeight: 900, marginBottom: 18 }}>Call History</div>

        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Search by Date</div>
        <input
          className="callHistoryInput" type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          style={{
            width: "100%",
            padding: 14,
            borderRadius: 14,
            border: " 2px solid #ff0000",
            fontSize: 16,
            background: "#000000",
            color: "#ffffff",
            marginBottom: 18,
          }}
        />

        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Search by Terminal ID</div>
        <input
          value={terminalSearch}
          onChange={(e) => setTerminalSearch(e.target.value)}
          className="callHistoryInput" placeholder="Type terminal id..."
          style={{
            width: "100%",
            padding: 14,
            borderRadius: 14,
            border: " 2px solid #ff0000",
            fontSize: 16,
            background: "#000000",
            color: "#ffffff",
            marginBottom: 18,
          }}
        />

        {loading ? (
          <div style={{ opacity: 0.7 }}>Loading…</div>
        ) : filteredSubmitted.length === 0 ? (
          <div style={{ opacity: 0.7 }}>Enter a date and/or terminal ID to view submitted calls.</div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {filteredSubmitted.map((c) => (
              <div
                key={c.id}
                onClick={() => navigate(`/service-calls/${c.id}`)}
                style={{
                  background: "#f6f6f6",
                  borderRadius: 16,
                  border: " 2px solid #ff0000",
                  padding: 16,
                  cursor: "pointer",
                }}
              >
                <div style={{ fontWeight: 900, fontSize: 18 }}>{new Date(c.createdAt).toLocaleDateString()}</div>
                {c.createdByName ? <div style={{ marginTop: 4, opacity: 0.85 }}>{c.createdByName}</div> : null}
                <div style={{ marginTop: 8 }}>
                  <span style={{ fontWeight: 800 }}>Terminal:</span> {c.terminalId}
                </div>
                <div style={{ marginTop: 4 }}>
                  <span style={{ fontWeight: 800 }}>Bank/Location:</span> {c.bankLocation}
                </div>
              </div>
            ))}
          </div>
        )}

        {drafts.length > 0 ? (
          <>
            <div style={{ height: 22 }} />
            <div style={{ fontSize: 20, fontWeight: 900, marginBottom: 10 }}>Drafts</div>

            <div style={{ display: "grid", gap: 12 }}>
              {drafts.map((d) => (
                <div
                  key={d.id}
                  style={{
                    background: "#f6f6f6",
                    borderRadius: 16,
                    border: " 2px solid #ff0000",
                    padding: 16,
                    display: "flex",
                    gap: 12,
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div onClick={() => navigate(`/service-calls/${d.id}`)} style={{ cursor: "pointer", flex: 1 }}>
                    <div style={{ fontWeight: 900, fontSize: 18 }}>{new Date(d.createdAt).toLocaleDateString()}</div>
                    {d.createdByName ? <div style={{ marginTop: 4, opacity: 0.85 }}>{d.createdByName}</div> : null}
                    <div style={{ marginTop: 8 }}>
                      <span style={{ fontWeight: 800 }}>Terminal:</span> {d.terminalId}
                    </div>
                    <div style={{ marginTop: 4 }}>
                      <span style={{ fontWeight: 800 }}>Bank/Location:</span> {d.bankLocation}
                    </div>
                  </div>

                  <button
                    onClick={async () => {
                      await deleteDraft(d.id);
                      setAll((prev) => prev.filter((x) => x.id !== d.id));
                    }}
                    style={{
                      background: "#000000",
                      border: " 2px solid #ff0000",
                      borderRadius: 12,
                      padding: "10px 14px",
                      cursor: "pointer",
                      fontWeight: 700,
                    }}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
