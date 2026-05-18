/**
 * Shared pagination helpers for list endpoints.
 */
function parsePagination(query, options = {}) {
  const { defaultLimit = 10, maxLimit = 200 } = options;
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  let limit = parseInt(query.limit, 10) || defaultLimit;

  if (query.unpaginated === "true") {
    limit = maxLimit;
    return { page: 1, limit, offset: 0, unpaginated: true };
  }

  limit = Math.min(maxLimit, Math.max(1, limit));
  const offset = (page - 1) * limit;
  return { page, limit, offset, unpaginated: false };
}

function buildMeta(count, page, limit) {
  return {
    page,
    limit,
    total: count,
    totalPages: Math.max(1, Math.ceil(count / limit) || 1),
  };
}

/**
 * Build Op.or ILIKE clauses for multiple fields.
 * @param {import('sequelize').Op} Op
 */
function buildSearchCondition(search, fields, Op) {
  if (!search || !String(search).trim()) return null;
  const term = String(search).trim();
  return {
    [Op.or]: fields.map((field) => ({
      [field]: { [Op.iLike]: `%${term}%` },
    })),
  };
}

function mergeWhere(base, extra) {
  if (!extra) return base;
  if (!Object.keys(base).length) return extra;
  return { ...base, ...extra };
}

module.exports = {
  parsePagination,
  buildMeta,
  buildSearchCondition,
  mergeWhere,
};
