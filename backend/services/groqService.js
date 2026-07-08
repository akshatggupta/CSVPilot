const Groq = require("groq-sdk");

/**
 * AI Lead Extraction Service using Groq SDK
 */
class GroqService {
  constructor() {
    this.groq = null;
    this.isMockMode = false;
  }

  init() {
    // Resolve key: look for GROQ_API_KEY first, fallback to GEMINI_API_KEY (useful if user misconfigured it)
    const key = (process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY || "").trim();
    
    if (key) {
      this.groq = new Groq({ apiKey: key });
      this.isMockMode = false;
    } else {
      console.warn("==================================================================");
      console.warn("WARNING: No GROQ_API_KEY or GEMINI_API_KEY detected in .env!");
      console.warn("Running backend AI extractor in HEURISTIC MOCK FALLBACK MODE.");
      console.warn("==================================================================");
      this.isMockMode = true;
    }
  }

  /**
   * Maps a batch of raw records to the GrowEasy CRM schema.
   * @param {Array<Object>} rawRecords - The raw JSON rows parsed from CSV.
   * @returns {Promise<Array<Object>>} - The mapped records.
   */
  async mapRecordsBatch(rawRecords) {
    this.init();

    // Fallback Heuristic Parser if API Key is missing entirely
    if (this.isMockMode) {
      return this.mapHeuristically(rawRecords);
    }

    const currentDate = new Date().toISOString();

    const systemPrompt = `
You are an expert CRM data mapping assistant.
Your task is to parse a batch of messy, arbitrary CSV rows (provided as a JSON array of objects) and map them intelligently to the GrowEasy CRM lead schema.

TARGET CRM SCHEMA:
- created_at: Lead creation date. If date is not provided or ambiguous, use the current timestamp: "${currentDate}". Must be formatted to work with 'new Date(created_at)' in JS.
- name: Full name of the lead. If first/last name are split in different columns, combine them.
- email: Primary email.
- country_code: Country dialing code (e.g., "+91", "+1"). Strip leading/trailing whitespaces.
- mobile_without_country_code: Mobile number without the country code, spaces, or formatting characters.
- company: Company name.
- city: City.
- state: State.
- country: Country name.
- lead_owner: Lead owner.
- crm_status: Lead status. MUST be exactly one of: "GOOD_LEAD_FOLLOW_UP", "DID_NOT_CONNECT", "BAD_LEAD", "SALE_DONE". Deduce this from lead status or notes in the CSV, or default to "GOOD_LEAD_FOLLOW_UP".
- crm_note: Consolidated notes. Combine remarks, follow-up notes, additional comments, extra emails, or extra phone numbers.
- data_source: Data source. MUST be exactly one of: "leads_on_demand", "meridian_tower", "eden_park", "varah_swamy", "sarjapur_plots". If none of these match, leave it blank (empty string "").
- possession_time: Property possession time.
- description: Lead description or comments.

MAPPING RULES:
1. Primary contact details mapping:
   - If there are multiple emails in the record (either in multiple columns or comma-separated in one column), map the first valid email to 'email'. Put all other emails in 'crm_note' formatted as "Extra Emails: email2, email3...".
   - If there are multiple phone numbers, map the first phone to 'mobile_without_country_code' (and extract the 'country_code' if present). Put all other phone numbers in 'crm_note' formatted as "Extra Phones: phone2, phone3...".
2. Phone parsing:
   - Identify country code and separate it. E.g., for "+91 9876543210" or "+919876543210", country_code is "+91" and mobile_without_country_code is "9876543210".
   - If no country code is found, set country_code to empty string "" and place the entire numeric sequence in mobile_without_country_code.
3. Skip Validation:
   - If a record has absolutely NO email and NO phone/mobile number, map it but mark it for skipping. In the output JSON object, add a boolean field called "_should_skip" and set it to true. Otherwise set "_should_skip" to false. (A record is skipped if both primary email and primary mobile are missing/blank).
4. Do not drop records from the array. Return exactly one mapped object for each input object in the batch, keeping the same relative order.

OUTPUT FORMAT:
You MUST respond with a JSON object containing a single key "mappedRecords" which contains the JSON array of mapped objects. Example:
{
  "mappedRecords": [
    {
      "created_at": "ISO string",
      "name": "Name",
      "email": "email",
      "country_code": "+1",
      "mobile_without_country_code": "1234567890",
      "company": "Company",
      "city": "City",
      "state": "State",
      "country": "Country",
      "lead_owner": "Owner",
      "crm_status": "GOOD_LEAD_FOLLOW_UP",
      "crm_note": "Consolidated notes",
      "data_source": "eden_park",
      "possession_time": "Possession",
      "description": "Description",
      "_should_skip": false
    }
  ]
}
`;

    const userContent = `INPUT RECORDS BATCH:\n${JSON.stringify(rawRecords, null, 2)}`;

    try {
      const response = await this.groq.chat.completions.create({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent }
        ],
        model: "llama-3.1-8b-instant",
        response_format: { type: "json_object" },
        temperature: 0.1,
      });

