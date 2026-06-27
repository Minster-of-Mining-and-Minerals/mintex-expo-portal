"use strict";

const STRUCTURE_LABEL_ALIASES = require("./config/structureAliases");
const { normalizeKey, capitalizeStructureName } = require("./normalizeRow");

function buildStructureContext(structures) {
  const lookup = new Map();

  for (const structure of structures) {
    const { structure_id: id, name, parent_id: parentId } = structure;
    const key = normalizeKey(name);
    lookup.set(key, { structure_id: id, name, parent_id: parentId });

    const acronym = name
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .toLowerCase();
    if (acronym.length >= 2 && !lookup.has(acronym)) {
      lookup.set(acronym, { structure_id: id, name, parent_id: parentId });
    }

    for (const [label, aliases] of Object.entries(STRUCTURE_LABEL_ALIASES)) {
      const terms = [label, ...aliases];
      const matchesStructure = terms.some(
        (term) => key === term || key.includes(term) || term.includes(key)
      );
      if (matchesStructure) {
        for (const term of terms) {
          if (!lookup.has(term)) {
            lookup.set(term, { structure_id: id, name, parent_id: parentId });
          }
        }
      }
    }
  }

  return { lookup, structures };
}

function resolveStructure(ctx, label) {
  const key = normalizeKey(label);
  if (!key) return null;

  if (ctx.lookup.has(key)) {
    const hit = ctx.lookup.get(key);
    return { structure_id: hit.structure_id, matchedBy: hit.name };
  }

  const aliases = STRUCTURE_LABEL_ALIASES[key] || [key];
  for (const alias of aliases) {
    if (ctx.lookup.has(alias)) {
      const hit = ctx.lookup.get(alias);
      return { structure_id: hit.structure_id, matchedBy: hit.name };
    }
  }

  const capitalized = capitalizeStructureName(label);
  const capitalKey = normalizeKey(capitalized);
  if (ctx.lookup.has(capitalKey)) {
    const hit = ctx.lookup.get(capitalKey);
    return { structure_id: hit.structure_id, matchedBy: hit.name };
  }

  for (const structure of ctx.structures) {
    const nameKey = normalizeKey(structure.name);
    if (nameKey === key || nameKey.includes(key) || key.includes(nameKey)) {
      return { structure_id: structure.structure_id, matchedBy: structure.name };
    }
  }

  return null;
}

function findCentralStructure(structures, structureCtx) {
  for (const label of ["ldab", "central", "centeral"]) {
    const match = resolveStructure(structureCtx, label);
    if (match) {
      return structures.find((s) => s.structure_id === match.structure_id) || null;
    }
  }

  const roots = structures.filter((s) => !s.parent_id);
  return (
    roots.find((s) => /central|ldab|centeral/i.test(s.name)) ||
    roots[0] ||
    null
  );
}

function findChildUnderCentral(structures, centralId, label) {
  const key = normalizeKey(label);
  const capitalKey = normalizeKey(capitalizeStructureName(label));

  return structures.find(
    (s) =>
      s.parent_id === centralId &&
      (normalizeKey(s.name) === key ||
        normalizeKey(s.name) === capitalKey ||
        normalizeKey(s.name).includes(key) ||
        key.includes(normalizeKey(s.name)))
  );
}

module.exports = {
  buildStructureContext,
  resolveStructure,
  findCentralStructure,
  findChildUnderCentral,
};
