"use strict";

const {
  SponsorshipLevel,
  SponsorshipBenefit,
  sequelize,
} = require("../models");

async function seedSponsorshipData() {
  const transaction = await sequelize.transaction();
  try {
    const existingCount = await SponsorshipLevel.count({ transaction });
    if (existingCount > 0) {
      console.log(`Sponsorship levels already exist (${existingCount} found). Skipping initial seed.`);
      await transaction.commit();
      return;
    }

    console.log("Seeding initial dynamic sponsorship levels...");

    // 1. Platinum Sponsor
    const platinum = await SponsorshipLevel.create(
      {
        name: "Platinum Sponsor",
        slug: "platinum",
        description: "The ultimate brand visibility package with main-stage keynote placement and VIP access.",
        detailed_description: "Position your organization as a summit headline leader. Includes exclusive stage presence, prime exhibition location, and executive VIP networking.",
        icon: "Crown",
        badge_text: "Top Tier",
        color_scheme: "platinum",
        amount: 5000000.00,
        currency: "ETB",
        payment_terms: "50% deposit upon contract signing; remaining 50% due 30 days prior to the expo opening.",
        deposit_amount: 2500000.00,
        display_order: 1,
        is_featured: true,
        status: "PUBLISHED",
        capacity: 4,
      },
      { transaction }
    );

    await SponsorshipBenefit.bulkCreate(
      [
        {
          sponsorship_level_id: platinum.id,
          title: "Keynote speaking slot in plenary session",
          description: "Deliver a dedicated 20-minute address to ministers, dignitaries, and global mining leaders.",
          icon: "Mic",
          display_order: 1,
        },
        {
          sponsorship_level_id: platinum.id,
          title: "Premium 18sqm exhibition booth at main entrance",
          description: "Prime booth footprint guaranteed at the highest-traffic pavilion walkway.",
          icon: "Building2",
          display_order: 2,
        },
        {
          sponsorship_level_id: platinum.id,
          title: "Prominent main-stage backdrop branding",
          description: "Company logo prominently featured on the summit stage backdrop and screens.",
          icon: "Award",
          display_order: 3,
        },
        {
          sponsorship_level_id: platinum.id,
          title: "VIP Gala Dinner invitation for 5 executives",
          description: "Exclusive reserved table at the Ministerial Opening Gala Dinner.",
          icon: "Users",
          display_order: 4,
        },
        {
          sponsorship_level_id: platinum.id,
          title: "Full-page advertisement in official Summit Guide",
          description: "Full-color placement distributed to all 20,000+ registered attendees.",
          icon: "FileText",
          display_order: 5,
        },
        {
          sponsorship_level_id: platinum.id,
          title: "Logo on delegate badges & event mobile app",
          description: "Constant digital and physical brand exposure throughout the 3-day expo.",
          icon: "Smartphone",
          display_order: 6,
        },
        {
          sponsorship_level_id: platinum.id,
          title: "Dedicated media interview & press coverage",
          description: "Organized press conference and features in summit media broadcasts.",
          icon: "Radio",
          display_order: 7,
        },
      ],
      { transaction }
    );

    // 2. Gold Sponsor
    const gold = await SponsorshipLevel.create(
      {
        name: "Gold Sponsor",
        slug: "gold",
        description: "Prominent positioning, panel participation, and targeted industry reach.",
        detailed_description: "Excellent value package providing substantial brand presence, exhibition space, and targeted executive engagement opportunities.",
        icon: "Award",
        badge_text: "Most Popular",
        color_scheme: "gold",
        amount: 3000000.00,
        currency: "ETB",
        payment_terms: "50% deposit upon contract signing; balance due 20 days prior to event opening.",
        deposit_amount: 1500000.00,
        display_order: 2,
        is_featured: false,
        status: "PUBLISHED",
        capacity: 8,
      },
      { transaction }
    );

    await SponsorshipBenefit.bulkCreate(
      [
        {
          sponsorship_level_id: gold.id,
          title: "Panel discussion speaking slot",
          description: "Participate as a recognized expert in one of the high-level sectoral breakout panels.",
          icon: "Users",
          display_order: 1,
        },
        {
          sponsorship_level_id: gold.id,
          title: "Prime 18sqm exhibition booth",
          description: "Located strategically within the primary exhibition hall.",
          icon: "Building2",
          display_order: 2,
        },
        {
          sponsorship_level_id: gold.id,
          title: "Logo placement on summit banners and portal",
          description: "Recognized as a Gold Sponsor on digital and print collateral.",
          icon: "Globe",
          display_order: 3,
        },
        {
          sponsorship_level_id: gold.id,
          title: "Half-page advertisement in official Summit Guide",
          description: "High-visibility placement in the official summit program.",
          icon: "FileText",
          display_order: 4,
        },
        {
          sponsorship_level_id: gold.id,
          title: "VIP networking access for 3 corporate executives",
          description: "Full credentials for ministerial roundtables and networking lounges.",
          icon: "ShieldCheck",
          display_order: 5,
        },
        {
          sponsorship_level_id: gold.id,
          title: "Branding on event lanyards & registration kiosks",
          description: "Featured on registration displays across all entrance points.",
          icon: "Tag",
          display_order: 6,
        },
      ],
      { transaction }
    );

    // 3. Silver Sponsor
    const silver = await SponsorshipLevel.create(
      {
        name: "Silver Sponsor",
        slug: "silver",
        description: "Targeted promotional exposure and standard exhibition space for growing brands.",
        detailed_description: "Showcase your innovations and meet key buyers and government officials throughout East Africa.",
        icon: "Gem",
        badge_text: "Great Value",
        color_scheme: "silver",
        amount: 1500000.00,
        currency: "ETB",
        payment_terms: "100% advance payment required upon contract confirmation.",
        deposit_amount: 1500000.00,
        display_order: 3,
        is_featured: false,
        status: "PUBLISHED",
        capacity: 12,
      },
      { transaction }
    );

    await SponsorshipBenefit.bulkCreate(
      [
        {
          sponsorship_level_id: silver.id,
          title: "Standard 9sqm exhibition booth",
          description: "Equipped shell scheme booth including table, chairs, and fascia name board.",
          icon: "Building2",
          display_order: 1,
        },
        {
          sponsorship_level_id: silver.id,
          title: "Logo on summit website & hall displays",
          description: "Official Silver Partner recognition across all digital platforms.",
          icon: "Globe",
          display_order: 2,
        },
        {
          sponsorship_level_id: silver.id,
          title: "Quarter-page advert in official Summit Guide",
          description: "Profile your products and contact info directly in the handbook.",
          icon: "FileText",
          display_order: 3,
        },
        {
          sponsorship_level_id: silver.id,
          title: "VIP networking passes for 2 delegates",
          description: "Access to business matchmaking lounges and conference halls.",
          icon: "UsersRound",
          display_order: 4,
        },
        {
          sponsorship_level_id: silver.id,
          title: "Brochure inclusion in delegate bags",
          description: "Your promotional flyer placed into every delegate welcome kit.",
          icon: "FileText",
          display_order: 5,
        },
      ],
      { transaction }
    );

    // 4. Bronze Sponsor
    const bronze = await SponsorshipLevel.create(
      {
        name: "Bronze Sponsor",
        slug: "bronze",
        description: "Essential networking and brand visibility across the mining community.",
        detailed_description: "Ideal for suppliers, contractors, and specialized service providers seeking targeted industry presence.",
        icon: "Shield",
        badge_text: "Standard",
        color_scheme: "bronze",
        amount: 750000.00,
        currency: "ETB",
        payment_terms: "Full payment upon registration confirmation.",
        deposit_amount: 750000.00,
        display_order: 4,
        is_featured: false,
        status: "PUBLISHED",
        capacity: 20,
      },
      { transaction }
    );

    await SponsorshipBenefit.bulkCreate(
      [
        {
          sponsorship_level_id: bronze.id,
          title: "Logo placement on summit sponsors banner",
          description: "Included on collective sponsor boards placed in registration and common areas.",
          icon: "Award",
          display_order: 1,
        },
        {
          sponsorship_level_id: bronze.id,
          title: "Social media announcement across official channels",
          description: "Welcome post acknowledging your bronze sponsorship across LinkedIn & X.",
          icon: "Globe",
          display_order: 2,
        },
        {
          sponsorship_level_id: bronze.id,
          title: "Delegate passes for 1 representative",
          description: "Full access badge to all conference sessions and exhibition halls.",
          icon: "User",
          display_order: 3,
        },
        {
          sponsorship_level_id: bronze.id,
          title: "Listing in the official expo directory",
          description: "Company listing with contact details and 50-word description.",
          icon: "FileText",
          display_order: 4,
        },
      ],
      { transaction }
    );

    await transaction.commit();
    console.log("Successfully seeded 4 initial dynamic sponsorship levels (Platinum, Gold, Silver, Bronze)!");
  } catch (error) {
    await transaction.rollback();
    console.error("Failed to seed sponsorship data:", error);
    throw error;
  }
}

if (require.main === module) {
  seedSponsorshipData()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedSponsorshipData };

