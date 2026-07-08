const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const readline = require("readline");
const csv = require("csv-parser");
const streamProcessor = require("../services/streamProcessor");

const router = express.Router();

// Multer Disk Storage config to protect RAM from large files (like 100M rows)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "../uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const fileId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    cb(null, `${fileId}.csv`);
  }
});

const upload = multer({ storage });

/**
 * Route: POST /api/import/upload
 * Description: Receives CSV, streams only first 15 rows for preview, keeps file on disk
 */
router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded." });
    }

    const filePath = req.file.path;
    const fileId = path.basename(filePath, ".csv");

    // Read only the headers and the first 15 rows using a stream to maintain low memory
    const headers = [];
    const previewRows = [];
    let rowCount = 0;

    const fileStream = fs.createReadStream(filePath);
    const parser = fileStream.pipe(csv());

    try {
      for await (const row of parser) {
        if (rowCount === 0) {
          // Extract headers from keys of the first row
          headers.push(...Object.keys(row));
        }
        if (rowCount < 15) {
          previewRows.push(row);
        } else {
          // We have enough preview rows, stop parsing
          fileStream.destroy();
          break;
        }
        rowCount++;
      }
    } catch (streamErr) {
      // Stream destroy triggers an error, we ignore it if we have headers
      if (headers.length === 0) {
        throw streamErr;
      }
    }

    return res.status(200).json({
      fileId,
      headers,
      previewRows,
      fileSize: req.file.size
    });
  } catch (error) {
    console.error("CSV Upload stream error:", error);
    return res.status(500).json({ error: "Failed to read CSV preview stream." });
  }
});

/**
 * Route: POST /api/import/start
 * Description: Starts background streaming job
 */
router.post("/start", async (req, res) => {
  try {
    const { fileId, useMock } = req.body;
    if (!fileId) {
      return res.status(400).json({ error: "fileId is required." });
    }

    const filePath = path.join(__dirname, "../uploads", `${fileId}.csv`);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "Uploaded file not found or already processed." });
    }

    const jobId = `job-${Date.now()}`;
    
    // Trigger background stream processor
    const jobState = await streamProcessor.runImportJob(jobId, filePath, useMock === true);

    return res.status(200).json({
      jobId,
      status: jobState.status
    });
  } catch (error) {
    console.error("Failed to start job:", error);
    return res.status(500).json({ error: "Failed to initiate stream processing." });
  }
});

/**
 * Route: GET /api/import/status/:jobId
 * Description: Checks status of background streaming job
 */
router.get("/status/:jobId", (req, res) => {
  const { jobId } = req.params;
  const job = streamProcessor.getJob(jobId);
  
  if (!job) {
    return res.status(404).json({ error: "Import job not found." });
  }

  return res.status(200).json({
    jobId: job.jobId,
    status: job.status,
    rowsProcessed: job.rowsProcessed,
    rowsSkipped: job.rowsSkipped,
    rowsImported: job.rowsImported,
    rowsFailed: job.rowsFailed,
    error: job.error
  });
});

/**
 * Route: POST /api/import/cancel/:jobId
 * Description: Cancels active streaming job
 */
router.post("/cancel/:jobId", (req, res) => {
  const { jobId } = req.params;
  const cancelled = streamProcessor.cancelJob(jobId);
  
  if (!cancelled) {
    return res.status(404).json({ error: "Import job not found or cannot be cancelled." });
  }

  return res.status(200).json({ message: "Job cancelled successfully." });
});

/**
 * Route: GET /api/import/download/:jobId
 * Description: Streams output JSONL file as a JSON array (low memory download)
 */
router.get("/download/:jobId", async (req, res) => {
  try {
    const { jobId } = req.params;
    const outputPath = path.join(__dirname, "../outputs", `${jobId}.jsonl`);

    if (!fs.existsSync(outputPath)) {
      return res.status(404).json({ error: "Output results not found." });
    }

    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", `attachment; filename=groweasy_crm_leads_${jobId}.json`);

    // Stream line-by-line formatted as a JSON array [...]
    res.write("[\n");

    const fileStream = fs.createReadStream(outputPath);
    const rl = readline.createInterface({
      input: fileStream,
      crlfDelay: Infinity
    });

    let isFirst = true;

    for await (const line of rl) {
      if (line.trim()) {
        if (!isFirst) {
          res.write(",\n");
        }
        res.write(line.trim());
        isFirst = false;
      }
    }

    res.write("\n]");
    res.end();
  } catch (error) {
    console.error("Download stream failed:", error);
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to stream download file." });
    }
  }
});

module.exports = router;
