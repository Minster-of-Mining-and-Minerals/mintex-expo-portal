"use strict";

function formatMobileBranchParticipant(user, options = {}) {
  const plain = user.get ? user.get({ plain: true }) : user;
  const { branchId, code } = options;

  const payload = {
    userId: plain.user_id,
    branchId,
    name: plain.full_name,
    email: plain.email,
    active: Boolean(plain.is_active),
    createdAt: plain.created_at
      ? new Date(plain.created_at).toISOString()
      : new Date().toISOString(),
    updatedAt: plain.updated_at
      ? new Date(plain.updated_at).toISOString()
      : new Date().toISOString(),
  };

  if (plain.phone_number) {
    payload.phone = plain.phone_number;
  }

  if (plain.structure_id) {
    payload.structureId = plain.structure_id;
  }

  if (plain.structure?.name) {
    payload.structureName = plain.structure.name;
  }

  if (code) {
    payload.code = code;
  }

  return payload;
}

module.exports = { formatMobileBranchParticipant };