      const responseText = response.choices[0].message.content;
      const parsedData = JSON.parse(responseText);
      
      return parsedData.mappedRecords || [];
    } catch (error) {
      console.error("Groq API mapping error:", error);
      throw error;
    }
  }

  /**
   * Code-based mapping logic as a fallback if the AI key is missing
   */
  mapHeuristically(rawRecords) {
    return rawRecords.map((row) => {
      const keys = Object.keys(row);
      
      let name = "";
      let email = "";
      let phone = "";
      let company = "";
      let city = "";
      let state = "";
      let country = "";
      let notesList = [];
      let source = "";
      let description = "";

      // Smart regex/heuristics to match columns
      keys.forEach((k) => {
        const val = String(row[k] || "").trim();
        if (!val) return;

        const keyLower = k.toLowerCase();
        
        // Match name
        if (keyLower.includes("name") || keyLower.includes("client") || keyLower.includes("lead")) {
          if (!name) name = val;
          else name += " " + val;
        }
        // Match email
        else if (keyLower.includes("email") || keyLower.includes("mail")) {
          const emails = val.split(/[;,]/);
          if (!email) {
            email = emails[0].trim();
            if (emails.length > 1) {
              notesList.push(`Extra Emails: ${emails.slice(1).join(", ")}`);
            }
          } else {
            notesList.push(`Extra Email (${k}): ${val}`);
          }
        }
        // Match phone
        else if (keyLower.includes("phone") || keyLower.includes("mobile") || keyLower.includes("num") || keyLower.includes("contact")) {
          const phones = val.split(/[;,]/);
          if (!phone) {
            phone = phones[0].trim();
            if (phones.length > 1) {
              notesList.push(`Extra Phones: ${phones.slice(1).join(", ")}`);
            }
          } else {
            notesList.push(`Extra Phone (${k}): ${val}`);
          }
        }
        // Match company
        else if (keyLower.includes("company") || keyLower.includes("corp") || keyLower.includes("org")) {
          company = val;
        }
        // Match location
        else if (keyLower.includes("city") || keyLower.includes("town")) {
          city = val;
        } else if (keyLower.includes("state") || keyLower.includes("province")) {
          state = val;
        } else if (keyLower.includes("country")) {
          country = val;
        }
        // Match source
        else if (keyLower.includes("source")) {
          const allowedSources = ["leads_on_demand", "meridian_tower", "eden_park", "varah_swamy", "sarjapur_plots"];
          const matched = allowedSources.find(s => val.toLowerCase().includes(s.replace("_", "")));
          if (matched) {
            source = matched;
          } else {
            source = "";
          }
        }
        // Match comments/remarks
        else if (keyLower.includes("remark") || keyLower.includes("comment") || keyLower.includes("note")) {
          notesList.push(val);
        } else {
          // Put other columns in description
          description += `${k}: ${val}; `;
        }
      });

      // Split phone into country code and mobile number
      let countryCode = "";
      let mobileNumber = phone.replace(/[\s\-\(\)]/g, "");
      
      if (mobileNumber.startsWith("+")) {
        const matches = mobileNumber.match(/^(\+\d{1,3})(\d{7,10})$/);
        if (matches) {
          countryCode = matches[1];
          mobileNumber = matches[2];
        }
      }

      // Check if both are empty
      const shouldSkip = !email && !mobileNumber;

      return {
        created_at: new Date().toISOString(),
        name: name || "Unknown Lead",
        email: email,
        country_code: countryCode,
        mobile_without_country_code: mobileNumber,
        company: company,
        city: city,
        state: state,
        country: country,
        lead_owner: "System Fallback Auto-Importer",
        crm_status: "GOOD_LEAD_FOLLOW_UP",
        crm_note: notesList.join(" | "),
        data_source: source,
        possession_time: "",
        description: description.slice(0, 100),
        _should_skip: shouldSkip
      };
    });
  }
}

module.exports = new GroqService();
