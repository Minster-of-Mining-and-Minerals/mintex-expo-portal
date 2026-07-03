"use strict";



const bcrypt = require("bcrypt");

const { v4: uuidv4, validate: isUuid } = require("uuid");

const { Op } = require("sequelize");

const { User, Structure, sequelize } = require("../../models");

const NotificationService = require("../../services/notifications/NotificationService");
const {
  sendAccountCredentialsIfEligible,
} = require("../../services/userAccountCredentialsService");
const {
  syncMobileStaffToActiveSchedules,
} = require("../../services/mobileStaffScheduleSyncService");

const { DEFAULT_APP_NAME } = require("../../utils/organizationBranding");
const { mobileApkAccessGranted } = require("../../services/notifications/templates");
const { getDescendantStructureIds } = require("../../utils/structureTree");

const { generateRandomPassword } = require("../../utils/password");

const { sendMobileError } = require("../../utils/mobile/mobileErrors");

const {

  formatMobileUser,

  formatMobileUserCandidate,

  mapMobileRoleToApkRole,

} = require("../../utils/mobile/formatMobileUser");

const { isApkAdmin, isApkEventManager } = require("../../utils/mobile/mobileRoles");

const {

  getManagerSectorStructureIds,

  isStructureInManagerSector,

  isUserInBranchTree,

} = require("../../utils/mobile/mobileUserSector");



function sortUsersNewestFirst(users) {

  return users.sort(

    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()

  );

}



async function canViewUser(actor, targetUser) {

  if (actor.user_id === targetUser.user_id) return true;

  if (isApkAdmin(actor.apk_role)) return true;

  if (

    isApkEventManager(actor.apk_role) &&

    actor.structure_id &&

    targetUser.structure_id

  ) {

    return isStructureInManagerSector(actor.structure_id, targetUser.structure_id);

  }

  return false;

}



async function canManageUser(actor, targetUser) {

  if (isApkAdmin(actor.apk_role)) return true;

  if (targetUser.apk_role !== "agent") return false;

  if (

    isApkEventManager(actor.apk_role) &&

    actor.structure_id &&

    targetUser.structure_id

  ) {

    return isStructureInManagerSector(actor.structure_id, targetUser.structure_id);

  }

  return false;

}



const APK_ROLE_LABELS = {
  admin: "System Admin",
  event_manager: "Event Manager",
  agent: "Agent",
};



async function assertCanAssignMobileRole(actor, apkRole, assignedBranchId) {
  if (isApkEventManager(actor.apk_role)) {
    if (apkRole !== "agent") {
      return {
        ok: false,
        status: 403,
        code: "forbidden",
        message: "Event managers can only assign agents.",
      };
    }

    if (!actor.structure_id) {
      return {
        ok: false,
        status: 403,
        code: "forbidden",
        message: "Your account is not linked to a sector.",
      };
    }

    if (
      !assignedBranchId ||
      !(await isStructureInManagerSector(actor.structure_id, assignedBranchId))
    ) {
      return {
        ok: false,
        status: 403,
        code: "forbidden",
        message: "You can only assign agents within your sector.",
      };
    }
  } else if (!isApkAdmin(actor.apk_role)) {
    return {
      ok: false,
      status: 403,
      code: "forbidden",
      message: "You cannot assign mobile roles.",
    };
  }

  if (
    (apkRole === "event_manager" || apkRole === "agent") &&
    !assignedBranchId
  ) {
    return {
      ok: false,
      status: 400,
      code: "validation_error",
      message: "assignedBranchId is required for event managers and agents.",
    };
  }

  return { ok: true };
}



const listCandidates = async (req, res) => {

  try {

    const { role, branchId, search } = req.query;

    const targetRole = role || "agent";

    const apkRole = mapMobileRoleToApkRole(targetRole);

    if (!apkRole) {

      return sendMobileError(res, 400, "validation_error", "Invalid role filter.");

    }



    const where = {

      is_active: true,

      apk_role: null,

      structure_id: { [Op.ne]: null },

    };



    if (isApkEventManager(req.user.apk_role)) {

      if (apkRole !== "agent") {

        return sendMobileError(

          res,

          403,

          "forbidden",

          "Event managers can only assign agents."

        );

      }



      if (!req.user.structure_id) {

        return sendMobileError(

          res,

          403,

          "forbidden",

          "Your account is not linked to a sector."

        );

      }



      const sectorIds = await getManagerSectorStructureIds(req.user.structure_id);

      where.structure_id = { [Op.in]: sectorIds };

    } else if (isApkAdmin(req.user.apk_role)) {

      if (branchId) {

        const branchIds = await getDescendantStructureIds(branchId);

        where.structure_id = { [Op.in]: branchIds };

      }

    } else {

      return sendMobileError(res, 403, "forbidden", "You do not have permission to list users.");

    }



    const term = String(search || "").trim();

    if (term) {

      where[Op.or] = [

        { full_name: { [Op.iLike]: `%${term}%` } },

        { email: { [Op.iLike]: `%${term}%` } },

      ];

    }



    const rows = await User.findAll({

      where,

      order: [["full_name", "ASC"]],

      limit: 200,

    });



    return res.status(200).json(rows.map(formatMobileUserCandidate));

  } catch (error) {

    console.error("Mobile listCandidates error:", error);

    return sendMobileError(res, 500, "internal_error", "Internal server error.");

  }

};



