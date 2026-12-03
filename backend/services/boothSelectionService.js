"use strict";

/**
 * Booth selection by exhibitors.
 *
 * Flow:
 *  - Exhibitor picks a booth on the registration form ("booth" field) → holdBooth(): slot AVAILABLE → RESERVED,
 *    registration.requested_slot_id is set.
 *  - Admin approves the registration → allocateToRegistration(): slot → ALLOCATED, allocation + exhibitor profile created.
 *  - Admin rejects / cancels → releaseHold(): slot RESERVED → AVAILABLE.
 *
 * allocateToRegistration() is also used by the admin "allocate slot" action, so both paths behave the same.
 */

const {
  Event,
  ExhibitionSlot,
  ExhibitionArea,
  CompanyExhibitionAllocation,
  CompanyExhibitionProfile,
  Registration,
  RegistrationCard,
  RegistrationForm,
  RegistrationFormVersion,
} = require("../models");
const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

class BoothSelectionError extends Error {
  constructor(message, status = 409) {
    super(message);
    this.status = status;
  }
}

/** Find the slot a form value points at: a slot id, or a booth code in the current published event. */
async function findSlotForValue(value, { transaction, lock } = {}) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  const lockOpt = lock && transaction ? { lock: transaction.LOCK.UPDATE } : {};

  if (UUID_RE.test(raw)) {
    return ExhibitionSlot.findByPk(raw, { transaction, ...lockOpt });
  }
  const event = await Event.findOne({
    where: { status: "PUBLISHED" },
    order: [["created_at", "DESC"]],
    transaction,
  });
  return ExhibitionSlot.findOne({
    where: {
      slot_code: { [Op.iLike]: raw },
      ...(event ? { event_id: event.event_id } : {}),
    },
    transaction,
    ...lockOpt,
  });
}

/** Hold the selected booth for a new registration. Throws BoothSelectionError if it is no longer free. */
async function holdBooth({ value, registration, transaction }) {
  const slot = await findSlotForValue(value, { transaction, lock: true });
  if (!slot) {
    throw new BoothSelectionError("The selected booth no longer exists. Please choose another booth.", 422);
  }
  if (slot.status !== "AVAILABLE") {
    throw new BoothSelectionError(
      `Booth ${slot.slot_code} has just been taken by another company. Please choose another booth.`
    );
  }
  await slot.update({ status: "RESERVED", updated_at: new Date() }, { transaction });
  await registration.update({ requested_slot_id: slot.id }, { transaction });

  const area = slot.exhibition_area_id ? await ExhibitionArea.findByPk(slot.exhibition_area_id, { transaction }) : null;
  return { slot, label: [slot.slot_code, area?.name].filter(Boolean).join(" · ") };
}

/**
 * Allocate a slot to a registration and make sure the exhibitor profile exists.
 * The slot must be AVAILABLE, or RESERVED by this same registration.
 * Caller owns the transaction; the slot row is locked here.
 */
