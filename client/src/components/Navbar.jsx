import { Link } from "react-router-dom";

export default function Navbar() {
  return (
    <nav style={{
      background: "#1a3a5c", padding: "14px 24px",
      display: "flex", alignItems: "center", justifyContent: "space-between"
    }}>
      <span style={{ color: "#fff", fontWeight: 700, fontSize: 18 }}>
        🔄 BC → Shopify Migrator
      </span>
      <div style={{ display: "flex", gap: 20 }}>
        <Link to="/"        style={{ color: "#adc8e6", textDecoration: "none" }}>Migration</Link>
        <Link to="/history" style={{ color: "#adc8e6", textDecoration: "none" }}>History</Link>
      </div>
    </nav>
  );
}