const assignExistingUser = async (req, res) => {

  const t = await sequelize.transaction();

  try {

    const { userId, role, assignedBranchId } = req.body;

    const apkRole = mapMobileRoleToApkRole(role);



    if (!apkRole) {

      await t.rollback();

      return sendMobileError(res, 400, "validation_error", "Invalid role.");

    }



    const permission = await assertCanAssignMobileRole(

      req.user,

      apkRole,

      assignedBranchId

    );

    if (!permission.ok) {

      await t.rollback();

      return sendMobileError(

        res,

        permission.status,

        permission.code,

        permission.message

      );

    }



    const branch = await Structure.findByPk(assignedBranchId, { transaction: t });

    if (!branch) {

      await t.rollback();

      return sendMobileError(res, 400, "validation_error", "Branch not found.");

    }



    const user = await User.findByPk(userId, { transaction: t });

    if (!user || !user.is_active) {

      await t.rollback();

      return sendMobileError(res, 404, "not_found", "User not found.");

    }



    if (user.apk_role) {

      await t.rollback();

      return sendMobileError(

        res,

        409,

        "already_assigned",

        "This user already has a mobile app role."

      );

    }



    if (!user.structure_id) {

      await t.rollback();

      return sendMobileError(

        res,

        400,

        "not_eligible",

        "User must already belong to a branch before being assigned a mobile role."

      );

    }



    if (isApkEventManager(req.user.apk_role)) {

      if (!(await isStructureInManagerSector(req.user.structure_id, user.structure_id))) {

        await t.rollback();

        return sendMobileError(

          res,

          403,

          "forbidden",

          "You can only assign users within your sector."

        );

      }

    } else if (isApkAdmin(req.user.apk_role)) {

      if (!(await isUserInBranchTree(user.structure_id, assignedBranchId))) {

        await t.rollback();

        return sendMobileError(

          res,

          400,

          "not_eligible",

          "Selected user is not in the chosen branch sector."

        );

      }

    }



    await user.update(

      {

        apk_role: apkRole,

        structure_id: assignedBranchId,

        updated_at: new Date(),

      },

      { transaction: t }

    );



    await t.commit();



    try {
      await syncMobileStaffToActiveSchedules(
        user.user_id,
        apkRole,
        assignedBranchId
      );
    } catch (syncError) {
      console.error("Mobile assignExistingUser schedule sync error:", syncError);
    }



    try {

      const roleLabel = APK_ROLE_LABELS[apkRole] || apkRole;

      const { subject, message } = mobileApkAccessGranted({

        name: user.full_name,

        email: user.email,

        roleLabel,

        appName: process.env.APP_NAME || DEFAULT_APP_NAME,

      });

      await NotificationService.sendSync({

        type: "MOBILE_APK_ACCESS_GRANTED",

        recipient: user.email,

        phone: user.phone_number || undefined,

        subject,

        message,

        createdBy: req.user?.user_id,

      });

    } catch (notifyError) {

      console.error("Mobile assignExistingUser notification error:", notifyError);

    }



    const formatted = formatMobileUser(user);

    return res.status(200).json(formatted);

  } catch (error) {

    if (!t.finished) await t.rollback();

    console.error("Mobile assignExistingUser error:", error);

    return sendMobileError(res, 500, "internal_error", "Internal server error.");

  }

};



