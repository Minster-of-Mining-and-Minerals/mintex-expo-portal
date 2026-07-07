"use strict";

const section = require("./schema/baseline/sections/16-reference-document-media-type");

module.exports = {
  async up(queryInterface, Sequelize) {
    await section.up(queryInterface, Sequelize);
  },

  async down(queryInterface) {
    await section.down(queryInterface);
  },
};
