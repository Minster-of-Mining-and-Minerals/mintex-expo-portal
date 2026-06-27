"use strict";

const { v4: uuidv4 } = require("uuid");
const { Op } = require("sequelize");
const { User, UserRoles } = require("../../models");
const {
  USER_ROLE_ID,
  ETHIOPIAN_PHONE_REGEX,
  EMAIL_REGEX,
} = require("./constants");

function validateRow(row) {
  if (row.skipped) return row.skipReason;
  if (row.error) return row.error;
  if (!row.full_name || row.full_name.length < 3) return "full name too short";
  if (row.gender !== "MALE" && row.gender !== "FEMALE") {
    return `invalid gender: ${row.gender || "(empty)"}`;
  }
  if (!row.email || !EMAIL_REGEX.test(row.email)) {
    return `invalid email: ${row.email || "(empty)"}`;
  }
  if (!row.phone || !ETHIOPIAN_PHONE_REGEX.test(row.phone)) {
    return `invalid phone: ${row.phone || "(empty)"}`;
  }
  if (!row.structure) return "structure label is empty";
  return null;
}

async function ensureUserRole(userId, transaction) {
  const existing = await UserRoles.findOne({
    where: { user_id: userId, role_id: USER_ROLE_ID },
    transaction,
  });

  if (existing) {
    if (!existing.is_active) {
      await existing.update({ is_active: true, updated_at: new Date() }, { transaction });
    }
    return;
  }

  await UserRoles.create(
    {
      user_role_id: uuidv4(),
      user_id: userId,
      role_id: USER_ROLE_ID,
      assigned_by: null,
      assigned_at: new Date(),
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    { transaction }
  );
}

async function phoneTakenByOther(phone, email, transaction) {
  if (!phone) return null;
  return User.findOne({
    where: {
      phone_number: phone,
      email: { [Op.ne]: email },
    },
    attributes: ["user_id", "email"],
    transaction,
  });
}

/**
 * @param {object} params
 * @param {object} params.row
 * @param {string} params.structureId
 * @param {string} params.matchedBy
 * @param {Map<string, object>} params.usersByEmail
 * @param {object} params.opts
 * @param {string|null} params.passwordHash
 * @param {object} params.stats
 */
async function upsertAttendanceUser({
  row,
  structureId,
  matchedBy,
  usersByEmail,
  opts,
  passwordHash,
  stats,
}) {
  const validationError = validateRow(row);
  if (validationError) {
    stats.skipped += 1;
    stats.errors.push({
      line: row.line,
      email: row.email,
      reason: validationError,
    });
    return;
  }

  if (opts.dryRun) {
    const existing = usersByEmail.get(row.email);
    if (existing) {
      if (opts.createOnly) {
        stats.skipped += 1;
        stats.errors.push({
          line: row.line,
          email: row.email,
          reason: "user exists (--create-only)",
        });
        return;
      }
      stats.updated += 1;
      if (opts.verbose) {
        console.log(
          `[dry-run] would UPDATE ${row.email} → structure "${matchedBy}"`
        );
      }
    } else {
      if (opts.updateOnly) {
        stats.skipped += 1;
        stats.errors.push({
          line: row.line,
          email: row.email,
          reason: "user missing (--update-only)",
        });
        return;
      }
      stats.created += 1;
      if (opts.verbose) {
        console.log(
          `[dry-run] would CREATE ${row.email} (${row.full_name}) → "${matchedBy}"`
        );
      }
    }
    if (row.emailReassigned) {
      stats.warnings.push({
        line: row.line,
        email: row.email,
        reason: `assigned random email (${row.emailReassignReason})`,
      });
    }
    return;
  }

  const transaction = await opts.sequelize.transaction();
  try {
    let user = await User.findOne({
      where: { email: row.email },
      transaction,
    });

    if (user) {
      if (opts.createOnly) {
        await transaction.rollback();
        stats.skipped += 1;
        stats.errors.push({
          line: row.line,
          email: row.email,
          reason: "user exists (--create-only)",
        });
        return;
      }

      const phoneConflict = await phoneTakenByOther(row.phone, row.email, transaction);
      const updates = {
        full_name: row.full_name,
        gender: row.gender,
        structure_id: structureId,
        updated_at: new Date(),
      };

      if (!phoneConflict) {
        updates.phone_number = row.phone;
      } else {
        stats.warnings.push({
          line: row.line,
          email: row.email,
          reason: `phone ${row.phone} used by ${phoneConflict.email}; kept existing phone`,
        });
      }

      await user.update(updates, { transaction });
      if (opts.assignRole) await ensureUserRole(user.user_id, transaction);
      await transaction.commit();
      stats.updated += 1;
      usersByEmail.set(row.email, user);
      return;
    }

    if (opts.updateOnly) {
      await transaction.rollback();
      stats.skipped += 1;
      stats.errors.push({
        line: row.line,
        email: row.email,
        reason: "user missing (--update-only)",
      });
      return;
    }

    const phoneConflict = await phoneTakenByOther(row.phone, row.email, transaction);
    if (phoneConflict) {
      await transaction.rollback();
      stats.skipped += 1;
      stats.errors.push({
        line: row.line,
        email: row.email,
        reason: `phone ${row.phone} already used by ${phoneConflict.email}`,
      });
      return;
    }

    user = await User.create(
      {
        user_id: uuidv4(),
        full_name: row.full_name,
        gender: row.gender,
        email: row.email,
        password: passwordHash,
        phone_number: row.phone,
        is_first_logged_in: true,
        is_active: true,
        structure_id: structureId,
        department_id: null,
        created_at: new Date(),
        updated_at: new Date(),
      },
      { transaction }
    );

    if (opts.assignRole) await ensureUserRole(user.user_id, transaction);
    await transaction.commit();
    stats.created += 1;
    usersByEmail.set(row.email, user);

    if (row.emailReassigned) {
      stats.warnings.push({
        line: row.line,
        email: row.email,
        reason: `assigned random email (${row.emailReassignReason})`,
      });
    }
  } catch (error) {
    await transaction.rollback();
    stats.skipped += 1;
    stats.errors.push({
      line: row.line,
      email: row.email,
      reason: error.message || String(error),
    });
  }
}

module.exports = {
  validateRow,
  upsertAttendanceUser,
};
