const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");
const groqService = require("./groqService");

const activeJobs = new Map();

/**
 * Helper to validate/sanitize LLM output (duplicated here for speed and independence of routes)
 */
const sanitizeLead = (lead) => {
  const allowedStatuses = ["GOOD_LEAD_FOLLOW_UP", "DID_NOT_CONNECT", "BAD_LEAD", "SALE_DONE"];
  const allowedSources = ["leads_on_demand", "meridian_tower", "eden_park", "varah_swamy", "sarjapur_plots"];

  let crmStatus = (lead.crm_status || "").trim().toUpperCase();
  if (!allowedStatuses.includes(crmStatus)) crmStatus = "GOOD_LEAD_FOLLOW_UP";

  let dataSource = (lead.data_source || "").trim().toLowerCase();
  if (!allowedSources.includes(dataSource)) dataSource = "";

  const email = (lead.email || "").trim();
  const mobile = (lead.mobile_without_country_code || "").trim();
  const countryCode = (lead.country_code || "").trim();

  // Rule: Skip if BOTH email and mobile are missing
  const shouldSkip = !email && !mobile;

  let createdAt = lead.created_at;
  if (!createdAt || isNaN(new Date(createdAt).getTime())) {
    createdAt = new Date().toISOString();
  }

  return {
    created_at: createdAt,
    name: (lead.name || "Unknown").trim(),
    email,
    country_code: countryCode,
    mobile_without_country_code: mobile,
    company: (lead.company || "").trim(),
    city: (lead.city || "").trim(),
    state: (lead.state || "").trim(),
    country: (lead.country || "").trim(),
    lead_owner: (lead.lead_owner || "Auto-Importer").trim(),
    crm_status: crmStatus,
    crm_note: (lead.crm_note || "").trim(),
    data_source: dataSource,
    possession_time: (lead.possession_time || "").trim(),
    description: (lead.description || "").trim(),
    _should_skip: shouldSkip || lead._should_skip === true
  };
};

/**
 * Stream Processor Service
 */
class StreamProcessor {
  getJob(jobId) {
    return activeJobs.get(jobId);
  }

  cancelJob(jobId) {
    const job = activeJobs.get(jobId);
    if (job) {
      job.status = "cancelled";
      if (job.abortController) {
        job.abortController.abort();
      }
      return true;
    }
    return false;
  }

  /**
   * Spawns a background streaming process
   */
  async runImportJob(jobId, filePath, useMock = false) {
    const outputsDir = path.join(__dirname, "../outputs");
    if (!fs.existsSync(outputsDir)) {
      fs.mkdirSync(outputsDir, { recursive: true });
    }

    const outputPath = path.join(outputsDir, `${jobId}.jsonl`);
    const abortController = new AbortController();

    const jobState = {
      jobId,
      status: "processing",
      rowsProcessed: 0,
      rowsSkipped: 0,
      rowsImported: 0,
      rowsFailed: 0,
      error: null,
      abortController,
      useMock
    };

    activeJobs.set(jobId, jobState);

    // Run in background (asynchronously)
    this.executeStreamingLoop(jobState, filePath, outputPath, useMock)
      .catch((err) => {
        console.error(`Job ${jobId} failed with critical error:`, err);
        jobState.status = "failed";
        jobState.error = err.message || "Critical stream error";
      })
      .finally(() => {
        // Clean up raw upload file to free disk space
        if (fs.existsSync(filePath)) {
          try {
            fs.unlinkSync(filePath);
          } catch (e) {
            console.error("Failed to delete temp file:", e);
          }
        }
      });

    return jobState;
  }

  async executeStreamingLoop(job, filePath, outputPath, useMock) {
    const BATCH_SIZE = 8;
    const RATE_LIMIT_DELAY = 2200; // Delay for AI rate limits
    
    // Clear old output file if it exists
    if (fs.existsSync(outputPath)) {
      fs.unlinkSync(outputPath);
    }

    const fileStream = fs.createReadStream(filePath);
    const parser = fileStream.pipe(csv());

    let batch = [];
    
    // Handle manual abort signals
    const checkAbort = () => {
      if (job.status === "cancelled" || job.abortController.signal.aborted) {
        throw new Error("Job cancelled by user.");
      }
    };

    try {
      for await (const row of parser) {
        checkAbort();
        batch.push(row);

        if (batch.length >= BATCH_SIZE) {
          // Process batch
          await this.processBatchItem(job, batch, outputPath, useMock);
          batch = [];

          // If not in Mock/Fast mode, space out requests to respect rate limits
          if (!useMock) {
            await new Promise((resolve, reject) => {
              const timer = setTimeout(resolve, RATE_LIMIT_DELAY);
              job.abortController.signal.addEventListener("abort", () => {
                clearTimeout(timer);
                reject(new Error("Job cancelled."));
              });
            });
          }
        }
      }

      // Process any remaining items in the buffer
      if (batch.length > 0) {
        checkAbort();
        await this.processBatchItem(job, batch, outputPath, useMock);
      }

      if (job.status === "processing") {
        job.status = "completed";
      }
    } catch (err) {
      if (job.status === "cancelled" || err.message.includes("cancelled")) {
        job.status = "cancelled";
      } else {
        job.status = "failed";
        job.error = err.message || "Failed during streaming";
      }
      fileStream.destroy(); // Close stream early
    }
  }

  async processBatchItem(job, batch, outputPath, useMock) {
    let mappedBatch = [];
    try {
      if (useMock) {
        // Fast Parse - Local Heuristics
        mappedBatch = groqService.mapHeuristically(batch);
      } else {
        // AI Parse - Groq Llama 3.1
        mappedBatch = await groqService.mapRecordsBatch(batch);
      }

      // Ensure response is array
      if (!Array.isArray(mappedBatch)) {
        mappedBatch = [];
      }

      // Sanitize and append results immediately
      mappedBatch.forEach((lead) => {
        const sanitized = sanitizeLead(lead);
        job.rowsProcessed += 1;
        
        if (sanitized._should_skip) {
          job.rowsSkipped += 1;
        } else {
          job.rowsImported += 1;
        }

        // Write row to output JSONL file (low memory)
        fs.appendFileSync(outputPath, JSON.stringify(sanitized) + "\n");
      });

    } catch (err) {
      console.error(`Failed to map batch in job ${job.jobId}:`, err);
      job.rowsFailed += batch.length;
      job.rowsProcessed += batch.length;
      
      // Auto-mark fails in the output so the user sees them
      batch.forEach((row) => {
        const failedRow = {
          created_at: new Date().toISOString(),
          name: row.name || row.Client || "Failed Lead Mapping",
          email: row.email || row.Email || "",
          mobile_without_country_code: row.phone || row.Phone || "",
          crm_status: "BAD_LEAD",
          crm_note: `AI mapping error: ${err.message || "Service unavailable"}`,
          _should_skip: true
        };
        fs.appendFileSync(outputPath, JSON.stringify(failedRow) + "\n");
      });
    }
  }
}

module.exports = new StreamProcessor();
