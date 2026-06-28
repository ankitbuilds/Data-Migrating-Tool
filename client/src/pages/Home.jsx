import { useState, useEffect, useRef } from "react";
import api from "../services/api";

export default function Home() {
  const [creds, setCreds] = useState({
    label: "", bcStoreHash: "", bcClientId: "",
    bcToken: "", shopifyStore: "", shopifyToken: ""
  });
  const [selected, setSelected] = useState({
    products: true, customers: false,
    orders: false, collections: false
  });
  const [logs, setLogs]       = useState([]);
  const [running, setRunning] = useState(false);
  const [status, setStatus]   = useState("");
  const [progress, setProgress] = useState(0);
  const logRef = useRef(null);

  useEffect(() => {
    if (logRef.current)
      logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logs]);

  const testConnection = async () => {
  try {
    setStatus("🔄 Testing connections...");
    const res = await api.post("/credentials/test", {
      bcStoreHash:  creds.bcStoreHash,
      bcClientId:   creds.bcClientId,
      bcToken:      creds.bcToken,
      shopifyStore: creds.shopifyStore,
      shopifyToken: creds.shopifyToken
    });

    if (res.data.success) {
      setStatus(
        `✅ Both connected! | ` +
        `BigCommerce: ${res.data.bigcommerce.name} | ` +
        `Shopify: ${res.data.shopify.name}`
      );
    }
  } catch (err) {
    const errData = err.response?.data;
    // Show which platform failed
    if (errData?.platform === "bigcommerce") {
      setStatus(`❌ BigCommerce Failed: ${errData.error}`);
    } else if (errData?.platform === "shopify") {
      setStatus(`❌ Shopify Failed: ${errData.error}`);
    } else {
      setStatus(`❌ Error: ${errData?.error || err.message}`);
    }
  }
};

  const startMigration = async () => {
    if (!creds.bcToken || !creds.shopifyToken) {
      setStatus("❌ Please fill in all credentials first.");
      return;
    }
    setRunning(true);
    setLogs([]);
    setProgress(0);

    try {
      // Save credentials
      const credRes = await api.post("/credentials/save", creds);
      const credentialsId = credRes.data._id;

      // Start migration
      const migRes = await api.post("/migration/start", { credentialsId, selected });
      const migrationId = migRes.data.migrationId;

      // Stream logs
      const source = new EventSource(
        `https://data-migrating-tool.onrender.com/api/migration/stream/${migrationId}`
      );

      let count = 0;
      source.onmessage = (e) => {
        const data = JSON.parse(e.data);
        setLogs(prev => [...prev, data]);
        count++;
        setProgress(Math.min(count * 2, 99));

        if (data.message.includes("completed") || data.message.includes("Error")) {
          setProgress(100);
          source.close();
          setRunning(false);
        }
      };

      source.onerror = () => {
        source.close();
        setRunning(false);
      };

    } catch (err) {
      setLogs(prev => [...prev, { message: `❌ ${err.message}`, type: "error" }]);
      setRunning(false);
    }
  };

  const logColor = (type) => {
    if (type === "error")   return "#ff6b6b";
    if (type === "success") return "#69db7c";
    return "#dee2e6";
  };

  return (
    <div style={{ maxWidth: 760, margin: "32px auto", padding: "0 16px" }}>

      {/* Credentials */}
      <div style={card}>
        <h2>Step 1 — BigCommerce Credentials</h2>
        <input placeholder="Migration Label (e.g. My Store)"
          onChange={e => setCreds({...creds, label: e.target.value})} />
        <input placeholder="Store Hash (e.g. abc123xyz)"
          onChange={e => setCreds({...creds, bcStoreHash: e.target.value})} />
        <input placeholder="Client ID"
          onChange={e => setCreds({...creds, bcClientId: e.target.value})} />
        <input placeholder="Access Token" type="password"
          onChange={e => setCreds({...creds, bcToken: e.target.value})} />

        <h2>Shopify Credentials</h2>
        <input placeholder="yourstore.myshopify.com"
          onChange={e => setCreds({...creds, shopifyStore: e.target.value})} />
        <input placeholder="Admin API Token (shpat_xxxx)" type="password"
          onChange={e => setCreds({...creds, shopifyToken: e.target.value})} />

        <button onClick={testConnection}
          style={{...btn, background: "#2f9e44", color: "#fff", marginTop: 8}}>
          🔌 Test Connection
        </button>
        {status && <p style={{ marginTop: 10, fontSize: 13, color: "#555" }}>{status}</p>}
      </div>

      {/* Select data */}
      <div style={card}>
        <h2>Step 2 — Select Data to Migrate</h2>
        <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          {["products","customers","orders","collections"].map(key => (
            <label key={key} style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <input type="checkbox" checked={selected[key]}
                onChange={e => setSelected({...selected, [key]: e.target.checked})} />
              {key.charAt(0).toUpperCase() + key.slice(1)}
            </label>
          ))}
        </div>
      </div>

      {/* Run */}
      <div style={card}>
        <h2>Step 3 — Run Migration</h2>

        {/* Progress bar */}
        <div style={{ background: "#e9ecef", borderRadius: 6, height: 10, marginBottom: 10 }}>
          <div style={{
            width: `${progress}%`, height: "100%", borderRadius: 6,
            background: progress === 100 ? "#2f9e44" : "#1971c2",
            transition: "width 0.4s"
          }} />
        </div>
        <p style={{ fontSize: 12, color: "#888", marginBottom: 12 }}>{progress}% complete</p>

        <button onClick={startMigration} disabled={running}
          style={{...btn, background: running ? "#aaa" : "#1971c2", color: "#fff"}}>
          {running ? "⏳ Migrating..." : "🚀 Start Migration"}
        </button>
      </div>

      {/* Log */}
      <div style={card}>
        <h2>Migration Log</h2>
        <div ref={logRef} style={{
          background: "#1a1a2e", borderRadius: 6, padding: 12,
          height: 280, overflowY: "auto", fontFamily: "monospace", fontSize: 12
        }}>
          {logs.length === 0
            ? <span style={{ color: "#666" }}>Logs will appear here when migration starts...</span>
            : logs.map((l, i) => (
              <div key={i} style={{ color: logColor(l.type), marginBottom: 4 }}>
                [{new Date().toLocaleTimeString()}] {l.message}
              </div>
            ))
          }
        </div>
      </div>
    </div>
  );
}

const card = {
  background: "#fff", borderRadius: 10, padding: 20,
  marginBottom: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.08)"
};
const btn = { padding: "10px 20px", borderRadius: 6, border: "none", cursor: "pointer", fontWeight: 500 };