"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable("issues");
    if (!table.is_group_complaint) {
      await queryInterface.addColumn("issues", "is_group_complaint", {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      });
      await queryInterface.addIndex("issues", ["is_group_complaint"], {
        name: "issues_is_group_complaint_idx",
      });
    }
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable("issues");
    if (table.is_group_complaint) {
      await queryInterface
        .removeIndex("issues", "issues_is_group_complaint_idx")
        .catch(() => {});
      await queryInterface.removeColumn("issues", "is_group_complaint");
    }
  },
};