const listUsers = async (req, res) => {

  try {

    const { role, branchId } = req.query;

    const where = { apk_role: { [Op.ne]: null } };



    if (isApkAdmin(req.user.apk_role)) {

      if (branchId) where.structure_id = branchId;

      if (role) {

        const apkRole = mapMobileRoleToApkRole(role);

        if (!apkRole) {

          return sendMobileError(res, 400, "validation_error", "Invalid role filter.");

        }

        where.apk_role = apkRole;

      }

    } else if (isApkEventManager(req.user.apk_role)) {

      if (!req.user.structure_id) {

        return sendMobileError(

          res,

          403,

          "forbidden",

          "Your account is not linked to a sector."

        );

      }

      const sectorIds = await getManagerSectorStructureIds(req.user.structure_id);

      where.structure_id = { [Op.in]: sectorIds };

      where.apk_role = "agent";

    } else {

      return sendMobileError(res, 403, "forbidden", "You do not have permission to list users.");

    }



    const rows = await User.findAll({

      where,

      order: [["created_at", "DESC"]],

    });



    const users = rows.map(formatMobileUser).filter(Boolean);



    return res.status(200).json(sortUsersNewestFirst(users));

  } catch (error) {

    console.error("Mobile listUsers error:", error);

    return sendMobileError(res, 500, "internal_error", "Internal server error.");

  }

};



const getUser = async (req, res) => {

  try {

    const { id } = req.params;

    if (!isUuid(id)) {

      return sendMobileError(res, 400, "validation_error", "Invalid user id.");

    }



    const user = await User.findByPk(id);

    if (!user || !user.apk_role) {

      return sendMobileError(res, 404, "not_found", "User not found.");

    }



    if (!(await canViewUser(req.user, user))) {

      return sendMobileError(res, 403, "forbidden", "You cannot view this user.");

    }



    const formatted = formatMobileUser(user);

    if (!formatted) {

      return sendMobileError(res, 404, "not_found", "User not found.");

    }



    return res.status(200).json(formatted);

  } catch (error) {

    console.error("Mobile getUser error:", error);

    return sendMobileError(res, 500, "internal_error", "Internal server error.");

  }

};



const createUser = async (req, res) => {

  const t = await sequelize.transaction();

  try {

    const { name, email, phone, role, assignedBranchId, gender } = req.body;
    const effectiveGender =
      gender === "MALE" || gender === "FEMALE" ? gender : "MALE";

    const apkRole = mapMobileRoleToApkRole(role);

    if (!apkRole) {

      await t.rollback();

      return sendMobileError(res, 400, "validation_error", "Invalid role.");

    }



    if (isApkEventManager(req.user.apk_role)) {

      if (apkRole !== "agent") {

        await t.rollback();

        return sendMobileError(

          res,

          403,

          "forbidden",

          "Event managers can only create agents."

        );

      }

      if (!req.user.structure_id) {

        await t.rollback();

        return sendMobileError(

          res,

          403,

          "forbidden",

          "Your account is not linked to a sector."

        );

      }

      if (

        !assignedBranchId ||

        !(await isStructureInManagerSector(req.user.structure_id, assignedBranchId))

      ) {

        await t.rollback();

        return sendMobileError(

          res,

          403,

          "forbidden",

          "You can only create agents within your sector."

        );

      }

    } else if (!isApkAdmin(req.user.apk_role)) {

      await t.rollback();

      return sendMobileError(res, 403, "forbidden", "You cannot create users.");

    }



    if (

      (apkRole === "event_manager" || apkRole === "agent") &&

      !assignedBranchId

    ) {

      await t.rollback();

      return sendMobileError(

        res,

        400,

        "validation_error",

        "assignedBranchId is required for event managers and agents."

      );

    }



    if (assignedBranchId) {

      const branch = await Structure.findByPk(assignedBranchId, { transaction: t });

      if (!branch) {

        await t.rollback();

        return sendMobileError(res, 400, "validation_error", "Branch not found.");

      }

    }



    const existing = await User.findOne({ where: { email }, transaction: t });

    if (existing) {

      await t.rollback();

      return sendMobileError(res, 409, "email_taken", "Email is already in use.");

    }



    const password = generateRandomPassword();

    const hashedPassword = await bcrypt.hash(password, 10);



    const user = await User.create(

      {

        user_id: uuidv4(),

        full_name: name,

        gender: effectiveGender,

        email,

        phone_number: phone ?? null,

        password: hashedPassword,

        is_first_logged_in: true,

        is_active: true,

        structure_id: assignedBranchId ?? null,

        apk_role: apkRole,

      },

      { transaction: t }

    );



    await t.commit();



    try {
      await syncMobileStaffToActiveSchedules(
        user.user_id,
        apkRole,
        assignedBranchId ?? null
      );
    } catch (syncError) {
      console.error("Mobile createUser schedule sync error:", syncError);
    }



    try {
      await sendAccountCredentialsIfEligible(user.user_id, {
        plainPassword: password,
        createdBy: req.user?.user_id,
      });
    } catch (emailError) {
      console.error("Mobile createUser notification error:", emailError);
    }



    const formatted = formatMobileUser(user);

    return res.status(201).json(formatted);

  } catch (error) {

    if (!t.finished) await t.rollback();

    console.error("Mobile createUser error:", error);

    return sendMobileError(res, 500, "internal_error", "Internal server error.");

  }

};