async function allocateToRegistration({ slotId, registration, allocatedBy = null, notes = null, transaction }) {
  const slot = await ExhibitionSlot.findByPk(slotId, { transaction, lock: transaction.LOCK.UPDATE });
  if (!slot) throw new BoothSelectionError("Exhibition slot not found", 404);

  const heldByThisRegistration = slot.status === "RESERVED" && registration.requested_slot_id === slot.id;
  if (slot.status !== "AVAILABLE" && !heldByThisRegistration) {
    throw new BoothSelectionError(`Slot ${slot.slot_code} is not available (current status: ${slot.status})`);
  }

  const companyName = registration.applicant_company || registration.applicant_name || "Exhibitor Company";

  const existingAllocation = await CompanyExhibitionAllocation.findOne({
    where: {
      event_id: slot.event_id,
      registration_id: registration.id,
      allocation_status: { [Op.in]: ["ALLOCATED", "CONFIRMED"] },
    },
    transaction,
  });
  if (existingAllocation) {
    throw new BoothSelectionError(`Company "${companyName}" is already allocated to another slot in this event.`);
  }

  const allocationId = uuidv4();
  await CompanyExhibitionAllocation.create(
    {
      id: allocationId,
      event_id: slot.event_id,
      registration_id: registration.id,
      exhibition_slot_id: slot.id,
      company_name: companyName,
      allocation_status: "ALLOCATED",
      allocated_at: new Date(),
      allocated_by: allocatedBy,
      notes,
      created_at: new Date(),
      updated_at: new Date(),
    },
    { transaction }
  );

  await slot.update({ status: "ALLOCATED", updated_at: new Date() }, { transaction });

  const profile = await CompanyExhibitionProfile.findOne({
    where: { event_id: slot.event_id, registration_id: registration.id },
    transaction,
  });
  if (!profile) {
    const companySlug = companyName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    await CompanyExhibitionProfile.create(
      {
        id: uuidv4(),
        event_id: slot.event_id,
        registration_id: registration.id,
        company_name: companyName,
        slug: `${companySlug}-${slot.slot_code.toLowerCase()}`,
        description: `Official exhibitor profile for ${companyName} at MINTeX Expo.`,
        business_category: "Mining & Resources",
        country: "Ethiopia",
        email: registration.applicant_email || null,
        phone: registration.applicant_phone || null,
        publication_status: "APPROVED",
        is_featured: false,
        qr_code_token: uuidv4().substring(0, 8).toUpperCase(),
        created_at: new Date(),
        updated_at: new Date(),
      },
      { transaction }
    );
  }

  return { allocationId, slot, companyName };
}

/** Free the booth a registration is holding (only while it is still RESERVED). */
async function releaseHold({ registration, transaction }) {
  if (!registration.requested_slot_id) return null;
  const slot = await ExhibitionSlot.findByPk(registration.requested_slot_id, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!slot || slot.status !== "RESERVED") return null;
  await slot.update({ status: "AVAILABLE", updated_at: new Date() }, { transaction });
  return slot;
}

/** Map of slot id → the registration holding it, for admin screens. */
async function holdersForSlots(slotIds) {
  if (!slotIds.length) return new Map();
  const regs = await Registration.findAll({
    where: { requested_slot_id: slotIds, status: { [Op.in]: ["SUBMITTED", "UNDER_REVIEW"] } },
    attributes: ["id", "requested_slot_id", "reference_number", "applicant_company", "applicant_name", "status"],
  });
  return new Map(regs.map((r) => [r.requested_slot_id, r]));
}

const schemaHasBoothField = (schema) => {
  if (!schema) return false;
  const fields = [
    ...(Array.isArray(schema.fields) ? schema.fields : []),
    ...(Array.isArray(schema.sections) ? schema.sections.flatMap((sec) => sec.fields || []) : []),
  ];
  return fields.some((f) => f && f.type === "booth");
};

/** The published registration card whose form asks for a booth (where "Select this booth" sends exhibitors). */
async function findBoothBookingCard() {
  const cards = await RegistrationCard.findAll({
    where: { status: "PUBLISHED" },
    include: [
      { model: RegistrationForm, as: "form", include: [{ model: RegistrationFormVersion, as: "currentVersion" }] },
      { model: RegistrationFormVersion, as: "assignedVersion" },
    ],
    order: [["created_at", "ASC"]],
  });
  const card = cards.find((c) => {
    if (c.form && c.form.status !== "ACTIVE") return false;
    const version = c.assignedVersion || c.form?.currentVersion;
    return schemaHasBoothField(version?.schema_definition);
  });
  return card ? { slug: card.slug, title: card.title } : null;
}

module.exports = {
  findBoothBookingCard,
  BoothSelectionError,
  findSlotForValue,
  holdBooth,
  allocateToRegistration,
  releaseHold,
  holdersForSlots,
};
