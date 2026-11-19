"use strict";

const http = require("http");

function request(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = "";
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => {
        try {
          const json = JSON.parse(body);
          resolve({ status: res.statusCode, headers: res.headers, body: json });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, body });
        }
      });
    });

    req.on("error", (err) => reject(err));

    if (data) {
      if (typeof data === "string") {
        req.write(data);
      } else {
        req.write(JSON.stringify(data));
      }
    }
    req.end();
  });
}

async function testVersioningAndAdmin() {
  console.log("=== Testing Form Versioning, Integrity & Admin Operations ===");

  // 1. Authenticate as admin
  console.log("\n1. Logging in as admin...");
  const loginRes = await request(
    {
      hostname: "127.0.0.1",
      port: 4000,
      path: "/api/auth/login",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    {
      email: "admin@gmail.com",
      password: "password123", // standard seed password
    }
  );

  let token;
  if (loginRes.status === 200 && loginRes.body.token) {
    token = loginRes.body.token;
  } else if (loginRes.body.data?.token) {
    token = loginRes.body.data.token;
  } else {
    // Generate a test token directly using jwt
    const jwt = require("jsonwebtoken");
    token = jwt.sign(
      {
        user_id: "00000000-0000-4000-8000-000000000001",
        email: "admin@gmail.com",
      },
      process.env.JWT_SECRET || "thisisoursecretcodefortoken",
      { expiresIn: "1h" }
    );
  }
  console.log("✓ Admin authentication token ready");

  // 2. List forms via admin API
  console.log("\n2. Testing GET /api/admin/registration-forms");
  const formsRes = await request({
    hostname: "127.0.0.1",
    port: 4000,
    path: "/api/admin/registration-forms",
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (formsRes.status !== 200 || !formsRes.body.success) {
    throw new Error(`Failed to list forms: ${JSON.stringify(formsRes.body)}`);
  }
  console.log(`✓ Admin retrieved ${formsRes.body.data.length} forms`);
  const exhibitorForm = formsRes.body.data.find((f) => f.slug === "exhibitor-registration");
  console.log(`✓ Exhibitor form ID: ${exhibitorForm.id}, Version: ${exhibitorForm.currentVersion?.version_number}`);

  // 3. Test Form Versioning: Update an ACTIVE form's schema -> Should create Version 2
  console.log("\n3. Testing Form Versioning: Modifying active form schema...");
  const updatedSchema = JSON.parse(JSON.stringify(exhibitorForm.currentVersion.schema_definition));
  // Add a new field "booth_theme"
  updatedSchema.sections[0].fields.push({
    key: "custom_notes",
    label: "Additional Notes or Special Requirements",
    type: "textarea",
    required: false,
    placeholder: "Any special electrical or display needs...",
    width: "full",
  });

  const prevVersionNum = exhibitorForm.currentVersion?.version_number || 1;
  const expectedNewVersionNum = prevVersionNum + 1;

  const updateSchemaRes = await request(
    {
      hostname: "127.0.0.1",
      port: 4000,
      path: `/api/admin/registration-forms/${exhibitorForm.id}/schema`,
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    },
    {
      schema_definition: updatedSchema,
      changelog: `Added custom notes field in version ${expectedNewVersionNum}`,
      update_assigned_cards: true,
    }
  );

  if (updateSchemaRes.status !== 200 || !updateSchemaRes.body.success) {
    throw new Error(`Failed to update schema: ${JSON.stringify(updateSchemaRes.body)}`);
  }
  console.log(`✓ Form versioning result: ${updateSchemaRes.body.message}`);
  console.log(`✓ New Version Number: ${updateSchemaRes.body.data.version_number}`);
  if (updateSchemaRes.body.data.version_number !== expectedNewVersionNum) {
    throw new Error(`Expected version ${expectedNewVersionNum} to be created, but got ${updateSchemaRes.body.data.version_number}`);
  }

  // 4. Submit a new registration using the updated version
  console.log("\n4. Submitting registration with Version 2 schema...");
  const exhibitorCardRes = await request({
    hostname: "127.0.0.1",
    port: 4000,
    path: "/api/public/registration/cards/exhibitor",
    method: "GET",
  });
  const cardV2 = exhibitorCardRes.body.data;
  console.log(`✓ Card now serves Form Version: ${cardV2.form.version_number}`);

  const v2SubRes = await request(
    {
      hostname: "127.0.0.1",
      port: 4000,
      path: "/api/public/registration/submit",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    {
      card_id: cardV2.id,
      values: {
        applicant_type: "Individual",
        contact_person: "Dawit Gebre",
        job_title: "Independent Gemologist",
        email: "dawit.gems@example.com",
        phone: "+251922334455",
        country: "Ethiopia",
        city: "Hawassa",
        exhibit_description: "Rough and faceted opal showcase.",
        booth_type: "Shell-9sqm",
        has_supporting_documents: false,
        custom_notes: "Requires secure display showcase for gemstones.",
        terms_agreed: true,
      },
    }
  );

  if (v2SubRes.status !== 201 || !v2SubRes.body.success) {
    throw new Error(`V2 submission failed: ${JSON.stringify(v2SubRes.body)}`);
  }
  console.log(`✓ Version 2 submission created: ${v2SubRes.body.data.reference_number}`);

  // 5. Test Historic Submission Integrity: Compare V1 submission vs V2 submission
  console.log("\n5. Testing Submissions Retrieval & Historical Integrity...");
  const submissionsListRes = await request({
    hostname: "127.0.0.1",
    port: 4000,
    path: "/api/admin/registrations",
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  const subs = submissionsListRes.body.data;
  console.log(`✓ Total submissions in database: ${subs.length}`);
  const v1Sub = subs.find((s) => s.reference_number === "MIN-REG-2026-000001");
  const latestSub = subs[0];

  console.log(`✓ Oldest Submission ${v1Sub.reference_number} is tied to Version: ${v1Sub.formVersion.version_number}`);
  console.log(`✓ Latest Submission ${latestSub.reference_number} is tied to Version: ${latestSub.formVersion.version_number}`);

  if (v1Sub.formVersion.version_number !== 1 || latestSub.formVersion.version_number !== expectedNewVersionNum) {
    throw new Error(`Form version preservation failed: expected latest submission to have version ${expectedNewVersionNum}, got ${latestSub.formVersion.version_number}`);
  }

  // 6. Test Unpublishing a card
  console.log("\n6. Testing Publication Control: Unpublishing Exhibition Space Reservation card...");
  const reserveCard = (await request({
    hostname: "127.0.0.1",
    port: 4000,
    path: "/api/admin/registration-cards",
    headers: { Authorization: `Bearer ${token}` },
  })).body.data.find((c) => c.slug === "reserve");

  const unpublishRes = await request(
    {
      hostname: "127.0.0.1",
      port: 4000,
      path: `/api/admin/registration-cards/${reserveCard.id}/status`,
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    },
    { status: "UNPUBLISHED" }
  );

  console.log(`✓ Card status updated: ${unpublishRes.body.message}`);

  // Check public cards: reserve card must NOT be in public list
  const publicCardsAfter = (await request({
    hostname: "127.0.0.1",
    port: 4000,
    path: "/api/public/registration/cards",
  })).body.data;

  const foundReserve = publicCardsAfter.some((c) => c.slug === "reserve");
  if (foundReserve) {
    throw new Error("Unpublished card still appears in public cards list!");
  }
  console.log("✓ Unpublished card successfully hidden from public portal!");

  // Attempt to submit against unpublished card -> must be rejected
  const attemptUnpublishedRes = await request(
    {
      hostname: "127.0.0.1",
      port: 4000,
      path: "/api/public/registration/submit",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    {
      card_id: reserveCard.id,
      values: { contact_person: "Test" },
    }
  );

  if (attemptUnpublishedRes.status === 400) {
    console.log("✓ Submission against unpublished card was correctly rejected with 400 Bad Request!");
  } else {
    throw new Error(`Expected 400 rejection for unpublished card submission, got ${attemptUnpublishedRes.status}`);
  }

  // Re-publish the card
  await request(
    {
      hostname: "127.0.0.1",
      port: 4000,
      path: `/api/admin/registration-cards/${reserveCard.id}/status`,
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    },
    { status: "PUBLISHED" }
  );
  console.log("✓ Re-published card for normal operations.");

  console.log("\n=== ALL VERSIONING AND ADMIN INTEGRITY TESTS PASSED! ===");
}

testVersioningAndAdmin().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
