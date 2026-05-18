"use strict";

const SUPER_ADMIN_ROLE_ID = "00000000-0000-4000-8000-000000000002";
const USER_ROLE_ID = "00000000-0000-4000-8000-000000000003";

module.exports = {
  async up(queryInterface, Sequelize) {
    const desc = await queryInterface.describeTable("roles");
    if (!desc.access_scope) {
      await queryInterface.addColumn("roles", "access_scope", {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: "structure",
      });
    }

    await queryInterface.sequelize.query(
      `UPDATE roles SET access_scope = 'private' WHERE role_id = :sid OR LOWER(TRIM(name)) = 'super admin'`,
      { replacements: { sid: SUPER_ADMIN_ROLE_ID } }
    );
    await queryInterface.sequelize.query(
      `UPDATE roles SET access_scope = 'public' WHERE role_id = :uid OR TRIM(name) = 'User'`,
      { replacements: { uid: USER_ROLE_ID } }
    );
    await queryInterface.sequelize.query(
      `UPDATE roles SET access_scope = 'structure' WHERE structure_id IS NOT NULL`
    );
  },

  async down(queryInterface) {
    const desc = await queryInterface.describeTable("roles");
    if (desc.access_scope) {
      await queryInterface.removeColumn("roles", "access_scope");
    }
  },
};
