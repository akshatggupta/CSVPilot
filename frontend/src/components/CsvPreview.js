"use client";

import { Table, ArrowRight, ArrowLeft } from "lucide-react";

export default function CsvPreview({ fileData, onConfirm, onCancel }) {
  const { fileName, headers, rows, fileSize } = fileData;
  
  // Format human-readable file size
  const formatSize = (bytes) => {
    if (!bytes) return "0 Bytes";
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(2)} MB`;
  };

  const previewLimit = 15;
  const previewRows = rows.slice(0, previewLimit);

  return (
    <div className="animate-fade-in" style={{ display: "flex", flexDirection: "column", gap: "24px", width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h3 style={{ fontSize: "1.5rem", fontWeight: "600", marginBottom: "4px" }}>
            Review CSV Structure
          </h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            Previewing file: <strong style={{ color: "var(--text-primary)" }}>{fileName}</strong> ({formatSize(fileSize)})
          </p>
        </div>
        
        <div style={{ display: "flex", gap: "12px" }}>
          <button className="btn-secondary" onClick={onCancel}>
            <ArrowLeft size={16} /> Back
          </button>
          <button className="btn-primary" onClick={onConfirm}>
            Confirm Import <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {/* Info Warning Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          backgroundColor: "var(--info-bg)",
          border: "1px solid rgba(59, 130, 246, 0.2)",
          borderRadius: "8px",
          padding: "12px 16px",
          fontSize: "0.85rem",
          color: "#93c5fd",
        }}
      >
        <span style={{ fontWeight: "600", color: "var(--info)" }}>Preview Mode:</span>
        No AI processing has run yet. Confirming will analyze the records in batches and map them to CRM fields.
      </div>

      {/* Scrollable Container with Sticky Headers */}
      <div
        className="glass-panel"
        style={{
          maxHeight: "450px",
          overflowY: "auto",
          overflowX: "auto",
          border: "1px solid var(--border-color)",
          borderRadius: "12px",
          position: "relative"
        }}
      >
        {rows.length === 0 ? (
          <div style={{ padding: "48px", textAlign: "center", color: "var(--text-secondary)" }}>
            No records found in this CSV.
          </div>
        ) : (
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left",
              fontSize: "0.85rem",
              minWidth: "800px" // Forces horizontal scrolling on smaller viewports
            }}
          >
            <thead>
              <tr style={{ borderBottom: "2px solid rgba(139, 92, 246, 0.2)" }}>
                {headers.map((header, i) => (
                  <th
                    key={i}
                    style={{
                      position: "sticky",
                      top: 0,
                      backgroundColor: "var(--bg-secondary)",
                      color: "var(--text-primary)",
                      padding: "16px 20px",
                      fontWeight: "600",
                      zIndex: 10,
                      borderBottom: "1px solid var(--glass-border)",
                      whiteSpace: "nowrap"
                    }}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {previewRows.map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  style={{
                    borderBottom: "1px solid rgba(255, 255, 255, 0.04)",
                    backgroundColor: rowIndex % 2 === 0 ? "rgba(255, 255, 255, 0.01)" : "transparent",
                    transition: "background 0.2s ease"
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "rgba(139, 92, 246, 0.04)"}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = rowIndex % 2 === 0 ? "rgba(255, 255, 255, 0.01)" : "transparent"}
                >
                  {headers.map((header, colIndex) => (
                    <td
                      key={colIndex}
                      style={{
                        padding: "12px 20px",
                        color: "var(--text-secondary)",
                        whiteSpace: "nowrap",
                        maxWidth: "300px",
                        overflow: "hidden",
                        textOverflow: "ellipsis"
                      }}
                    >
                      {row[header] !== undefined && row[header] !== null
                        ? String(row[header])
                        : <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>null</span>
                      }
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.85rem", color: "var(--text-secondary)", padding: "0 4px" }}>
        <span>
          Showing initial {previewRows.length} rows for structure mapping check.
        </span>
        <span>
          Estimated Size: {formatSize(fileSize)} (~{(fileSize / 150 > 10 ? Math.round(fileSize / 150) : 10).toLocaleString()} lines)
        </span>
      </div>
    </div>
  );
}
