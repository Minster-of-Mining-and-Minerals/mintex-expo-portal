"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    try {
      await queryInterface.dropTable("issue_activity_logs", { transaction });
      await queryInterface.dropTable("issue_escalation_attachments", { transaction });
      await queryInterface.dropTable("issue_escalations", { transaction });
      await queryInterface.dropTable("issue_resolution_attachments", { transaction });
      await queryInterface.dropTable("issue_resolutions", { transaction });
      await queryInterface.dropTable("issue_attachments", { transaction });
      await queryInterface.dropTable("issue_user_assignments", { transaction });
      await queryInterface.dropTable("issues", { transaction });
      await queryInterface.dropTable("issue_priorities", { transaction });
      await queryInterface.dropTable("issue_categories", { transaction });
      await queryInterface.dropTable("issue_reporting_guidelines", { transaction });
      
      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  },

  down: async (queryInterface, Sequelize) => {
    // Cannot easily restore without schemas, leaving empty
  }
};
