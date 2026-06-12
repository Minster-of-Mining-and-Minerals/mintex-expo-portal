"use strict";

function formatMobileBranch(structure) {
  const createdAt = structure.created_at
    ? new Date(structure.created_at).toISOString()
    : new Date().toISOString();

  return {
    id: structure.structure_id,
    name: structure.name,
    location: structure.location ?? "",
    enabled: Boolean(structure.is_active),
    createdAt,
  };
}

module.exports = { formatMobileBranch };
