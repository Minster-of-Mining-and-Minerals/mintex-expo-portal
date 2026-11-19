"use strict";

const {
  Event,
  EventDay,
  ProgramCategory,
  EventVenue,
  Speaker,
  EventProgram,
  ProgramSpeaker,
  ExhibitionArea,
  ExhibitionSlot,
  CompanyExhibitionProfile,
  CompanyPromotedProduct,
  CompanyEventActivity,
  User,
  sequelize,
} = require("../models");
const { v4: uuidv4 } = require("uuid");

async function seedEventManagementData() {
  console.log("Seeding comprehensive Event Management data...");

  // 1. Find or verify admin user
  const adminUser = await User.findOne({
    where: { email: "admin@mintex.et" },
  }) || await User.findOne();

  const creatorId = adminUser ? adminUser.user_id : "00000000-0000-4000-8000-000000000001";

  // 2. Program Categories
  const categoriesData = [
    { name: "Opening Ceremony", slug: "opening-ceremony", icon: "Sparkles", color_code: "#D4AF37", display_order: 1 },
    { name: "Keynote Speech", slug: "keynote-speech", icon: "Mic", color_code: "#B88F14", display_order: 2 },
    { name: "Panel Discussion", slug: "panel-discussion", icon: "Users", color_code: "#3B82F6", display_order: 3 },
    { name: "B2B Meetings", slug: "b2b-meetings", icon: "Briefcase", color_code: "#10B981", display_order: 4 },
    { name: "Product Presentation", slug: "product-presentation", icon: "Package", color_code: "#8B5CF6", display_order: 5 },
    { name: "Mining Tech Workshop", slug: "mining-tech-workshop", icon: "Cpu", color_code: "#F59E0B", display_order: 6 },
    { name: "Investor Meetings", slug: "investor-meetings", icon: "TrendingUp", color_code: "#06B6D4", display_order: 7 },
    { name: "Exhibition", slug: "exhibition", icon: "Building2", color_code: "#6366F1", display_order: 8 },
    { name: "Closing Ceremony", slug: "closing-ceremony", icon: "Award", color_code: "#EF4444", display_order: 9 },
  ];

  const categoryMap = {};
  for (const cat of categoriesData) {
    let [record] = await ProgramCategory.findOrCreate({
      where: { slug: cat.slug },
      defaults: {
        id: uuidv4(),
        ...cat,
        description: `${cat.name} sessions and events at MINTeX Expo`,
        is_active: true,
      },
    });
    categoryMap[cat.slug] = record.id;
  }
  console.log(`✓ Program categories ready (${Object.keys(categoryMap).length} categories).`);

  // 3. Create or find MINTeX Expo 2026 Event Edition
  let expoEvent = await Event.findOne({
    where: { slug: "mintex-expo-2026" },
  });

  const eventId = expoEvent ? expoEvent.event_id : uuidv4();

  if (!expoEvent) {
    expoEvent = await Event.create({
      event_id: eventId,
      title: "MINTeX EXPO 2026 – Global Mining & Technology Summit",
      slug: "mintex-expo-2026",
      edition: "2026",
      short_description: "The premier mining, mineral technology, and investment exhibition in East Africa.",
      description: "MINTeX Expo 2026 brings together global mining leaders, technology innovators, government ministers, and institutional investors to shape the future of African mineral exploration and sustainable processing.",
      banner_url: "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=1600&q=80",
      logo_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80",
      venue: "Millennium Hall, Addis Ababa",
      location: "Addis Ababa, Ethiopia",
      address: "Bole Sub-City, Millennium Exhibition Center, Addis Ababa",
      contact_email: "expo@mintex.et",
      contact_phone: "+251 11 551 8200",
      organizer: "Ministry of Mines of Ethiopia",
      website: "https://mintex.et",
      start_date: "2026-12-10",
      end_date: "2026-12-15",
      start_time: "09:00",
      end_time: "18:00",
      timezone: "Africa/Addis_Ababa",
      status: "PUBLISHED",
      is_company_registration_open: true,
      is_sponsorship_open: true,
      is_visitor_registration_open: true,
      is_active: true,
      created_by: creatorId,
    });
    console.log("✓ Created MINTeX EXPO 2026 event.");
  } else {
    await expoEvent.update({
      start_date: "2026-12-10",
      end_date: "2026-12-15",
      start_time: "09:00",
      end_time: "18:00",
      status: "PUBLISHED",
      is_active: true,
      venue: "Millennium Hall, Addis Ababa",
      location: "Addis Ababa, Ethiopia",
    });
    console.log("✓ Verified MINTeX EXPO 2026 event.");
  }

  // 4. Generate the 6 Event Days
  const daysMeta = [
    { num: 1, date: "2026-12-10", title: "Day 1 – Dec 10: Official Opening & Investment Summit", theme: "Policy, Legal Frameworks & Strategic Foreign Direct Investment" },
    { num: 2, date: "2026-12-11", title: "Day 2 – Dec 11: Critical Minerals & Technology Day", theme: "Exploration Tech, Battery Minerals, Lithium & Rare Earth Innovations" },
    { num: 3, date: "2026-12-12", title: "Day 3 – Dec 12: B2B Deal-Making & Matchmaking", theme: "Joint Ventures, Supplier Integration & Heavy Machinery Showcases" },
    { num: 4, date: "2026-12-13", title: "Day 4 – Dec 13: Sustainable & Green Mining Forum", theme: "ESG Standards, Clean Processing & Tailings Management" },
    { num: 5, date: "2026-12-14", title: "Day 5 – Dec 14: Artisanal & Small-Scale Mining (ASM)", theme: "Formalization, Value Addition & Gold Supply Chain Transparency" },
    { num: 6, date: "2026-12-15", title: "Day 6 – Dec 15: Mining Awards & Future Outlook", theme: "Closing Ceremonies, Commercial Agreement Signing & Grand Reception" },
  ];

  const dayMap = {};
  for (const d of daysMeta) {
    let day = await EventDay.findOne({
      where: { event_id: eventId, day_number: d.num },
    });
    if (!day) {
      day = await EventDay.create({
        id: uuidv4(),
        event_id: eventId,
        day_number: d.num,
        date: d.date,
        title: d.title,
        theme: d.theme,
        description: `Full day of programs and industry showcases focusing on ${d.theme}.`,
        is_active: true,
      });
    } else {
      await day.update({ title: d.title, theme: d.theme, date: d.date });
    }
    dayMap[d.num] = day.id;
  }
  console.log(`✓ 6 Event Days generated for MINTeX Expo 2026.`);

  // 5. Venues / Halls
  const venuesData = [
    { name: "Main Plenary Auditorium", code: "PLENARY", floor: "Ground Floor", capacity: 2500, description: "Main auditorium for keynote addresses, ministerial panels, and opening/closing ceremonies." },
    { name: "Business & B2B Hall", code: "B2B-HALL", floor: "1st Floor", capacity: 400, description: "Dedicated private matchmaking and commercial deal negotiation lounges." },
    { name: "Innovation & Tech Stage", code: "TECH-STAGE", floor: "Ground Floor Pavilion", capacity: 600, description: "State-of-the-art stage for technology demonstrations and product launches." },
    { name: "Exhibition Hall A", code: "HALL-A", floor: "Pavilion A", capacity: 3000, description: "Primary indoor exhibition pavilion housing heavy equipment and tech booths." },
  ];

  const venueMap = {};
  for (const v of venuesData) {
    let venue = await EventVenue.findOne({
      where: { event_id: eventId, code: v.code },
    });
    if (!venue) {
      venue = await EventVenue.create({
        id: uuidv4(),
        event_id: eventId,
        ...v,
        is_active: true,
      });
    }
    venueMap[v.code] = venue.id;
  }
  console.log(`✓ Event Venues configured (${Object.keys(venueMap).length} venues).`);

  // 6. Speakers
  const speakersData = [
    {
      name: "Dr. Almaz Tadesse",
      slug: "dr-almaz-tadesse",
      job_title: "State Minister of Mining",
      organization: "Ministry of Mines of Ethiopia",
      category: "Keynote Speaker",
      biography: "Leading authority on East African mineral endowment, mineral cadastre reforms, and sustainable resource extraction frameworks.",
      country: "Ethiopia",
      photo_url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80",
      expertise_areas: ["Mineral Policy", "Resource Governance", "Geological Exploration"],
      is_featured: true,
      display_order: 1,
    },
    {
      name: "Mr. Samuel Bekele",
      slug: "mr-samuel-bekele",
      job_title: "CEO & Managing Director",
      organization: "EthioMining Global Resources",
      category: "Industry Expert",
      biography: "Over 25 years of international mining investment and operational management across gold, tantalum, and lithium extraction projects.",
      country: "Ethiopia",
      photo_url: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=600&q=80",
      expertise_areas: ["Mining Finance", "Operations Management", "Joint Ventures"],
      is_featured: true,
      display_order: 2,
    },
    {
      name: "Prof. John Smith",
      slug: "prof-john-smith",
      job_title: "Director of Critical Minerals",
      organization: "Global Geoscience Institute",
      category: "Keynote Speaker",
      biography: "Renowned researcher on battery metals supply chains, green refining methodologies, and geological mapping technologies.",
      country: "United Kingdom",
      photo_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80",
      expertise_areas: ["Critical Minerals", "Clean Energy Transition", "Remote Sensing"],
      is_featured: true,
      display_order: 3,
    },
    {
      name: "Ms. Abeba Tesfaye",
      slug: "ms-abeba-tesfaye",
      job_title: "VP of Sustainability & ESG",
      organization: "African Mineral Development Fund",
      category: "Panelist",
      biography: "Pioneering leader in responsible mining compliance, community benefit agreements, and clean water preservation.",
      country: "Ethiopia",
      photo_url: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=600&q=80",
      expertise_areas: ["ESG Compliance", "Community Development", "Environmental Auditing"],
      is_featured: false,
      display_order: 4,
    },
  ];

  const speakerMap = {};
  for (const spk of speakersData) {
    let speaker = await Speaker.findOne({ where: { slug: spk.slug } });
    if (!speaker) {
      speaker = await Speaker.create({
        id: uuidv4(),
        ...spk,
        status: "ACTIVE",
      });
    } else {
      await speaker.update(spk);
    }
    speakerMap[spk.slug] = speaker.id;
  }
  console.log(`✓ Speakers seeded (${Object.keys(speakerMap).length} speakers).`);

  // 7. Daily Programs (including simultaneous sessions in different venues)
  const programsData = [
    {
      day_number: 1,
      title: "Grand Opening Ceremony & Ministerial Plenary",
      start_time: "09:00",
      end_time: "10:30",
      venue_code: "PLENARY",
      category_slug: "opening-ceremony",
      short_description: "Inaugural keynote speeches by government dignitaries and global summit partners.",
      speakers: [{ slug: "dr-almaz-tadesse", role: "Keynote Speaker" }],
    },
    {
      day_number: 1,
      title: "High-Level Ministerial Roundtable on Mining Policies",
      start_time: "11:00",
      end_time: "12:30",
      venue_code: "PLENARY",
      category_slug: "panel-discussion",
      short_description: "Discussion on streamlined licensing, tax incentives, and regional cadastre digitization.",
      speakers: [
        { slug: "dr-almaz-tadesse", role: "Moderator" },
        { slug: "prof-john-smith", role: "Panelist" },
      ],
    },
    {
      day_number: 1,
      title: "Commercial B2B Matchmaking & Private Delegations",
      start_time: "11:00",
      end_time: "13:00",
      venue_code: "B2B-HALL",
      category_slug: "b2b-meetings",
      short_description: "Pre-arranged 1-on-1 business meetings between international investors and licensed mining concession holders.",
      speakers: [{ slug: "mr-samuel-bekele", role: "Presenter" }],
    },
    {
      day_number: 2,
      title: "Critical Minerals & Battery Technology Keynote",
      start_time: "09:30",
      end_time: "11:00",
      venue_code: "PLENARY",
      category_slug: "keynote-speech",
      short_description: "Global trends in lithium, nickel, cobalt, and rare earth supply chains.",
      speakers: [{ slug: "prof-john-smith", role: "Keynote Speaker" }],
    },
    {
      day_number: 2,
      title: "Autonomous Drilling Equipment Live Demo",
      start_time: "14:00",
      end_time: "15:30",
      venue_code: "TECH-STAGE",
      category_slug: "product-presentation",
      short_description: "Hands-on technical showcase of AI-guided mineral core drilling rigs.",
      speakers: [],
    },
    {
      day_number: 4,
      title: "ESG Standards & Community Water Stewardship Panel",
      start_time: "10:00",
      end_time: "11:30",
      venue_code: "PLENARY",
      category_slug: "panel-discussion",
      short_description: "Best practices for zero-discharge tailings facilities and green processing.",
      speakers: [{ slug: "ms-abeba-tesfaye", role: "Keynote Speaker" }],
    },
  ];

  for (const prog of programsData) {
    const dayId = dayMap[prog.day_number];
    const venueId = venueMap[prog.venue_code];
    const catId = categoryMap[prog.category_slug];

    let program = await EventProgram.findOne({
      where: { event_id: eventId, title: prog.title },
    });

    if (!program) {
      const progId = uuidv4();
      program = await EventProgram.create({
        id: progId,
        event_id: eventId,
        event_day_id: dayId,
        venue_id: venueId,
        category_id: catId,
        title: prog.title,
        short_description: prog.short_description,
        start_time: prog.start_time,
        end_time: prog.end_time,
        publication_status: "PUBLISHED",
      });

      // Link speakers
      for (const spkInfo of prog.speakers) {
        const spkId = speakerMap[spkInfo.slug];
        if (spkId) {
          await ProgramSpeaker.create({
            id: uuidv4(),
            program_id: progId,
            speaker_id: spkId,
            role: spkInfo.role,
          });
        }
      }
    }
  }
  console.log(`✓ Daily programs and simultaneous sessions scheduled.`);

  // 8. Exhibition Areas & Exhibition Slots
  const areasData = [
    { name: "Main Exhibition Pavilion", code: "MAIN-HALL", floor: "Ground Floor", capacity: 150 },
    { name: "Technology & Innovation Zone", code: "TECH-ZONE", floor: "Ground Floor", capacity: 60 },
    { name: "Outdoor Heavy Equipment Area", code: "OUTDOOR", floor: "Outdoor Plaza", capacity: 40 },
  ];

  const areaMap = {};
  for (const a of areasData) {
    let area = await ExhibitionArea.findOne({
      where: { event_id: eventId, code: a.code },
    });
    if (!area) {
      area = await ExhibitionArea.create({
        id: uuidv4(),
        event_id: eventId,
        ...a,
        status: "ACTIVE",
      });
    }
    areaMap[a.code] = area.id;
  }

  // Create standard slots in Main Hall (A-001 through A-015)
  const mainAreaId = areaMap["MAIN-HALL"];
  for (let i = 1; i <= 15; i++) {
    const code = `A-${String(i).padStart(3, "0")}`;
    const existingSlot = await ExhibitionSlot.findOne({
      where: { event_id: eventId, slot_code: code },
    });
    if (!existingSlot) {
      await ExhibitionSlot.create({
        id: uuidv4(),
        event_id: eventId,
        exhibition_area_id: mainAreaId,
        slot_code: code,
        slot_name: `Booth ${code}`,
        dimensions: i <= 5 ? "6m x 3m" : "3m x 3m",
        area_sqm: i <= 5 ? 18.0 : 9.0,
        slot_type: i <= 5 ? "Premium Booth" : "Standard Booth",
        price: i <= 5 ? 250000.0 : 120000.0,
        currency: "ETB",
        status: "AVAILABLE",
        grid_x: ((i - 1) % 5),
        grid_y: Math.floor((i - 1) / 5),
        width: i <= 5 ? 2 : 1,
        height: 1,
      });
    }
  }

  // Create Tech Zone slots (TECH-01 through TECH-08)
  const techAreaId = areaMap["TECH-ZONE"];
  for (let i = 1; i <= 8; i++) {
    const code = `TECH-${String(i).padStart(2, "0")}`;
    const existingSlot = await ExhibitionSlot.findOne({
      where: { event_id: eventId, slot_code: code },
    });
    if (!existingSlot) {
      await ExhibitionSlot.create({
        id: uuidv4(),
        event_id: eventId,
        exhibition_area_id: techAreaId,
        slot_code: code,
        slot_name: `Tech Innovation Pod ${code}`,
        dimensions: "4m x 4m",
        area_sqm: 16.0,
        slot_type: "Premium Booth",
        price: 200000.0,
        currency: "ETB",
        status: "AVAILABLE",
        grid_x: ((i - 1) % 4),
        grid_y: Math.floor((i - 1) / 4),
        width: 1,
        height: 1,
      });
    }
  }
  console.log(`✓ Exhibition areas and slots generated.`);

  console.log("=================================================");
  console.log("EVENT MANAGEMENT INITIAL SEEDING COMPLETED!");
  console.log("=================================================");
}

if (require.main === module) {
  seedEventManagementData()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Seeding failed:", err);
      process.exit(1);
    });
}

module.exports = { seedEventManagementData };

