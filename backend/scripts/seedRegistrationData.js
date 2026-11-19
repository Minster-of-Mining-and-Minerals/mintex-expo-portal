"use strict";

require("dotenv").config();
const {
  sequelize,
  RegistrationForm,
  RegistrationFormVersion,
  RegistrationCard,
} = require("../models");

async function seedRegistrationData() {
  const transaction = await sequelize.transaction();
  try {
    console.log("Seeding initial Dynamic Registration Forms and Cards...");

    // Check if forms already exist
    const existingForms = await RegistrationForm.count({ transaction });
    if (existingForms > 0) {
      console.log("Registration forms already exist. Skipping seed.");
      await transaction.rollback();
      return;
    }

    // 1. EXHIBITOR REGISTRATION FORM
    const exhibitorSchema = {
      sections: [
        {
          id: "sec_applicant_type",
          title: "Applicant Classification",
          description: "Select whether you are registering as a registered company or an individual entrepreneur.",
          fields: [
            {
              key: "applicant_type",
              label: "Applicant Type",
              type: "radio",
              required: true,
              default_value: "Company",
              width: "full",
              options: [
                { label: "Corporate / Company", value: "Company" },
                { label: "Individual / Sole Trader", value: "Individual" },
              ],
            },
          ],
        },
        {
          id: "sec_company_info",
          title: "Organization Information",
          description: "Details regarding your registered entity or business.",
          conditions: {
            rules: [{ field: "applicant_type", operator: "equals", value: "Company" }],
            logic: "AND",
            action: "SHOW",
          },
          fields: [
            {
              key: "company_name",
              label: "Company / Organization Name",
              type: "text",
              required: true,
              placeholder: "e.g. African Mineral Exploration PLC",
              width: "1/2",
            },
            {
              key: "company_registration_number",
              label: "Commercial Registration / License No.",
              type: "text",
              required: true,
              placeholder: "e.g. CR-ETH-2024-9876",
              width: "1/2",
            },
            {
              key: "industry_sector",
              label: "Primary Industry Sector",
              type: "select",
              required: true,
              width: "1/2",
              options: [
                { label: "Mineral Mining & Extraction", value: "Mining" },
                { label: "Gemstone Processing & Jewelry", value: "Gemstones" },
                { label: "Oil, Gas & Energy Exploration", value: "Energy" },
                { label: "Equipment & Heavy Machinery", value: "Equipment" },
                { label: "Geological Survey & Laboratory Services", value: "Services" },
                { label: "Financial & Investment Advisory", value: "Investment" },
              ],
            },
            {
              key: "company_website",
              label: "Company Website",
              type: "url",
              required: false,
              placeholder: "https://example.com",
              width: "1/2",
            },
          ],
        },
        {
          id: "sec_contact_person",
          title: "Primary Contact Details",
          description: "The primary liaison for official communications and badge issuance.",
          fields: [
            {
              key: "contact_person",
              label: "Full Name of Contact Person",
              type: "full_name",
              required: true,
              placeholder: "Abebe Bikila",
              width: "1/2",
            },
            {
              key: "job_title",
              label: "Job Title / Role",
              type: "text",
              required: true,
              placeholder: "Managing Director",
              width: "1/2",
            },
            {
              key: "email",
              label: "Official Email Address",
              type: "email",
              required: true,
              placeholder: "contact@company.com",
              width: "1/2",
            },
            {
              key: "phone",
              label: "Mobile / WhatsApp Phone Number",
              type: "phone",
              required: true,
              placeholder: "+251 911 234 567",
              width: "1/2",
            },
            {
              key: "country",
              label: "Country of Residence / Operation",
              type: "select",
              required: true,
              default_value: "Ethiopia",
              width: "1/2",
              options: [
                { label: "Ethiopia", value: "Ethiopia" },
                { label: "Kenya", value: "Kenya" },
                { label: "South Africa", value: "South Africa" },
                { label: "Tanzania", value: "Tanzania" },
                { label: "United Arab Emirates", value: "United Arab Emirates" },
                { label: "United Kingdom", value: "United Kingdom" },
                { label: "United States", value: "United States" },
                { label: "China", value: "China" },
                { label: "Canada", value: "Canada" },
                { label: "Australia", value: "Australia" },
                { label: "Other", value: "Other" },
              ],
            },
            {
              key: "city",
              label: "City / Region",
              type: "text",
              required: true,
              placeholder: "Addis Ababa",
              width: "1/2",
            },
          ],
        },
        {
          id: "sec_exhibition_profile",
          title: "Exhibition Profile & Booth Requirements",
          description: "Information about products to showcase and booth space preferences.",
          fields: [
            {
              key: "exhibit_description",
              label: "Brief Description of Exhibits / Innovations",
              type: "textarea",
              required: true,
              placeholder: "Summarize the equipment, mineral samples, or technological solutions you plan to exhibit...",
              width: "full",
            },
            {
              key: "booth_type",
              label: "Preferred Space / Booth Category",
              type: "select",
              required: true,
              width: "1/2",
              options: [
                { label: "Standard Shell Scheme (9 sqm)", value: "Shell-9sqm" },
                { label: "Standard Shell Scheme (18 sqm)", value: "Shell-18sqm" },
                { label: "Raw Space / Custom Build (36+ sqm)", value: "Raw-36sqm" },
                { label: "Outdoor Heavy Machinery Zone", value: "Outdoor" },
              ],
            },
            {
              key: "has_supporting_documents",
              label: "Do you have corporate credentials / licenses to upload now?",
              type: "boolean",
              required: false,
              default_value: false,
              width: "1/2",
            },
            {
              key: "supporting_document",
              label: "Business License or Company Profile (PDF/Doc)",
              type: "document",
              required: false,
              help_text: "Upload your business registration certificate, mineral license, or product catalogue.",
              width: "full",
              conditions: {
                rules: [{ field: "has_supporting_documents", operator: "equals", value: true }],
                logic: "AND",
                action: "SHOW",
              },
            },
            {
              key: "terms_agreed",
              label: "I confirm that all provided information is accurate and agree to Mintex Expo 2025 exhibition rules and safety standards.",
              type: "consent",
              required: true,
              width: "full",
            },
          ],
        },
      ],
    };

    const exhibitorForm = await RegistrationForm.create(
      {
        title: "Exhibitor Registration",
        slug: "exhibitor-registration",
        description: "Official comprehensive registration for domestic and international exhibitors at Mintex Expo 2025.",
        category: "Exhibition",
        status: "ACTIVE",
      },
      { transaction }
    );

    const exhibitorVersion = await RegistrationFormVersion.create(
      {
        form_id: exhibitorForm.id,
        version_number: 1,
        schema_definition: exhibitorSchema,
        changelog: "Initial active version for exhibitors",
        is_active: true,
        published_at: new Date(),
      },
      { transaction }
    );

    await exhibitorForm.update({ current_version_id: exhibitorVersion.id }, { transaction });

    // 2. VISITOR / DELEGATE REGISTRATION FORM
    const delegateSchema = {
      sections: [
        {
          id: "sec_delegate_info",
          title: "Personal Information",
          description: "Please provide your personal and professional background.",
          fields: [
            {
              key: "full_name",
              label: "Full Name",
              type: "text",
              required: true,
              placeholder: "Dr. Sarah Johnson",
              width: "1/2",
            },
            {
              key: "email",
              label: "Email Address",
              type: "email",
              required: true,
              placeholder: "sarah.j@example.com",
              width: "1/2",
            },
            {
              key: "phone",
              label: "Phone Number",
              type: "phone",
              required: true,
              placeholder: "+251 911 000 111",
              width: "1/2",
            },
            {
              key: "company_name",
              label: "Organization / Academic Institution",
              type: "text",
              required: true,
              placeholder: "Ministry / University / Firm",
              width: "1/2",
            },
            {
              key: "job_title",
              label: "Job Title",
              type: "text",
              required: false,
              placeholder: "Senior Geologist",
              width: "1/2",
            },
            {
              key: "interest_area",
              label: "Main Area of Interest",
              type: "select",
              required: true,
              width: "1/2",
              options: [
                { label: "Attending Technical Symposiums", value: "Symposiums" },
                { label: "B2B Investment Matchmaking", value: "B2B" },
                { label: "Sourcing Equipment & Technologies", value: "Procurement" },
                { label: "Gemstone & Mineral Trading", value: "Trading" },
                { label: "General Attendance", value: "General" },
              ],
            },
            {
              key: "consent_badge",
              label: "I agree to receive event communications and generate my digital visitor pass badge.",
              type: "consent",
              required: true,
              width: "full",
            },
          ],
        },
      ],
    };

    const delegateForm = await RegistrationForm.create(
      {
        title: "Visitor & Delegate Registration",
        slug: "visitor-delegate-registration",
        description: "Free registration for industry professionals, government delegates, and trade visitors.",
        category: "Attendance",
        status: "ACTIVE",
      },
      { transaction }
    );

    const delegateVersion = await RegistrationFormVersion.create(
      {
        form_id: delegateForm.id,
        version_number: 1,
        schema_definition: delegateSchema,
        changelog: "Initial active version for delegates and visitors",
        is_active: true,
        published_at: new Date(),
      },
      { transaction }
    );

    await delegateForm.update({ current_version_id: delegateVersion.id }, { transaction });

    // 3. SPONSORSHIP REGISTRATION FORM
    const sponsorSchema = {
      sections: [
        {
          id: "sec_sponsor_details",
          title: "Sponsorship & Partnership Information",
          description: "Elevate your brand presence across East Africa's leading mining summit.",
          fields: [
            {
              key: "company_name",
              label: "Corporate Name",
              type: "text",
              required: true,
              placeholder: "Mining Ventures Global",
              width: "1/2",
            },
            {
              key: "contact_person",
              label: "Primary Representative",
              type: "text",
              required: true,
              placeholder: "Elena Vance",
              width: "1/2",
            },
            {
              key: "email",
              label: "Business Email",
              type: "email",
              required: true,
              placeholder: "sponsor@mvglobal.com",
              width: "1/2",
            },
            {
              key: "phone",
              label: "Direct Phone",
              type: "phone",
              required: true,
              placeholder: "+251 922 333 444",
              width: "1/2",
            },
            {
              key: "sponsorship_tier",
              label: "Desired Sponsorship Category",
              type: "select",
              required: true,
              width: "full",
              options: [
                { label: "Headline Diamond Sponsor ($50,000+)", value: "Diamond" },
                { label: "Platinum Summit Sponsor ($25,000)", value: "Platinum" },
                { label: "Gold Exhibition Sponsor ($15,000)", value: "Gold" },
                { label: "Silver Networking Sponsor ($10,000)", value: "Silver" },
                { label: "Official Media & Gala Partner ($5,000)", value: "Media" },
              ],
            },
            {
              key: "custom_requests",
              label: "Special Branding or Keynote Speaking Requests",
              type: "textarea",
              required: false,
              placeholder: "Note any specific plenary session branding, VIP lounge sponsorship, or collateral insertion requests...",
              width: "full",
            },
            {
              key: "consent",
              label: "I request the sponsorship advisory package and contract terms.",
              type: "consent",
              required: true,
              width: "full",
            },
          ],
        },
      ],
    };

    const sponsorForm = await RegistrationForm.create(
      {
        title: "Sponsorship & Strategic Partnership",
        slug: "sponsorship-partnership",
        description: "Corporate sponsorship packages and exclusive branding partnerships.",
        category: "Sponsorship",
        status: "ACTIVE",
      },
      { transaction }
    );

    const sponsorVersion = await RegistrationFormVersion.create(
      {
        form_id: sponsorForm.id,
        version_number: 1,
        schema_definition: sponsorSchema,
        changelog: "Initial active version for sponsors",
        is_active: true,
        published_at: new Date(),
      },
      { transaction }
    );

    await sponsorForm.update({ current_version_id: sponsorVersion.id }, { transaction });

    // 4. SEED REGISTRATION CARDS (Associated with the forms)
    // Card 1: Exhibitor Registration
    await RegistrationCard.create(
      {
        title: "Exhibitor Registration",
        slug: "exhibitor",
        short_description: "Showcase your minerals, machinery, and innovations to 20,000+ attendees and global investors.",
        detailed_description: "Register your organization to secure prime booth spaces, participate in B2B matchmaking, and feature in the official Mintex 2025 directory.",
        icon: "Building2",
        display_order: 1,
        form_id: exhibitorForm.id,
        assigned_form_version_id: exhibitorVersion.id,
        status: "PUBLISHED",
        badge_text: "Prime Spaces",
      },
      { transaction }
    );

    // Card 2: Delegate Registration (slug: register)
    await RegistrationCard.create(
      {
        title: "Delegate Registration",
        slug: "register",
        short_description: "Be part of Mintex Ethiopia 2025 — Ethiopia’s premier mining, oil, and energy exhibition.",
        detailed_description: "Gain access to keynote forums, exhibition halls, technical symposia, and bilateral networking sessions.",
        icon: "UsersRound",
        display_order: 2,
        form_id: delegateForm.id,
        assigned_form_version_id: delegateVersion.id,
        status: "PUBLISHED",
        badge_text: "General Access",
      },
      { transaction }
    );

    // Card 3: Sponsor Registration (slug: sponsor-registration)
    await RegistrationCard.create(
      {
        title: "Sponsorship Opportunities",
        slug: "sponsor-registration",
        short_description: "Maximize your market visibility and brand leadership at East Africa's flagship mining expo.",
        detailed_description: "Custom sponsorship packages including plenary recognition, VIP matchmaking, and extensive media coverage.",
        icon: "Award",
        display_order: 3,
        form_id: sponsorForm.id,
        assigned_form_version_id: sponsorVersion.id,
        status: "PUBLISHED",
        badge_text: "High Visibility",
      },
      { transaction }
    );

    // Card 4: Space Reservation (slug: reserve) - uses Exhibitor form as an example of form reuse!
    await RegistrationCard.create(
      {
        title: "Exhibition Space Reservation",
        slug: "reserve",
        short_description: "Reserve your exhibition space or conference seat at Mintex Ethiopia 2025 today.",
        detailed_description: "Pre-book shell scheme booths or raw indoor/outdoor exhibition spaces before allocations fill up.",
        icon: "Gem",
        display_order: 4,
        form_id: exhibitorForm.id,
        assigned_form_version_id: exhibitorVersion.id,
        status: "PUBLISHED",
        badge_text: "Early Bird",
      },
      { transaction }
    );

    await transaction.commit();
    console.log("Successfully seeded initial Dynamic Registration forms and cards!");

    // Also run sponsorship seeder
    const { seedSponsorshipData } = require("./seedSponsorshipData");
    await seedSponsorshipData();
  } catch (error) {
    await transaction.rollback();
    console.error("Failed to seed registration data:", error);
    process.exit(1);
  }
}

seedRegistrationData().then(() => process.exit(0));

