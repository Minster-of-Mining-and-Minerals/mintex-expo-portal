const { Event, EventSchedule, User, Structure, sequelize } = require("../../models");
const { v4: uuidv4, validate: isUuid } = require("uuid");
const { Op } = require("sequelize");

// Create a new event
const createEvent = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { title, description, structure_id } = req.body;
        const created_by = req.user?.user_id;
        const user_structure_id = req.user?.structure_id;

        if (!created_by) {
            await t.rollback();
            return res.status(401).json({
                success: false,
                message: "Unauthorized: User not identified",
            });
        }

        // Determine which structure this event belongs to
        // If the user has a structure, they MUST create events for that structure
        const targetStructureId = user_structure_id || structure_id;

        if (!targetStructureId) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Structure ID is required",
            });
        }

        // Validate structure exists
        const structure = await Structure.findByPk(targetStructureId, { transaction: t });
        if (!structure) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Structure not found",
            });
        }

        const event = await Event.create(
            {
                event_id: uuidv4(),
                title,
                description,
                structure_id: targetStructureId,
                created_by,
                is_active: true,
                created_at: new Date(),
                updated_at: new Date(),
            },
            { transaction: t }
        );

        await t.commit();

        return res.status(201).json({
            success: true,
            message: "Event created successfully",
            data: event,
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Error creating event:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create event",
            error: error.message,
        });
    }
};

// Get all events with filters
const getEvents = async (req, res) => {
    try {
        const { structure_id, is_active, search } = req.query;
        const whereClause = {};
        const targetStructureId = structure_id || req.user?.structure_id;

        if (targetStructureId) {
            // Fetch all descendant IDs
            const allStructures = await Structure.findAll({ attributes: ["structure_id", "parent_id"] });
            
            const getDescendants = (parentId, list) => {
                let results = [parentId];
                list.forEach(s => {
                    if (s.parent_id === parentId) {
                        results = results.concat(getDescendants(s.structure_id, list));
                    }
                });
                return results;
            };
            
            const structureIds = getDescendants(targetStructureId, allStructures);
            whereClause.structure_id = { [Op.in]: structureIds };
        }
        if (is_active !== undefined) whereClause.is_active = is_active === "true";

        if (search) {
            whereClause[Op.or] = [
                { title: { [Op.like]: `%${search}%` } },
                { description: { [Op.like]: `%${search}%` } },
            ];
        }

        const events = await Event.findAll({
            where: whereClause,
            include: [
                {
                    model: User,
                    as: "creator",
                    attributes: ["user_id", "full_name", "email"],
                },
                {
                    model: Structure,
                    as: "structure",
                    attributes: ["structure_id", "name"],
                },
            ],
            order: [["created_at", "DESC"]],
        });

        return res.status(200).json({
            success: true,
            message: "Events fetched successfully",
            data: events,
        });
    } catch (error) {
        console.error("Error fetching events:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch events",
            error: error.message,
        });
    }
};

// Get event by ID
const getEventById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isUuid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID format",
            });
        }

        const event = await Event.findByPk(id, {
            include: [
                {
                    model: User,
                    as: "creator",
                    attributes: ["user_id", "full_name", "email"],
                },
                {
                    model: Structure,
                    as: "structure",
                    attributes: ["structure_id", "name"],
                },
                {
                    model: EventSchedule,
                    as: "schedules",
                },
            ],
        });

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Event fetched successfully",
            data: event,
        });
    } catch (error) {
        console.error("Error fetching event:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch event",
            error: error.message,
        });
    }
};

// Update event
const updateEvent = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { id } = req.params;
        const { title, description, is_active, structure_id } = req.body;

        if (!isUuid(id)) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Invalid event ID format",
            });
        }

        const event = await Event.findByPk(id, { transaction: t });
        if (!event) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        if (!isUuid(structure_id)) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Invalid structure ID format",
            });
        }

        const structure = await Structure.findByPk(structure_id, { transaction: t });
        if (!structure) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Structure not found",
            });
        }

        await event.update(
            {
                title: title ?? event.title,
                description: description ?? event.description,
                is_active: is_active ?? event.is_active,
                structure_id: structure_id ?? event.structure_id,
                updated_at: new Date(),
            },
            { transaction: t }
        );

        await t.commit();

        return res.status(200).json({
            success: true,
            message: "Event updated successfully",
            data: event,
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Error updating event:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update event",
            error: error.message,
        });
    }
};

// Delete/Deactivate event
const deleteEvent = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { id } = req.params;

        if (!isUuid(id)) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Invalid event ID format",
            });
        }

        const event = await Event.findByPk(id, { transaction: t });
        if (!event) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        // Soft delete - deactivate
        await event.update(
            { is_active: false, updated_at: new Date() },
            { transaction: t }
        );

        await t.commit();

        return res.status(200).json({
            success: true,
            message: "Event deactivated successfully",
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Error deleting event:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to deactivate event",
            error: error.message,
        });
    }
};

// Toggle event active status
const toggleEventStatus = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { id } = req.params;
        const { is_active } = req.body;

        if (!isUuid(id)) {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "Invalid event ID format",
            });
        }

        if (typeof is_active !== "boolean") {
            await t.rollback();
            return res.status(400).json({
                success: false,
                message: "is_active must be a boolean value",
            });
        }

        const event = await Event.findByPk(id, { transaction: t });
        if (!event) {
            await t.rollback();
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        await event.update(
            { is_active, updated_at: new Date() },
            { transaction: t }
        );

        await t.commit();

        return res.status(200).json({
            success: true,
            message: `Event ${is_active ? "activated" : "deactivated"} successfully`,
            data: { event_id: id, is_active },
        });
    } catch (error) {
        if (!t.finished) await t.rollback();
        console.error("Error toggling event status:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to toggle event status",
            error: error.message,
        });
    }
};

module.exports = {
    createEvent,
    getEvents,
    getEventById,
    updateEvent,
    deleteEvent,
    toggleEventStatus,
};