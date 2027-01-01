"use strict";

const {
  Event,
  EventDay,
  EventProgram,
  ProgramCategory,
  EventVenue,
  Speaker,
  ProgramSpeaker,
  ExhibitionArea,
  ExhibitionSlot,
  CompanyExhibitionAllocation,
  CompanyExhibitionProfile,
  CompanyPromotedProduct,
  CompanyEventActivity,
  Registration,
} = require("../../models");
const { Op } = require("sequelize");
const { findBoothBookingCard } = require("../../services/boothSelectionService");

// Get active published event overview with countdown data & statistics
const getPublicEventOverview = async (req, res) => {
  try {
    const { slug } = req.query;

    let event;
    if (slug) {
      event = await Event.findOne({
        where: { slug, status: "PUBLISHED" },
      });
    }

    if (!event) {
      // Find the latest published event
      event = await Event.findOne({
        where: { status: "PUBLISHED" },
        order: [["created_at", "DESC"]],
      });
    }

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "No published event found",
      });
    }

    // Days count
    const days = await EventDay.findAll({
      where: { event_id: event.event_id, is_active: true },
      order: [["day_number", "ASC"]],
    });

    // Counts
    const speakerCount = await Speaker.count({ where: { status: "ACTIVE" } });
    const exhibitorCount = await CompanyExhibitionProfile.count({
      where: { event_id: event.event_id, publication_status: "APPROVED" },
    });
    const programCount = await EventProgram.count({
      where: { event_id: event.event_id, publication_status: "PUBLISHED" },
    });
    // Approved registrations (all cards) and approved sponsors, for the home page numbers.
    const registeredCount = await Registration.count({ where: { status: "APPROVED" } });
    const sponsorCount = await Registration.count({
      where: { status: "APPROVED", sponsorship_level_id: { [Op.ne]: null } },
    });

    // Construct countdown info
    let targetDateTime = null;
    let endDateTime = null;

    if (event.start_date) {
      const time = event.start_time || "09:00";
      targetDateTime = `${event.start_date}T${time}:00`;
    }
    if (event.end_date) {
      const time = event.end_time || "18:00";
      endDateTime = `${event.end_date}T${time}:00`;
    }

    const data = {
      event: {
        id: event.event_id,
        title: event.title,
        slug: event.slug,
        edition: event.edition,
        short_description: event.short_description,
        description: event.description,
        banner_url: event.banner_url,
        logo_url: event.logo_url,
        venue: event.venue,
        location: event.location,
        address: event.address,
        organizer: event.organizer,
        website: event.website,
        contact_email: event.contact_email,
        contact_phone: event.contact_phone,
        start_date: event.start_date,
        end_date: event.end_date,
        start_time: event.start_time,
        end_time: event.end_time,
        timezone: event.timezone,
        status: event.status,
        is_company_registration_open: event.is_company_registration_open,
        is_sponsorship_open: event.is_sponsorship_open,
        is_visitor_registration_open: event.is_visitor_registration_open,
      },
      countdown: {
        target_datetime: targetDateTime,
        end_datetime: endDateTime,
        timezone: event.timezone,
      },
      days: days.map((d) => ({
        id: d.id,
        day_number: d.day_number,
        date: d.date,
        title: d.title,
        theme: d.theme,
        description: d.description,
      })),
      stats: {
        totalDays: days.length,
        totalSpeakers: speakerCount,
        totalExhibitors: exhibitorCount,
        totalPrograms: programCount,
        totalRegistered: registeredCount,
        totalSponsors: sponsorCount,
      },
    };

    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("Error fetching public event overview:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Get published event days
const getPublicEventDays = async (req, res) => {
  try {
    const { event_id } = req.query;
    let targetEventId = event_id;

    if (!targetEventId) {
      const event = await Event.findOne({ where: { status: "PUBLISHED" }, order: [["created_at", "DESC"]] });
      if (!event) return res.status(404).json({ success: false, message: "No published event found" });
      targetEventId = event.event_id;
    }

    const days = await EventDay.findAll({
      where: { event_id: targetEventId, is_active: true },
      order: [["day_number", "ASC"]],
    });

    return res.status(200).json({ success: true, data: days });
  } catch (error) {
    console.error("Error fetching event days:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Get published daily programs with category, venue, and speakers
const getPublicDailySchedule = async (req, res) => {
  try {
    const { event_id, event_day_id, category_slug, search } = req.query;

    let targetEventId = event_id;
    if (!targetEventId) {
      const event = await Event.findOne({ where: { status: "PUBLISHED" }, order: [["created_at", "DESC"]] });
      if (!event) return res.status(404).json({ success: false, message: "No published event found" });
      targetEventId = event.event_id;
    }

    let whereClause = {
      event_id: targetEventId,
      publication_status: "PUBLISHED",
    };

    if (event_day_id) {
      whereClause.event_day_id = event_day_id;
    }

    if (search) {
      whereClause[Op.or] = [
        { title: { [Op.iLike]: `%${search}%` } },
        { short_description: { [Op.iLike]: `%${search}%` } },
      ];
    }

    let categoryInclude = { model: ProgramCategory, as: "category" };
    if (category_slug && category_slug !== "all") {
      categoryInclude.where = { slug: category_slug };
    }

    const programs = await EventProgram.findAll({
      where: whereClause,
      include: [
        categoryInclude,
        { model: EventVenue, as: "venue" },
        {
          model: Speaker,
          as: "speakers",
          where: { status: "ACTIVE" },
          required: false,
          through: { attributes: ["role", "topic_title"] },
        },
        { model: EventDay, as: "day" },
      ],
      order: [
        ["start_time", "ASC"],
        ["display_order", "ASC"],
      ],
    });

    // Also fetch available categories for filters
    const categories = await ProgramCategory.findAll({
      where: { is_active: true },
      order: [["display_order", "ASC"], ["name", "ASC"]],
    });

    return res.status(200).json({
      success: true,
      data: {
        programs,
        categories,
      },
    });
  } catch (error) {
    console.error("Error fetching public daily schedule:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Get published speakers with their scheduled sessions
const getPublicSpeakers = async (req, res) => {
  try {
    const { category, search, featured_only } = req.query;

    let whereClause = { status: "ACTIVE" };
    if (category && category !== "ALL") whereClause.category = category;
    if (featured_only === "true") whereClause.is_featured = true;

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { organization: { [Op.iLike]: `%${search}%` } },
        { job_title: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const speakers = await Speaker.findAll({
      where: whereClause,
      include: [
        {
          model: EventProgram,
          as: "programs",
          where: { publication_status: "PUBLISHED" },
          required: false,
          include: [
            { model: EventDay, as: "day" },
            { model: EventVenue, as: "venue" },
            { model: ProgramCategory, as: "category" },
          ],
        },
      ],
      order: [
        ["is_featured", "DESC"],
        ["display_order", "ASC"],
        ["name", "ASC"],
      ],
    });

    return res.status(200).json({ success: true, data: speakers });
  } catch (error) {
    console.error("Error fetching public speakers:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Get single speaker by slug
const getPublicSpeakerBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const speaker = await Speaker.findOne({
      where: { slug, status: "ACTIVE" },
      include: [
        {
          model: EventProgram,
          as: "programs",
          where: { publication_status: "PUBLISHED" },
          required: false,
          include: [
            { model: EventDay, as: "day" },
            { model: EventVenue, as: "venue" },
            { model: ProgramCategory, as: "category" },
          ],
        },
      ],
    });

    if (!speaker) {
      return res.status(404).json({ success: false, message: "Speaker not found" });
    }

    return res.status(200).json({ success: true, data: speaker });
  } catch (error) {
    console.error("Error fetching public speaker by slug:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Get published exhibitors with booth slot codes and promoted products
const getPublicExhibitors = async (req, res) => {
  try {
    const { event_id, category, search } = req.query;

    let targetEventId = event_id;
    if (!targetEventId) {
      const event = await Event.findOne({ where: { status: "PUBLISHED" }, order: [["created_at", "DESC"]] });
      if (!event) return res.status(404).json({ success: false, message: "No published event found" });
      targetEventId = event.event_id;
    }

    let whereClause = {
      event_id: targetEventId,
      publication_status: "APPROVED",
    };

    if (category && category !== "ALL") whereClause.business_category = category;

    if (search) {
      whereClause[Op.or] = [
        { company_name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const exhibitors = await CompanyExhibitionProfile.findAll({
      where: whereClause,
      include: [
        {
          model: CompanyPromotedProduct,
          as: "products",
          where: { status: "APPROVED" },
          required: false,
        },
        {
          model: Registration,
          as: "registration",
          include: [
            {
              model: CompanyExhibitionAllocation,
              as: "exhibitionAllocation",
              where: { allocation_status: { [Op.in]: ["ALLOCATED", "CONFIRMED"] } },
              required: false,
              include: [
                {
                  model: ExhibitionSlot,
                  as: "slot",
                  include: [{ model: ExhibitionArea, as: "area" }],
                },
              ],
            },
          ],
        },
      ],
      order: [
        ["is_featured", "DESC"],
        ["company_name", "ASC"],
      ],
    });

    // Format clean exhibitor payload with booth code
    const formatted = exhibitors.map((ex) => {
      const allocation = ex.registration?.exhibitionAllocation;
      const slot = allocation?.slot;
      return {
        id: ex.id,
        company_name: ex.company_name,
        slug: ex.slug,
        description: ex.description,
        logo_url: ex.logo_url,
        cover_image_url: ex.cover_image_url,
        business_category: ex.business_category,
        country: ex.country,
        website: ex.website,
        is_featured: ex.is_featured,
        booth: slot
          ? {
              slot_code: slot.slot_code,
              slot_name: slot.slot_name,
              area_name: slot.area?.name || "Main Pavilion",
              dimensions: slot.dimensions,
              floor: slot.area?.floor || "Ground Floor",
            }
          : null,
        products_count: ex.products ? ex.products.length : 0,
        products_sample: ex.products ? ex.products.slice(0, 3) : [],
      };
    });

    return res.status(200).json({ success: true, data: formatted });
  } catch (error) {
    console.error("Error fetching public exhibitors:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Get single exhibitor by slug with full showcase: booth, products, scheduled activities
const getPublicExhibitorBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const exhibitor = await CompanyExhibitionProfile.findOne({
      where: { slug, publication_status: "APPROVED" },
      include: [
        {
          model: CompanyPromotedProduct,
          as: "products",
          where: { status: "APPROVED" },
          required: false,
          order: [["display_order", "ASC"]],
        },
        {
          model: CompanyEventActivity,
          as: "activities",
          include: [{ model: EventDay, as: "day" }],
          order: [["start_time", "ASC"]],
        },
        {
          model: Registration,
          as: "registration",
          include: [
            {
              model: CompanyExhibitionAllocation,
              as: "exhibitionAllocation",
              where: { allocation_status: { [Op.in]: ["ALLOCATED", "CONFIRMED"] } },
              required: false,
              include: [
                {
                  model: ExhibitionSlot,
                  as: "slot",
                  include: [{ model: ExhibitionArea, as: "area" }],
                },
              ],
            },
          ],
        },
      ],
    });

    if (!exhibitor) {
      return res.status(404).json({ success: false, message: "Exhibitor not found" });
    }

    const allocation = exhibitor.registration?.exhibitionAllocation;
    const slot = allocation?.slot;

    const data = {
      id: exhibitor.id,
      company_name: exhibitor.company_name,
      slug: exhibitor.slug,
      description: exhibitor.description,
      logo_url: exhibitor.logo_url,
      cover_image_url: exhibitor.cover_image_url,
      business_category: exhibitor.business_category,
      country: exhibitor.country,
      website: exhibitor.website,
      email: exhibitor.email,
      phone: exhibitor.phone,
      social_links: exhibitor.social_links || {},
      qr_code_token: exhibitor.qr_code_token,
      is_featured: exhibitor.is_featured,
      booth: slot
        ? {
            slot_code: slot.slot_code,
            slot_name: slot.slot_name,
            area_name: slot.area?.name || "Main Pavilion",
            dimensions: slot.dimensions,
            area_sqm: slot.area_sqm,
            floor: slot.area?.floor || "Ground Floor",
            slot_type: slot.slot_type,
          }
        : null,
      products: exhibitor.products || [],
      activities: (exhibitor.activities || []).map((act) => ({
        id: act.id,
        title: act.title,
        activity_type: act.activity_type,
        description: act.description,
        start_time: act.start_time,
        end_time: act.end_time,
        location: act.location,
        day: act.day ? { id: act.day.id, day_number: act.day.day_number, date: act.day.date, title: act.day.title } : null,
      })),
    };

    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("Error fetching public exhibitor by slug:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Get interactive public exhibition floor plan and booth map
const getPublicFloorPlan = async (req, res) => {
  try {
    const { slug, event_id } = req.query;

    let event;
    if (event_id) {
      event = await Event.findByPk(event_id);
    } else if (slug) {
      event = await Event.findOne({ where: { slug, status: "PUBLISHED" } });
    } else {
      event = await Event.findOne({
        where: { status: "PUBLISHED" },
        order: [["created_at", "DESC"]],
      });
    }

    if (!event) {
      return res.status(404).json({ success: false, message: "Published event not found" });
    }

    const areas = await ExhibitionArea.findAll({
      where: { event_id: event.event_id, status: "ACTIVE" },
      order: [
        ["display_order", "ASC"],
        ["name", "ASC"],
      ],
      include: [
        {
          model: ExhibitionSlot,
          as: "slots",
          where: { status: { [Op.notIn]: ["UNAVAILABLE"] } },
          required: false,
          include: [
            {
              model: CompanyExhibitionAllocation,
              as: "allocation",
              where: { allocation_status: { [Op.in]: ["ALLOCATED", "CONFIRMED"] } },
              required: false,
              include: [
                {
                  model: Registration,
                  as: "registration",
                  attributes: ["id", "applicant_company", "applicant_name"],
                },
              ],
            },
          ],
        },
      ],
    });

    // Company profiles are loaded separately: nesting them four levels deep produces column
    // aliases longer than Postgres' 63-character limit, which silently drops fields.
    const registrationIds = areas
      .flatMap((area) => area.slots || [])
      .map((slot) => slot.allocation?.registration_id)
      .filter(Boolean);
    const profiles = registrationIds.length
      ? await CompanyExhibitionProfile.findAll({
          where: { registration_id: registrationIds, publication_status: "APPROVED" },
          attributes: ["id", "registration_id", "company_name", "slug", "logo_url", "business_category", "description", "country"],
          include: [
            {
              model: CompanyPromotedProduct,
              as: "products",
              where: { status: "APPROVED" },
              required: false,
              attributes: ["id", "name", "description", "images"],
            },
          ],
        })
      : [];
    const profileByRegistration = new Map(profiles.map((p) => [p.registration_id, p]));

    const floorPlanData = areas.map((area) => {
      const slots = (area.slots || []).map((slot) => {
        const alloc = slot.allocation;
        const reg = alloc?.registration;
        const profile = alloc ? profileByRegistration.get(alloc.registration_id) : undefined;

        return {
          id: slot.id,
          slot_code: slot.slot_code,
          slot_name: slot.slot_name,
          dimensions: slot.dimensions,
          area_sqm: slot.area_sqm,
          status: slot.status, // AVAILABLE, ALLOCATED, RESERVED, OCCUPIED
          slot_type: slot.slot_type,
          grid_x: slot.grid_x,
          grid_y: slot.grid_y,
          width: slot.width,
          height: slot.height,
          price_amount: slot.status === "AVAILABLE" ? slot.price : null,
          currency: slot.currency,
          company: ["ALLOCATED", "OCCUPIED"].includes(slot.status) && (profile || reg)
            ? {
                company_name: profile?.company_name || reg?.applicant_company,
                slug: profile?.slug,
                logo_url: profile?.logo_url,
                business_category: profile?.business_category,
                description: profile?.description,
                country: profile?.country,
                featured_products: (profile?.products || []).slice(0, 3),
              }
            : null,
        };
      });

      return {
        id: area.id,
        name: area.name,
        code: area.code,
        floor: area.floor,
        description: area.description,
        total_slots: slots.length,
        available_slots: slots.filter((s) => s.status === "AVAILABLE").length,
        allocated_slots: slots.filter((s) => s.status === "ALLOCATED").length,
        slots,
      };
    });

    const facilities = [
      { id: "fac-1", name: "Main Entrance & Security Check", type: "ENTRANCE", floor: "Ground Floor" },
      { id: "fac-2", name: "VIP & Speaker Lounge", type: "LOUNGE", floor: "1st Floor" },
      { id: "fac-3", name: "B2B Matchmaking Hub", type: "BUSINESS_CENTRE", floor: "Ground Floor, Hall B" },
      { id: "fac-4", name: "Media & Press Room", type: "MEDIA", floor: "Ground Floor" },
      { id: "fac-5", name: "Food Court & Networking Terrace", type: "CAFETERIA", floor: "Courtyard" },
    ];

    return res.status(200).json({
      success: true,
      data: {
        event: {
          id: event.event_id,
          title: event.title,
          edition: event.edition,
          venue: event.venue,
        },
        areas: floorPlanData,
        facilities,
        // Registration card with a "Booth" field; null when booth selection is not open
        booking_card: await findBoothBookingCard(),
      },
    });
  } catch (error) {
    console.error("Error fetching public floor plan:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getPublicEventOverview,
  getPublicEventDays,
  getPublicDailySchedule,
  getPublicSpeakers,
  getPublicSpeakerBySlug,
  getPublicExhibitors,
  getPublicExhibitorBySlug,
  getPublicFloorPlan,
};