const updateUser = async (req, res) => {

  const t = await sequelize.transaction();

  try {

    const { id } = req.params;

    if (!isUuid(id)) {

      await t.rollback();

      return sendMobileError(res, 400, "validation_error", "Invalid user id.");

    }



    const user = await User.findByPk(id, { transaction: t });

    if (!user || !user.apk_role) {

      await t.rollback();

      return sendMobileError(res, 404, "not_found", "User not found.");

    }



    const isSelf = req.user.user_id === user.user_id;

    const canManage = await canManageUser(req.user, user);



    if (!isSelf && !canManage) {

      await t.rollback();

      return sendMobileError(res, 403, "forbidden", "You cannot update this user.");

    }



    const updates = {};



    if (isSelf) {

      if (req.body.name !== undefined) updates.full_name = req.body.name;

      if (req.body.gender !== undefined) updates.gender = req.body.gender;

      if (req.body.phone !== undefined) updates.phone_number = req.body.phone || null;

    } else if (canManage) {

      if (req.body.name !== undefined) updates.full_name = req.body.name;

      if (req.body.gender !== undefined) updates.gender = req.body.gender;

      if (req.body.phone !== undefined) updates.phone_number = req.body.phone || null;

      if (req.body.enabled !== undefined) updates.is_active = Boolean(req.body.enabled);

      if (req.body.assignedBranchId !== undefined) {

        if (

          isApkEventManager(req.user.apk_role) &&

          !(await isStructureInManagerSector(

            req.user.structure_id,

            req.body.assignedBranchId

          ))

        ) {

          await t.rollback();

          return sendMobileError(

            res,

            403,

            "forbidden",

            "You can only assign agents within your sector."

          );

        }

        const branch = await Structure.findByPk(req.body.assignedBranchId, {

          transaction: t,

        });

        if (!branch) {

          await t.rollback();

          return sendMobileError(res, 400, "validation_error", "Branch not found.");

        }

        updates.structure_id = req.body.assignedBranchId;

      }

    }



    if (Object.keys(updates).length === 0) {

      await t.rollback();

      return sendMobileError(res, 400, "validation_error", "No valid fields to update.");

    }



    await user.update(updates, { transaction: t });

    await t.commit();



    return res.status(200).json(formatMobileUser(user));

  } catch (error) {

    if (!t.finished) await t.rollback();

    console.error("Mobile updateUser error:", error);

    return sendMobileError(res, 500, "internal_error", "Internal server error.");

  }

};



const deleteUser = async (req, res) => {

  const t = await sequelize.transaction();

  try {

    const { id } = req.params;

    if (!isUuid(id)) {

      await t.rollback();

      return sendMobileError(res, 400, "validation_error", "Invalid user id.");

    }



    const user = await User.findByPk(id, { transaction: t });

    if (!user || !user.apk_role) {

      await t.rollback();

      return sendMobileError(res, 404, "not_found", "User not found.");

    }



    if (req.user.user_id === user.user_id) {

      await t.rollback();

      return sendMobileError(res, 403, "forbidden", "You cannot delete your own account.");

    }



    if (isApkEventManager(req.user.apk_role)) {

      if (!(await canManageUser(req.user, user))) {

        await t.rollback();

        return sendMobileError(

          res,

          403,

          "forbidden",

          "You can only remove agents within your sector."

        );

      }

    } else if (!isApkAdmin(req.user.apk_role)) {

      await t.rollback();

      return sendMobileError(res, 403, "forbidden", "You cannot delete users.");

    }



    await user.update(

      { apk_role: null, updated_at: new Date() },

      { transaction: t }

    );

    await t.commit();

    return res.status(204).send();

  } catch (error) {

    if (!t.finished) await t.rollback();

    console.error("Mobile deleteUser error:", error);

    return sendMobileError(res, 500, "internal_error", "Internal server error.");

  }

};



module.exports = {

  listCandidates,

  listUsers,

  getUser,

  createUser,

  assignExistingUser,

  updateUser,

  deleteUser,

};


