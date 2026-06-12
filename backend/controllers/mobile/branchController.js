const { v4: uuidv4, validate: isUuid } = require("uuid");
const { Op } = require("sequelize");
const { Structure, sequelize } = require("../../models");
const { sendMobileError } = require("../../utils/mobile/mobileErrors");
const { formatMobileBranch } = require("../../utils/mobile/formatMobileBranch");
const { isApkEventManager } = require("../../utils/mobile/mobileRoles");
const { getManagerSectorStructureIds } = require("../../utils/mobile/mobileUserSector");

const listBranches = async (req, res) => {
  try {
    const where = {};
    if (isApkEventManager(req.user?.apk_role) && req.user?.structure_id) {
      const sectorIds = await getManagerSectorStructureIds(req.user.structure_id);
      where.structure_id = { [Op.in]: sectorIds };
    }

    const structures = await Structure.findAll({
      where,
      order: [["name", "ASC"]],
    });
    return res.status(200).json(structures.map(formatMobileBranch));
  } catch (error) {
    console.error("Mobile listBranches error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

const getBranch = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isUuid(id)) {
      return sendMobileError(res, 400, "validation_error", "Invalid branch id.");
    }

    const structure = await Structure.findByPk(id);
    if (!structure) {
      return sendMobileError(res, 404, "not_found", "Branch not found.");
    }

    return res.status(200).json(formatMobileBranch(structure));
  } catch (error) {
    console.error("Mobile getBranch error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

const createBranch = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { name, location } = req.body;

    const existing = await Structure.findOne({
      where: { name, parent_id: null },
      transaction: t,
    });
    if (existing) {
      await t.rollback();
      return sendMobileError(
        res,
        409,
        "branch_exists",
        "A branch with this name already exists."
      );
    }

    const structure = await Structure.create(
      {
        structure_id: uuidv4(),
        name,
        location: location ?? "",
        parent_id: null,
        level: 1,
        is_active: true,
      },
      { transaction: t }
    );

    await t.commit();
    return res.status(201).json(formatMobileBranch(structure));
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Mobile createBranch error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

const updateBranch = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    if (!isUuid(id)) {
      await t.rollback();
      return sendMobileError(res, 400, "validation_error", "Invalid branch id.");
    }

    const structure = await Structure.findByPk(id, { transaction: t });
    if (!structure) {
      await t.rollback();
      return sendMobileError(res, 404, "not_found", "Branch not found.");
    }

    const updates = {};
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.location !== undefined) updates.location = req.body.location;
    if (req.body.enabled !== undefined) updates.is_active = Boolean(req.body.enabled);

    await structure.update(updates, { transaction: t });
    await t.commit();

    return res.status(200).json(formatMobileBranch(structure));
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Mobile updateBranch error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

const deleteBranch = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    if (!isUuid(id)) {
      await t.rollback();
      return sendMobileError(res, 400, "validation_error", "Invalid branch id.");
    }

    const structure = await Structure.findByPk(id, { transaction: t });
    if (!structure) {
      await t.rollback();
      return sendMobileError(res, 404, "not_found", "Branch not found.");
    }

    await structure.update({ is_active: false }, { transaction: t });
    await t.commit();
    return res.status(204).send();
  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error("Mobile deleteBranch error:", error);
    return sendMobileError(res, 500, "internal_error", "Internal server error.");
  }
};

module.exports = {
  listBranches,
  getBranch,
  createBranch,
  updateBranch,
  deleteBranch,
};
