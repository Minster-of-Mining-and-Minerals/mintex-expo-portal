"use strict";

const { sequelize, Registration } = require("../models");
const { QueryTypes } = require("sequelize");

/**
 * Generate a unique registration reference number in format:
 * MIN-REG-YYYY-000001
 */
async function generateReferenceNumber(transaction = null) {
  const year = new Date().getFullYear();
  const prefix = `MIN-REG-${year}-`;

  // Find max reference number for this year
  const rows = await sequelize.query(
    `SELECT reference_number 
     FROM registrations 
     WHERE reference_number LIKE :prefixPattern 
     ORDER BY reference_number DESC 
     LIMIT 1`,
    {
      replacements: { prefixPattern: `${prefix}%` },
      type: QueryTypes.SELECT,
      transaction,
    }
  );

  let nextSequence = 1;
  if (rows && rows.length > 0 && rows[0].reference_number) {
    const lastNumStr = rows[0].reference_number.replace(prefix, "");
    const lastNum = parseInt(lastNumStr, 10);
    if (!isNaN(lastNum)) {
      nextSequence = lastNum + 1;
    }
  }

  const paddedSeq = String(nextSequence).padStart(6, "0");
  return `${prefix}${paddedSeq}`;
}

module.exports = {
  generateReferenceNumber,
};

