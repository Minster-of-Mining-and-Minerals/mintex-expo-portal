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

async function runTests() {
  console.log("=== Testing Backend Registration System Endpoints ===");

  // 1. Test public cards list
  console.log("\n1. Testing GET /api/public/registration/cards");
  const cardsRes = await request({
    hostname: "127.0.0.1",
    port: 4000,
    path: "/api/public/registration/cards",
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  if (cardsRes.status !== 200 || !cardsRes.body.success) {
    throw new Error(`Failed to get public cards: ${JSON.stringify(cardsRes.body)}`);
  }
  console.log(`✓ Fetched ${cardsRes.body.data.length} published cards:`);
  for (const c of cardsRes.body.data) {
    console.log(`  - [${c.slug}] ${c.title} (Availability: ${c.availability.status})`);
  }

  // 2. Test get single card by slug
  console.log("\n2. Testing GET /api/public/registration/cards/exhibitor");
  const singleCardRes = await request({
    hostname: "127.0.0.1",
    port: 4000,
    path: "/api/public/registration/cards/exhibitor",
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });

  if (singleCardRes.status !== 200 || !singleCardRes.body.success) {
    throw new Error(`Failed to get card details: ${JSON.stringify(singleCardRes.body)}`);
  }
  const exhibitorCard = singleCardRes.body.data;
  console.log(`✓ Card title: "${exhibitorCard.title}", Form: "${exhibitorCard.form.title}" (Version: ${exhibitorCard.form.version_number})`);
  console.log(`✓ Sections count: ${exhibitorCard.form.schema.sections.length}`);

  // 3. Test validation error when required field is missing
  console.log("\n3. Testing POST /api/public/registration/submit with missing required fields");
  const invalidSubRes = await request(
    {
      hostname: "127.0.0.1",
      port: 4000,
      path: "/api/public/registration/submit",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    {
      card_id: exhibitorCard.id,
      values: {
        applicant_type: "Company",
        // missing company_name, email, phone, etc.
      },
    }
  );

  if (invalidSubRes.status === 422 && !invalidSubRes.body.success) {
    console.log("✓ Correctly rejected with 422 Unprocessable Entity! Errors:");
    console.log(" ", Object.keys(invalidSubRes.body.errors));
  } else {
    throw new Error(`Expected 422 validation failure but got ${invalidSubRes.status}: ${JSON.stringify(invalidSubRes.body)}`);
  }

  // 4. Test validation error with unknown injected field
  console.log("\n4. Testing POST /api/public/registration/submit with arbitrary injected field");
  const injectedRes = await request(
    {
      hostname: "127.0.0.1",
      port: 4000,
      path: "/api/public/registration/submit",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    {
      card_id: exhibitorCard.id,
      values: {
        applicant_type: "Company",
        company_name: "Test Mining PLC",
        unknown_hacker_key: "should_be_rejected",
      },
    }
  );

  if (injectedRes.status === 422 && injectedRes.body.errors?.unknown_hacker_key) {
    console.log("✓ Correctly rejected unknown field injection:", injectedRes.body.errors.unknown_hacker_key);
  } else {
    throw new Error(`Expected rejection of unknown field but got ${injectedRes.status}`);
  }

  // 5. Test valid registration submission
  console.log("\n5. Testing valid submission for Exhibitor Registration");
  const validSubRes = await request(
    {
      hostname: "127.0.0.1",
      port: 4000,
      path: "/api/public/registration/submit",
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
    {
      card_id: exhibitorCard.id,
      values: {
        applicant_type: "Company",
        company_name: "Abyssinia Gold Exploration Corp",
        company_registration_number: "CR-ET-2025-0101",
        industry_sector: "Mining",
        company_website: "https://abyssiniagold.example.com",
        contact_person: "Dr. Almaz Bekele",
        job_title: "Chief Exploration Officer",
        email: "almaz@abyssiniagold.example.com",
        phone: "+251911223344",
        country: "Ethiopia",
        city: "Addis Ababa",
        exhibit_description: "Displaying gold geological surveys, drill core specimens, and mineral processing telemetry solutions.",
        booth_type: "Shell-18sqm",
        has_supporting_documents: false,
        terms_agreed: true,
      },
    }
  );

  if (validSubRes.status !== 201 || !validSubRes.body.success) {
    throw new Error(`Valid submission failed: ${JSON.stringify(validSubRes.body)}`);
  }
  const submitted = validSubRes.body.data;
  console.log("✓ Registration successfully created!");
  console.log(`  Reference Number: ${submitted.reference_number}`);
  console.log(`  Status: ${submitted.status}`);
  console.log(`  Applicant: ${submitted.applicant_name} (${submitted.applicant_email})`);

  console.log("\n=== ALL INITIAL ENDPOINT TESTS PASSED SUCCESSFULLY! ===");
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});

