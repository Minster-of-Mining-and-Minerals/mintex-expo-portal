"use strict";

const USER_ROLE_ID = "00000000-0000-4000-8000-000000000003";
const ETHIOPIAN_PHONE_REGEX = /^(\+251|0)(9|7)\d{8}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const SEED_EMAIL_DOMAIN = "seed.import.local";

module.exports = {
  USER_ROLE_ID,
  ETHIOPIAN_PHONE_REGEX,
  EMAIL_REGEX,
  SEED_EMAIL_DOMAIN,
};
