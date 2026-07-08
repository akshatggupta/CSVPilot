"use client";

import { useState, useEffect, useRef } from "react";
import { Loader2, CheckCircle2, XCircle, Ban, Cpu, TrendingUp } from "lucide-react";

export default function ImportProgress({ jobId, backendUrl, onComplete, onCancel }) {
  const [status, setStatus] = useState("processing"); // processing, completed, failed, cancelled
  const [rowsProcessed, setRowsProcessed] = useState(0);
  const [rowsImported, setRowsImported] = useState(0);
  const [rowsSkipped, setRowsSkipped] = useState(0);
  const [rowsFailed, setRowsFailed] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [logs, setLogs] = useState([]);
  
  const pollIntervalRef = useRef(null);
  const startTimeRef = useRef(Date.now());
  const logsContainerRef = useRef(null);

  // Auto-scroll logs to bottom
  useEffect(() => {
    if (logsContainerRef.current) {
      logsContainerRef.current.scrollTop = logsContainerRef.current.scrollHeight;
    }
  }, [logs]);

  // Status Polling Loop
  useEffect(() => {
    const addLog = (msg) => {
      setLogs((prev) => [...prev.slice(-30), `[${new Date().toLocaleTimeString()}] ${msg}`]);
    };

    addLog(`Initiating streaming import job: ${jobId}`);
    addLog(`Spawning low-memory background stream processor...`);

    const pollStatus = async () => {
      try {
        let cleanBase = backendUrl.trim().replace(/\/+$/, "");
        if (cleanBase.endsWith("/api/import")) {
          cleanBase = cleanBase.substring(0, cleanBase.length - "/api/import".length);
        }
        const statusUrl = `${cleanBase}/api/import/status/${jobId}`;

        const res = await fetch(statusUrl);
        if (!res.ok) throw new Error("Failed to poll status from server.");

        const data = await res.json();
        
        setStatus(data.status);
        setRowsProcessed(data.rowsProcessed);
        setRowsImported(data.rowsImported);
        setRowsSkipped(data.rowsSkipped);
        setRowsFailed(data.rowsFailed);

        // Update logger logs dynamically
        if (data.rowsProcessed > 0) {
          const mode = data.useMock ? "HEURISTIC" : "AI";
          addLog(`Processed ${data.rowsProcessed} rows (${data.rowsImported} imported, ${data.rowsSkipped} skipped, ${data.rowsFailed} failed).`);
        }

        if (data.status === "completed") {
          addLog("✅ Stream processing complete! Closing file streams.");
          clearInterval(pollIntervalRef.current);
          
          // Complete and pass stats
          setTimeout(() => {
            onComplete({
              importedCount: data.rowsImported,
              skippedCount: data.rowsSkipped,
              totalCount: data.rowsProcessed
            });
          }, 1500);
        } else if (data.status === "failed") {
          setErrorMessage(data.error || "Streaming job failed on the backend.");
          addLog(`❌ Critical error: ${data.error}`);
          clearInterval(pollIntervalRef.current);
        } else if (data.status === "cancelled") {
          addLog(`⚠️ Import cancelled by client.`);
          clearInterval(pollIntervalRef.current);
        }
      } catch (err) {
        console.error(err);
        addLog(`⚠️ Connection warning: ${err.message}`);
      }
    };

    pollIntervalRef.current = setInterval(pollStatus, 1200);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [jobId, backendUrl]);

  const handleCancel = async () => {
    if (!window.confirm("Are you sure you want to cancel the streaming process? Unsaved lines will be discarded.")) return;

    try {
      let cleanBase = backendUrl.trim().replace(/\/+$/, "");
      if (cleanBase.endsWith("/api/import")) {
        cleanBase = cleanBase.substring(0, cleanBase.length - "/api/import".length);
      }
      const cancelUrl = `${cleanBase}/api/import/cancel/${jobId}`;

      await fetch(cancelUrl, { method: "POST" });
      onCancel();
    } catch (err) {
      console.error("Cancel failed:", err);
      onCancel(); // Force cancel anyway
    }
  };

  // Speed calculation (Rows / Sec)
  const timeElapsed = (Date.now() - startTimeRef.current) / 1000;
  const speed = timeElapsed > 0 ? Math.round(rowsProcessed / timeElapsed) : 0;

  return (
    <div className="animate-fade-in" style={{ width: "100%", display: "flex", flexDirection: "column", gap: "24px" }}>
      <div>
        <h3 style={{ fontSize: "1.5rem", fontWeight: "600", marginBottom: "4px" }}>
          Single-Pass Disk Streaming
        </h3>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
          File is parsed row-by-row on disk. Memory remains static under 100MB.
        </p>
      </div>

      {/* Progress Monitor Panels */}
      <div className="glass-panel" style={{ padding: "24px", background: "rgba(0, 0, 0, 0.15)" }}>
        {/* Pulsing indicator */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {status === "processing" && (
              <>
                <div style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: "var(--accent-blue)", animation: "pulse 1.5s infinite" }}></div>
                <span style={{ fontSize: "0.95rem", fontWeight: "600" }}>Streaming & Extracting Leads...</span>
              </>
            )}
            {status === "completed" && (
              <>
                <CheckCircle2 size={16} style={{ color: "var(--success)" }} />
                <span style={{ fontSize: "0.95rem", fontWeight: "600", color: "var(--success)" }}>Job Complete!</span>
              </>
            )}
            {status === "failed" && (
              <>
                <XCircle size={16} style={{ color: "var(--danger)" }} />
                <span style={{ fontSize: "0.95rem", fontWeight: "600", color: "var(--danger)" }}>Import Terminated (Errors)</span>
              </>
            )}
          </div>
          <span style={{ fontSize: "0.95rem", fontWeight: "600", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "6px" }}>
            <TrendingUp size={14} /> {speed} rows/s
          </span>
        </div>

        {/* Big Counter metrics */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px", textAlign: "center" }}>
          <div style={{ padding: "16px", background: "rgba(255,255,255,0.02)", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.04)" }}>
            <div style={{ color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase", marginBottom: "4px" }}>Processed</div>
            <div style={{ fontSize: "1.8rem", fontWeight: "700", color: "#ffffff" }}>{rowsProcessed.toLocaleString()}</div>
          </div>
          <div style={{ padding: "16px", background: "rgba(255,255,255,0.02)", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.04)" }}>
            <div style={{ color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase", marginBottom: "4px" }}>Imported Leads</div>
            <div style={{ fontSize: "1.8rem", fontWeight: "700", color: "var(--success)" }}>{rowsImported.toLocaleString()}</div>
          </div>
          <div style={{ padding: "16px", background: "rgba(255,255,255,0.02)", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.04)" }}>
            <div style={{ color: "var(--text-muted)", fontSize: "0.75rem", textTransform: "uppercase", marginBottom: "4px" }}>Skipped Records</div>
            <div style={{ fontSize: "1.8rem", fontWeight: "700", color: rowsSkipped > 0 ? "var(--warning)" : "var(--text-muted)" }}>{rowsSkipped.toLocaleString()}</div>
          </div>
        </div>
      </div>



      {/* Buttons */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <button
          className="btn-secondary"
          onClick={handleCancel}
          style={{ borderColor: "rgba(239, 68, 68, 0.2)", color: "var(--danger)" }}
        >
          <Ban size={16} /> Abort Stream Import
        </button>

        {status === "failed" && (
          <div style={{ color: "var(--danger)", fontSize: "0.85rem", fontWeight: "500" }}>
            Error: {errorMessage}
          </div>
        )}
      </div>
    </div>
  );
}
