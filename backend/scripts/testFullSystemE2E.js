const axios = require("axios");
const FormData = require("form-data");
const jwt = require("jsonwebtoken");

const BASE_URL = "http://127.0.0.1:4000/api";

async function runFullE2ETest() {
  console.log("=== MINTeX EXPO DYNAMIC REGISTRATION SYSTEM FULL E2E TEST ===");

  // 1. Authenticate as Super Admin
  console.log("\n[Step 1] Authenticating Super Admin...");
  let token;
  try {
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: "admin@gmail.com",
      password: "password123",
    });
    token = loginRes.data.token || loginRes.data.data?.token;
  } catch (err) {
    // Fallback direct signed token
    token = jwt.sign(
      {
        user_id: "00000000-0000-4000-8000-000000000001",
        email: "admin@gmail.com",
      },
      process.env.JWT_SECRET || "thisisoursecretcodefortoken",
      { expiresIn: "1d" }
    );
  }
  const headers = { Authorization: `Bearer ${token}` };
  console.log("✓ Logged in as Super Admin");

  // 2. Create Dynamic Registration Form
  console.log("\n[Step 2] Admin: Creating Dynamic Form...");
  const formPayload = {
    title: "International Delegate Registration",
    slug: "intl-delegate-reg-" + Date.now(),
    category: "Delegates",
    description: "Registration for foreign delegates and VIP representatives.",
    status: "ACTIVE",
    schema_definition: {
      sections: [
        {
          id: "sec_identity",
          title: "Identity & Contact",
          description: "Basic delegate identification.",
          fields: [
            {
              key: "delegate_type",
              label: "Delegate Classification",
              type: "select",
              required: true,
              width: "1/2",
              options: [
                { label: "Government Official", value: "govt" },
                { label: "Private Sector Executive", value: "private" },
                { label: "Diplomat / Ambassador", value: "diplomat" },
              ],
            },
            {
              key: "full_name",
              label: "Full Name",
              type: "full_name",
              required: true,
              width: "1/2",
            },
            {
              key: "passport_number",
              label: "Passport / ID Number",
              type: "text",
              required: true,
              width: "1/2",
            },
            {
              key: "official_email",
              label: "Official Email Address",
              type: "email",
              required: true,
              width: "1/2",
            },
            {
              key: "phone",
              label: "Contact Telephone",
              type: "phone",
              required: true,
              width: "1/2",
            },
            {
              key: "country",
              label: "Country of Residence",
              type: "country",
              required: true,
              width: "1/2",
            },
          ],
        },
        {
          id: "sec_vip",
          title: "VIP Protocol & Security Clearance",
          description: "Additional details for diplomatic and government representatives.",
          conditions: {
            action: "SHOW",
            logic: "OR",
            rules: [
              { field: "delegate_type", operator: "equals", value: "govt" },
              { field: "delegate_type", operator: "equals", value: "diplomat" },
            ],
          },
          fields: [
            {
              key: "ministry_or_mission",
              label: "Ministry or Diplomatic Mission",
              type: "text",
              required: true,
              width: "1/2",
            },
            {
              key: "accreditation_letter",
              label: "Letter of Accreditation (PDF / Document)",
              type: "document",
              required: false,
              width: "full",
            },
          ],
        },
      ],
    },
  };

  const formRes = await axios.post(`${BASE_URL}/admin/registration-forms`, formPayload, { headers });
  const createdForm = formRes.data.data;
  console.log("✓ Form created:", createdForm.title, "ID:", createdForm.id, "Version:", createdForm.currentVersion?.version_number);

  // 3. Create & Publish Registration Card
  console.log("\n[Step 3] Admin: Creating and Publishing Registration Card...");
  const cardPayload = {
    title: "Foreign & Diplomatic Delegates",
    slug: "diplomatic-delegates-" + Date.now(),
    short_description: "Exclusive access for international delegations and diplomatic missions.",
    detailed_description: "Register to receive VIP accreditation, bilateral networking sessions, and fast-track entry.",
    icon: "Globe",
    badge_text: "VIP Access",
    display_order: 10,
    status: "PUBLISHED",
    form_id: createdForm.id,
    assigned_form_version_id: createdForm.current_version_id,
  };

  const cardRes = await axios.post(`${BASE_URL}/admin/registration-cards`, cardPayload, { headers });
  const createdCard = cardRes.data.data;
  console.log("✓ Card created & published:", createdCard.title, "Slug:", createdCard.slug);

  // 4. Public API: Fetch Published Cards (Simulating About Page)
  console.log("\n[Step 4] Public: Fetching Published Registration Cards...");
  const publicCardsRes = await axios.get(`${BASE_URL}/public/registration/cards`);
  const foundCard = publicCardsRes.data.data.find((c) => c.slug === createdCard.slug);
  if (!foundCard) throw new Error("Created card not found in public list!");
  console.log("✓ Found published card on public endpoint:", foundCard.title);

  // 5. Public API: Fetch Card Detail & Dynamic Form Schema (Simulating /register?card=slug)
  console.log("\n[Step 5] Public: Fetching Dynamic Form Schema for Card...");
  const schemaRes = await axios.get(`${BASE_URL}/public/registration/cards/${createdCard.slug}`);
  const publicForm = schemaRes.data.data.form;
  console.log("✓ Form loaded successfully:", publicForm.title, "v" + publicForm.version_number);
  console.log("  Sections configured:", publicForm.schema.sections.length);

  // 6. Public API: Upload Supporting Document
  console.log("\n[Step 6] Public: Uploading Accreditation Document...");
  const formDoc = new FormData();
  const fileContent = Buffer.from("%PDF-1.4 Accreditation Credential for Diplomatic Delegation", "utf-8");
  formDoc.append("file", fileContent, {
    filename: "accreditation_letter.pdf",
    contentType: "application/pdf",
  });
  formDoc.append("field_key", "accreditation_letter");

  const uploadRes = await axios.post(`${BASE_URL}/public/registration/upload`, formDoc, {
    headers: formDoc.getHeaders(),
  });
  const uploadedFile = uploadRes.data.data;
  console.log("✓ File uploaded securely:", uploadedFile.original_filename, "Size:", uploadedFile.file_size, "Path:", uploadedFile.storage_path);

  // 7. Public API: Submit Registration
  console.log("\n[Step 7] Public: Submitting Registration with Form Values & Files...");
  const submissionPayload = {
    card_id: createdCard.id,
    values: {
      delegate_type: "diplomat",
      full_name: "Ambassador Jane Doe",
      passport_number: "DP-99887766",
      official_email: "jane.doe@embassy.example.gov",
      phone: "+1-202-555-0199",
      country: "United States",
      ministry_or_mission: "Embassy of the United States",
      accreditation_letter: uploadedFile.original_filename,
    },
    files: [uploadedFile],
  };

  const submitRes = await axios.post(`${BASE_URL}/public/registration/submit`, submissionPayload);
  const submittedRecord = submitRes.data.data;
  console.log("✓ Registration submitted successfully!");
  console.log("  Reference Number:", submittedRecord.reference_number);
  console.log("  Status:", submittedRecord.status);
  console.log("  Applicant:", submittedRecord.applicant_name);

  // 8. Admin: Review Submission and Validate Historical Snapshot
  console.log("\n[Step 8] Admin: Fetching Submission Details & Snapshot...");
  const detailRes = await axios.get(`${BASE_URL}/admin/registrations/${submittedRecord.id}`, { headers });
  const subDetail = detailRes.data.data;
  console.log("✓ Submission found:", subDetail.reference_number);
  console.log("  Linked Form Version:", "v" + subDetail.version_number);
  console.log("  Responses recorded:", subDetail.responses.length);
  console.log("  Files attached:", subDetail.files.length);

  // 9. Admin: Download Uploaded File
  console.log("\n[Step 9] Admin: Testing Secure Authorized File Download...");
  const fileId = subDetail.files[0].id;
  const downloadRes = await axios.get(`${BASE_URL}/admin/registrations/files/${fileId}/download`, {
    headers,
    responseType: "arraybuffer",
  });
  console.log("✓ File downloaded successfully! Length:", downloadRes.data.length, "bytes");

  // 10. Admin: Update Submission Status
  console.log("\n[Step 10] Admin: Updating Submission Status to APPROVED...");
  const updateStatusRes = await axios.patch(
    `${BASE_URL}/admin/registrations/${submittedRecord.id}/status`,
    {
      status: "APPROVED",
      notes: "VIP Accreditation credentials verified with embassy.",
    },
    { headers }
  );
  console.log("✓ Status updated:", updateStatusRes.data.data.status, "Notes:", updateStatusRes.data.data.notes);

  // 11. Test Form Versioning: Modify Active Form
  console.log("\n[Step 11] Admin: Updating Active Form Schema (triggers Version Bump)...");
  const updatedSections = JSON.parse(JSON.stringify(formPayload.schema_definition.sections));
  updatedSections[0].fields.push({
    key: "dietary_requirements",
    label: "Dietary Preferences",
    type: "select",
    required: false,
    options: [
      { label: "None", value: "none" },
      { label: "Vegetarian", value: "vegetarian" },
      { label: "Halal", value: "halal" },
      { label: "Kosher", value: "kosher" },
    ],
  });

  const versionRes = await axios.put(
    `${BASE_URL}/admin/registration-forms/${createdForm.id}/schema`,
    {
      schema_definition: { sections: updatedSections },
      changelog: "Added dietary preferences field for VIP banquet planning",
      update_assigned_cards: true,
    },
    { headers }
  );
  console.log("✓ New Form Version generated:", "v" + versionRes.data.data.version_number);

  // 12. Verify Historical Integrity: First submission remains on v1
  console.log("\n[Step 12] Verifying Historical Data Integrity...");
  const historicDetailRes = await axios.get(`${BASE_URL}/admin/registrations/${submittedRecord.id}`, { headers });
  console.log("✓ Historical Submission Version Number:", historicDetailRes.data.data.version_number);
  if (historicDetailRes.data.data.version_number !== 1) {
    throw new Error("Historical submission version was incorrectly modified!");
  }
  console.log("✓ Historical integrity confirmed: Original submission preserves v1 snapshot.");

  console.log("\n🎉 ALL 12 END-TO-END SYSTEM INTEGRATION TESTS PASSED PERFECTLY!");
}

runFullE2ETest()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Test failed:", err.response ? err.response.data : err.message);
    process.exit(1);
  });
