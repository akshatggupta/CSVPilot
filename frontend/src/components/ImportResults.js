"use client";

import { Download, RefreshCw, FileSpreadsheet, CheckCircle2, ShieldAlert } from "lucide-react";

export default function ImportResults({ jobId, results, backendUrl, onReset }) {
  const { importedCount, skippedCount, totalCount } = results;

  const downloadJson = () => {
    // Robust URL sanitization
    let cleanBase = backendUrl.trim().replace(/\/+$/, "");
    if (cleanBase.endsWith("/api/import")) {
      cleanBase = cleanBase.substring(0, cleanBase.length - "/api/import".length);
    }
    const downloadUrl = `${cleanBase}/api/import/download/${jobId}`;
    
    // Navigate directly to the streaming download endpoint to bypass frontend JS memory
    window.location.href = downloadUrl;
  };

  return (
    <div className="animate-fade-in" style={{ width: "100%", display: "flex", flexDirection: "column", gap: "28px" }}>
      {/* Top Banner */}
      <div style={{ textAlign: "center", padding: "16px 0" }}>
        <div
          style={{
            width: "64px",
            height: "64px",
            borderRadius: "50%",
            background: "rgba(16, 185, 129, 0.15)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "16px",
            color: "var(--success)",
            border: "1px solid rgba(16, 185, 129, 0.3)",
            animation: "pulse 2s infinite"
          }}
        >
          <CheckCircle2 size={32} />
        </div>
        <h3 style={{ fontSize: "2rem", fontWeight: "700", marginBottom: "8px" }}>
          Import Complete!
        </h3>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem" }}>
          Low-memory stream pipeline closed successfully. All records mapped on disk.
        </p>
      </div>

      {/* Summary Metrics Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
        <div className="glass-panel" style={{ padding: "24px", textAlign: "center", background: "rgba(255, 255, 255, 0.02)" }}>
          <div style={{ color: "var(--text-muted)", fontSize: "0.8rem", textTransform: "uppercase", marginBottom: "6px" }}>Total Processed</div>
          <div style={{ fontSize: "2.2rem", fontWeight: "700", color: "#ffffff" }}>{totalCount.toLocaleString()}</div>
        </div>
        <div
          className="glass-panel"
          style={{
            padding: "24px",
            textAlign: "center",
            border: "1px solid rgba(16, 185, 129, 0.25)",
            background: "linear-gradient(180deg, rgba(16, 185, 129, 0.04) 0%, rgba(0,0,0,0) 100%)",
          }}
        >
          <div style={{ color: "var(--text-muted)", fontSize: "0.8rem", textTransform: "uppercase", marginBottom: "6px" }}>CRM Leads Mapped</div>
          <div style={{ fontSize: "2.2rem", fontWeight: "700", color: "var(--success)" }}>{importedCount.toLocaleString()}</div>
        </div>
        <div
          className="glass-panel"
          style={{
            padding: "24px",
            textAlign: "center",
            border: skippedCount > 0 ? "1px solid rgba(245, 158, 11, 0.25)" : "1px solid var(--glass-border)",
            background: skippedCount > 0 ? "linear-gradient(180deg, rgba(245, 158, 11, 0.04) 0%, rgba(0,0,0,0) 100%)" : "transparent"
          }}
        >
          <div style={{ color: "var(--text-muted)", fontSize: "0.8rem", textTransform: "uppercase", marginBottom: "6px" }}>Records Skipped</div>
          <div style={{ fontSize: "2.2rem", fontWeight: "700", color: skippedCount > 0 ? "var(--warning)" : "var(--text-muted)" }}>
            {skippedCount.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Large File Notification Alert */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: "12px",
          backgroundColor: "rgba(37, 99, 235, 0.08)",
          border: "1px solid rgba(37, 99, 235, 0.2)",
          borderRadius: "12px",
          padding: "20px",
          fontSize: "0.85rem",
          color: "var(--text-secondary)",
          lineHeight: "1.6"
        }}
      >
        <ShieldAlert size={20} style={{ color: "var(--sky-top)", flexShrink: 0, marginTop: "2px" }} />
        <div>
          <h4 style={{ fontWeight: "600", color: "#ffffff", marginBottom: "4px" }}>Enterprise Scale Safeguard</h4>
          <p>
            To prevent browser freezing and tab crashes at large scales (e.g., millions of rows), DOM rendering is skipped. 
            All mapped results are stored directly in a compressed JSONL format on disk. Click **Export JSON** to stream the full parsed array directly to your local storage.
          </p>
        </div>
      </div>

      {/* Control Buttons */}
      <div style={{ display: "flex", justifyContent: "center", gap: "16px", marginTop: "12px" }}>
        <button className="btn-secondary" onClick={onReset} style={{ padding: "14px 28px" }}>
          <RefreshCw size={16} /> Import Another CSV
        </button>
        
        {importedCount > 0 && (
          <button className="btn-primary" onClick={downloadJson} style={{ padding: "14px 28px" }}>
            <Download size={16} /> Export JSON Dataset
          </button>
        )}
      </div>
    </div>
  );
}
