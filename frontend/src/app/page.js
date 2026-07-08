"use client";

import { useState } from "react";
import CsvUpload from "../components/CsvUpload";
import CsvPreview from "../components/CsvPreview";
import ImportProgress from "../components/ImportProgress";
import ImportResults from "../components/ImportResults";
import { Sparkles, Database, ShieldAlert, Cpu } from "lucide-react";

export default function Home() {
  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000";

  // Wizard state: 'upload', 'preview', 'progress', 'results'
  const [step, setStep] = useState("upload");
  const [fileData, setFileData] = useState(null);       // contains fileId, headers, previewRows, fileSize
  const [activeJobId, setActiveJobId] = useState(null); // stores active background stream jobId
  const [useMock, setUseMock] = useState(true);         // Default to Heuristic Mock Mode for speed & keyless ease
  const [importResults, setImportResults] = useState(null); // Final results stats

  const handleUploadSuccess = (data) => {
    setFileData(data);
    setStep("preview");
  };

  const handleConfirmImport = async () => {
    try {
      // Trigger backend background stream processor job
      let cleanBase = BACKEND_URL.trim().replace(/\/+$/, "");
      if (cleanBase.endsWith("/api/import")) {
        cleanBase = cleanBase.substring(0, cleanBase.length - "/api/import".length);
      }
      const startUrl = `${cleanBase}/api/import/start`;

      const response = await fetch(startUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId: fileData.fileId, useMock }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to start import streaming job.");
      }

      const data = await response.json();
      setActiveJobId(data.jobId);
      setStep("progress");
    } catch (err) {
      alert(err.message || "Failed to initiate background stream processing.");
    }
  };

  const handleImportComplete = (results) => {
    setImportResults(results);
    setStep("results");
  };

  const handleReset = () => {
    setFileData(null);
    setActiveJobId(null);
    setImportResults(null);
    setStep("upload");
  };

  return (
    <div style={{ position: "relative", minHeight: "100vh", display: "flex", flexDirection: "column", zIndex: 1 }}>
      {/* Mountain Background Vector Outlines (Ref: Screenshot style) */}
      <div className="mountains-wrapper">
        <div className="mountain-back"></div>
        <div className="mountain-middle"></div>
        <div className="mountain-front-right"></div>
        <div className="mountain-front-left"></div>
      </div>

      {/* Main Header */}
      {/* Main Header - Center floating pill */}
      <div
        style={{
          position: "sticky",
          top: "20px",
          zIndex: 100,
          width: "100%",
          padding: "0 24px",
          display: "flex",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        <header
          style={{
            pointerEvents: "auto",
            border: "1px solid var(--glass-border)",
            borderRadius: "50px",
            padding: "12px 30px",
            backgroundColor: "rgba(10, 8, 19, 0.55)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            maxWidth: "960px",
            boxShadow: "0 10px 30px rgba(0, 0, 0, 0.15)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #2563eb 0%, #60a5fa 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                boxShadow: "0 4px 15px rgba(37, 99, 235, 0.3)",
                border: "1px solid rgba(255, 255, 255, 0.2)",
              }}
            >
              <Database size={20} />
            </div>
            <div>
              <span style={{ fontSize: "1.25rem", fontWeight: "700", letterSpacing: "-0.5px" }}>
                Grow<span style={{ color: "#2563eb" }}>Easy</span>
              </span>
              <span
                style={{
                  fontSize: "0.7rem",
                  color: "var(--text-secondary)",
                  marginLeft: "8px",
                  backgroundColor: "rgba(255, 255, 255, 0.08)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  padding: "2px 6px",
                  borderRadius: "50px",
                  fontWeight: "500",
                }}
              >
                100M Streamer
              </span>
            </div>
          </div>

          {/* Simple step indicator */}
          <div style={{ display: "flex", gap: "28px", fontSize: "0.85rem" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: step === "upload" ? "#ffffff" : "var(--text-muted)",
                fontWeight: step === "upload" ? "600" : "400",
              }}
            >
              <span
                style={{
                  width: "22px",
                  height: "22px",
                  borderRadius: "50%",
                  backgroundColor: step === "upload" ? "#2563eb" : "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  color: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.75rem",
                }}
              >
                1
              </span>
              Upload
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: step === "preview" ? "#ffffff" : "var(--text-muted)",
                fontWeight: step === "preview" ? "600" : "400",
              }}
            >
              <span
                style={{
                  width: "22px",
                  height: "22px",
                  borderRadius: "50%",
                  backgroundColor: step === "preview" ? "#2563eb" : "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  color: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.75rem",
                }}
              >
                2
              </span>
              Preview
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: step === "progress" ? "#ffffff" : "var(--text-muted)",
                fontWeight: step === "progress" ? "600" : "400",
              }}
            >
              <span
                style={{
                  width: "22px",
                  height: "22px",
                  borderRadius: "50%",
                  backgroundColor: step === "progress" ? "#2563eb" : "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  color: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.75rem",
                }}
              >
                3
              </span>
              Analyze
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: step === "results" ? "var(--success)" : "var(--text-muted)",
                fontWeight: step === "results" ? "600" : "400",
              }}
            >
              <span
                style={{
                  width: "22px",
                  height: "22px",
                  borderRadius: "50%",
                  backgroundColor: step === "results" ? "var(--success)" : "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  color: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.75rem",
                }}
              >
                4
              </span>
              Results
            </div>
          </div>
        </header>
      </div>

      {/* Main Content Area */}
      <main style={{ flex: 1, display: "flex", justifyContent: "center", alignItems: "flex-start", padding: "64px 24px" }}>
        <div style={{ width: "100%", maxWidth: "1000px" }} className="glass-panel">
          <div style={{ padding: "40px" }}>
            
            {/* Engine Mode Toggle switch (only visible in Upload & Preview steps to set preference) */}
            {(step === "upload" || step === "preview") && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "16px 20px",
                  borderRadius: "14px",
                  background: "rgba(255, 255, 255, 0.03)",
                  border: "1px solid rgba(255, 255, 255, 0.05)",
                  marginBottom: "32px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <Cpu size={20} style={{ color: "#60a5fa" }} />
                  <div>
                    <h4 style={{ fontSize: "0.95rem", fontWeight: "600" }}>Extraction Engine</h4>
                    <p style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                      Choose between ultra-fast local column heuristics or precision AI mapping.
                    </p>
                  </div>
                </div>

                <div className="toggle-container">
                  <button
                    onClick={() => setUseMock(true)}
                    style={{
                      padding: "8px 16px",
                      borderRadius: "6px",
                      border: "none",
                      fontSize: "0.8rem",
                      fontWeight: "600",
                      cursor: "pointer",
                      backgroundColor: useMock ? "#2563eb" : "transparent",
                      color: useMock ? "#ffffff" : "var(--text-muted)",
                      transition: "all 0.2s",
                    }}
                  >
                    Fast Heuristics (10k rows/sec)
                  </button>
                  <button
                    onClick={() => setUseMock(false)}
                    style={{
                      padding: "8px 16px",
                      borderRadius: "6px",
                      border: "none",
                      fontSize: "0.8rem",
                      fontWeight: "600",
                      cursor: "pointer",
                      backgroundColor: !useMock ? "#2563eb" : "transparent",
                      color: !useMock ? "#ffffff" : "var(--text-muted)",
                      transition: "all 0.2s",
                    }}
                  >
                    AI precision (Groq Llama 3.1)
                  </button>
                </div>
              </div>
            )}

            {step === "upload" && (
              <CsvUpload onUploadSuccess={handleUploadSuccess} backendUrl={BACKEND_URL} />
            )}

            {step === "preview" && fileData && (
              <CsvPreview fileData={fileData} onConfirm={handleConfirmImport} onCancel={handleReset} />
            )}

            {step === "progress" && activeJobId && (
              <ImportProgress
                jobId={activeJobId}
                backendUrl={BACKEND_URL}
                onComplete={handleImportComplete}
                onCancel={handleReset}
              />
            )}

            {step === "results" && importResults && (
              <ImportResults
                jobId={activeJobId}
                results={importResults}
                backendUrl={BACKEND_URL}
                onReset={handleReset}
              />
            )}
          </div>
        </div>
      </main>


    </div>
  );
}
