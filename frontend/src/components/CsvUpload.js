"use client";

import { useState, useCallback } from "react";
import { Upload, FileText, AlertTriangle } from "lucide-react";

export default function CsvUpload({ onUploadSuccess, backendUrl }) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState("");

  const handleFile = useCallback(
    async (file) => {
      if (!file) return;

      // Validate file extension
      if (!file.name.endsWith(".csv") && file.type !== "text/csv") {
        setError("Only valid CSV files are supported.");
        return;
      }

      setError(null);
      setLoading(true);
      setFileName(file.name);

      const formData = new FormData();
      formData.append("file", file);

      try {
        // Robust URL sanitization
        let cleanBase = backendUrl.trim().replace(/\/+$/, "");
        if (cleanBase.endsWith("/api/import")) {
          cleanBase = cleanBase.substring(0, cleanBase.length - "/api/import".length);
        }
        const uploadUrl = `${cleanBase}/api/import/upload`;

        const response = await fetch(uploadUrl, {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.error || "Failed to upload and parse CSV.");
        }

        const data = await response.json();
        
        // Pass result up to parent
        onUploadSuccess({
          fileName: file.name,
          fileId: data.fileId,
          headers: data.headers,
          rows: data.previewRows,
          fileSize: data.fileSize,
        });
      } catch (err) {
        console.error(err);
        setError(err.message || "An unexpected error occurred while parsing the file.");
        setFileName("");
      } finally {
        setLoading(false);
      }
    },
    [backendUrl, onUploadSuccess]
  );

  const onDragOver = (e) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const onDragLeave = () => {
    setIsDragActive(false);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const onFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  return (
    <div className="animate-fade-in" style={{ width: "100%" }}>
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        style={{
          border: isDragActive
            ? "2px dashed var(--accent-primary)"
            : "2px dashed var(--border-color)",
          backgroundColor: isDragActive ? "rgba(139, 92, 246, 0.05)" : "rgba(255, 255, 255, 0.01)",
          borderRadius: "16px",
          padding: "48px 24px",
          textAlign: "center",
          cursor: "pointer",
          transition: "all 0.3s ease",
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={onFileChange}
          style={{
            position: "absolute",
            width: "100%",
            height: "100%",
            top: 0,
            left: 0,
            opacity: 0,
            cursor: "pointer",
          }}
          disabled={loading}
        />

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "16px" }}>
            <div className="spinner"></div>
            <p style={{ color: "var(--text-secondary)", fontSize: "1.1rem" }}>
              Uploading and parsing <strong>{fileName}</strong>...
            </p>
          </div>
        ) : (
          <>
            <div
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "50%",
                background: "rgba(139, 92, 246, 0.1)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "20px",
                color: "var(--accent-primary)",
              }}
            >
              <Upload size={32} />
            </div>
            
            <h3 style={{ fontSize: "1.5rem", marginBottom: "8px", fontWeight: "600" }}>
              Drag & Drop your CSV file here
            </h3>
            <p style={{ color: "var(--text-secondary)", marginBottom: "24px", fontSize: "0.95rem" }}>
              or click to browse your computer
            </p>
            <div
              className="btn-primary"
              style={{ pointerEvents: "none" }} // Visual only, let input capture click
            >
              Choose File
            </div>
          </>
        )}
      </div>

      {error && (
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "12px",
            backgroundColor: "var(--danger-bg)",
            border: "1px solid rgba(239, 68, 68, 0.2)",
            borderRadius: "12px",
            padding: "16px",
            marginTop: "24px",
            color: "#fca5a5",
          }}
        >
          <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: "2px", color: "var(--danger)" }} />
          <div>
            <h4 style={{ fontWeight: "600", marginBottom: "4px" }}>Upload Failed</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>{error}</p>
          </div>
        </div>
      )}

      <div style={{ marginTop: "40px" }} className="glass-panel">
        <div style={{ padding: "24px" }}>
          <h4 style={{ fontSize: "1.1rem", marginBottom: "16px", fontWeight: "600", color: "var(--text-primary)" }}>
            Supported Formats & AI Extraction Rules
          </h4>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
            <div>
              <h5 style={{ fontSize: "0.95rem", color: "var(--accent-primary)", marginBottom: "8px", fontWeight: "600" }}>
                Supported Exports
              </h5>
              <ul style={{ color: "var(--text-secondary)", fontSize: "0.85rem", paddingLeft: "16px", lineHeight: "1.6" }}>
                <li>Facebook Lead exports</li>
                <li>Google Ads export formats</li>
                <li>Real Estate CRMs / Property portals</li>
                <li>Manual marketing Excel CSV exports</li>
                <li>Custom sales report spreadsheets</li>
              </ul>
            </div>
            <div>
              <h5 style={{ fontSize: "0.95rem", color: "var(--accent-primary)", marginBottom: "8px", fontWeight: "600" }}>
                AI CRM Target Mapping
              </h5>
              <ul style={{ color: "var(--text-secondary)", fontSize: "0.85rem", paddingLeft: "16px", lineHeight: "1.6" }}>
                <li><strong>Contacts:</strong> Merges multiple emails and phones to note logs.</li>
                <li><strong>Source & Status:</strong> Validates strictly against standard CRM schemas.</li>
                <li><strong>Skip logic:</strong> Leads without both email and phone are skipped automatically.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
