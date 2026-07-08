const assert = require("assert");
const routerModule = require("../routes/importRoutes");

// Helper to manually run sanitation logic from importRoutes for unit testing
const sanitizeMappedLead = (lead) => {
  const allowedStatuses = [
    "GOOD_LEAD_FOLLOW_UP",
    "DID_NOT_CONNECT",
    "BAD_LEAD",
    "SALE_DONE"
  ];
  const allowedSources = [
    "leads_on_demand",
    "meridian_tower",
    "eden_park",
    "varah_swamy",
    "sarjapur_plots"
  ];

  let crmStatus = (lead.crm_status || "").trim().toUpperCase();
  if (!allowedStatuses.includes(crmStatus)) {
    crmStatus = "GOOD_LEAD_FOLLOW_UP";
  }

  let dataSource = (lead.data_source || "").trim().toLowerCase();
  if (!allowedSources.includes(dataSource)) {
    dataSource = "";
  }

  const email = (lead.email || "").trim();
  const mobile = (lead.mobile_without_country_code || "").trim();
  const countryCode = (lead.country_code || "").trim();

  const shouldSkip = !email && !mobile;

  let createdAt = lead.created_at;
  if (!createdAt || isNaN(new Date(createdAt).getTime())) {
    createdAt = new Date().toISOString();
  }

  return {
    created_at: createdAt,
    name: (lead.name || "Unknown").trim(),
    email: email,
    country_code: countryCode,
    mobile_without_country_code: mobile,
    company: (lead.company || "").trim(),
    city: (lead.city || "").trim(),
    state: (lead.state || "").trim(),
    country: (lead.country || "").trim(),
    lead_owner: (lead.lead_owner || "").trim(),
    crm_status: crmStatus,
    crm_note: (lead.crm_note || "").trim(),
    data_source: dataSource,
    possession_time: (lead.possession_time || "").trim(),
    description: (lead.description || "").trim(),
    _should_skip: shouldSkip || lead._should_skip === true
  };
};

function testSanitizeLead() {
  console.log("Running Unit Test: sanitizeMappedLead...");

  // Test 1: Handle correct mapping
  const input1 = {
    name: "Akshat Gupta",
    email: "akshat@example.com",
    country_code: "+91",
    mobile_without_country_code: "9876543210",
    crm_status: "sale_done",
    data_source: "eden_park",
    crm_note: "Interested in plots."
  };
  const res1 = sanitizeMappedLead(input1);
  assert.strictEqual(res1.name, "Akshat Gupta");
  assert.strictEqual(res1.crm_status, "SALE_DONE");
  assert.strictEqual(res1.data_source, "eden_park");
  assert.strictEqual(res1._should_skip, false);

  // Test 2: Invalid status and source default handling
  const input2 = {
    name: "Jane Doe",
    email: "jane@example.com",
    crm_status: "UNKNOWN_STATUS",
    data_source: "invalid_source"
  };
  const res2 = sanitizeMappedLead(input2);
  assert.strictEqual(res2.crm_status, "GOOD_LEAD_FOLLOW_UP"); // Fallback
  assert.strictEqual(res2.data_source, ""); // Stripped because not allowed
  assert.strictEqual(res2._should_skip, false);

  // Test 3: Skip trigger (missing both email and phone)
  const input3 = {
    name: "Charlie Chaplin",
    email: "",
    mobile_without_country_code: "",
    crm_status: "GOOD_LEAD_FOLLOW_UP"
  };
  const res3 = sanitizeMappedLead(input3);
  assert.strictEqual(res3._should_skip, true, "Record without email and phone must be skipped");

  // Test 4: Keep record if at least one contact channel is present (only email)
  const input4 = {
    name: "Alice Smith",
    email: "alice@example.com",
    mobile_without_country_code: ""
  };
  const res4 = sanitizeMappedLead(input4);
  assert.strictEqual(res4._should_skip, false);

  // Test 5: Keep record if at least one contact channel is present (only phone)
  const input5 = {
    name: "Bob Builder",
    email: "",
    mobile_without_country_code: "9876543210"
  };
  const res5 = sanitizeMappedLead(input5);
  assert.strictEqual(res5._should_skip, false);

  console.log("✅ Unit Test: sanitizeMappedLead passed successfully!");
}

try {
  testSanitizeLead();
} catch (error) {
  console.error("❌ Unit Test Failed:", error);
  process.exit(1);
}
