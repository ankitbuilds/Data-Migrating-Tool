import { useEffect, useState } from "react";
import api from "../services/api";

export default function History() {
  const [migrations, setMigrations] = useState([]);

  useEffect(() => {
    api.get("/migration/history").then(r => setMigrations(r.data));
  }, []);

  const statusColor = (s) => ({
    completed: "#2f9e44", failed: "#e03131",
    running: "#1971c2", pending: "#e67700"
  }[s] || "#888");

  return (
    <div style={{ maxWidth: 760, margin: "32px auto", padding: "0 16px" }}>
      <h1 style={{ marginBottom: 20 }}>Migration History</h1>
      {migrations.length === 0
        ? <p style={{ color: "#888" }}>No migrations yet.</p>
        : migrations.map(m => (
          <div key={m._id} style={{
            background: "#fff", borderRadius: 10, padding: 16,
            marginBottom: 12, boxShadow: "0 1px 4px rgba(0,0,0,0.08)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong>{m.label || "Migration"}</strong>
              <span style={{
                background: statusColor(m.status), color: "#fff",
                padding: "3px 10px", borderRadius: 999, fontSize: 12
              }}>{m.status}</span>
            </div>
            <p style={{ fontSize: 13, color: "#666", marginTop: 6 }}>
              Started: {new Date(m.startedAt).toLocaleString()}
            </p>
            <p style={{ fontSize: 13, color: "#666" }}>
              Data: {Object.entries(m.selected).filter(([,v]) => v).map(([k]) => k).join(", ")}
            </p>
            <p style={{ fontSize: 13, color: "#666" }}>
              Logs: {m.logs?.length || 0} entries
            </p>
          </div>
        ))
      }
    </div>
  );
}