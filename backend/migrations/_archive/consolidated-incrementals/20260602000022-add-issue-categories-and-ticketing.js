"use strict";

const { v4: uuidv4 } = require("uuid");
const issueCategories = require("./schema/tables/issueCategories");
const { createTable, dropTable } = require("./schema/tableRunner");

const TICKET_SEQUENCE = "issue_ticket_number_seq";
const FALLBACK_CATEGORY_CODE = "OTHER";

async function tableExists(queryInterface, tableName) {
  const [result] = await queryInterface.sequelize.query(
    `SELECT to_regclass(:tableName) AS table_name`,
    { replacements: { tableName: tableName } }
  );
  return Boolean(result?.[0]?.table_name || result?.table_name);
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const issuesColumns = await queryInterface.describeTable("issues");

    if (!(await tableExists(queryInterface, "issue_categories"))) {
      await createTable(queryInterface, Sequelize, issueCategories);
    }

    await queryInterface.sequelize.query(
      `CREATE SEQUENCE IF NOT EXISTS ${TICKET_SEQUENCE} START 1 INCREMENT 1`
    );

    if (!issuesColumns.ticket_number) {
      await queryInterface.addColumn("issues", "ticket_number", {
        type: Sequelize.STRING(32),
        allowNull: true,
      });
    }

    if (!issuesColumns.customer_full_name) {
      await queryInterface.addColumn("issues", "customer_full_name", {
        type: Sequelize.STRING(180),
        allowNull: true,
      });
    }

    if (!issuesColumns.customer_phone_number) {
      await queryInterface.addColumn("issues", "customer_phone_number", {
        type: Sequelize.STRING(50),
        allowNull: true,
      });
    }

    if (!issuesColumns.issue_category_id) {
      await queryInterface.addColumn("issues", "issue_category_id", {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "issue_categories", key: "issue_category_id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      });
    }

    if (!issuesColumns.submitted_by_full_name) {
      await queryInterface.addColumn("issues", "submitted_by_full_name", {
        type: Sequelize.STRING(180),
        allowNull: true,
      });
    }
    if (!issuesColumns.submitted_by_sector_name) {
      await queryInterface.addColumn("issues", "submitted_by_sector_name", {
        type: Sequelize.STRING(180),
        allowNull: true,
      });
    }
    if (!issuesColumns.submitted_by_department_name) {
      await queryInterface.addColumn("issues", "submitted_by_department_name", {
        type: Sequelize.STRING(180),
        allowNull: true,
      });
    }
    if (!issuesColumns.submitted_by_role_name) {
      await queryInterface.addColumn("issues", "submitted_by_role_name", {
        type: Sequelize.STRING(180),
        allowNull: true,
      });
    }
    if (!issuesColumns.submitted_at) {
      await queryInterface.addColumn("issues", "submitted_at", {
        type: Sequelize.DATE,
        allowNull: true,
      });
    }

    const now = new Date();
    await queryInterface.sequelize.query(
      `INSERT INTO issue_categories (
          issue_category_id, name, code, description, is_active, sort_order, created_by, created_at, updated_at
       )
       VALUES (:id, 'Other', :code, 'Fallback category for legacy issues', true, 999, null, :now, :now)
       ON CONFLICT (code) DO NOTHING`,
      { replacements: { id: uuidv4(), code: FALLBACK_CATEGORY_CODE, now } }
    );

    await queryInterface.sequelize.query(
      `UPDATE issues
       SET ticket_number = CONCAT('TKT-', LPAD(nextval('${TICKET_SEQUENCE}')::text, 6, '0'))
       WHERE ticket_number IS NULL`
    );

    await queryInterface.sequelize.query(
      `SELECT setval(
        '${TICKET_SEQUENCE}',
        GREATEST(
          COALESCE((SELECT MAX(CAST(SUBSTRING(ticket_number FROM '([0-9]+)$') AS INTEGER)) FROM issues), 0),
          1
        ),
        true
      )`
    );

    await queryInterface.sequelize.query(
      `UPDATE issues i
       SET issue_category_id = c.issue_category_id
       FROM issue_categories c
       WHERE c.code = :code
       AND i.issue_category_id IS NULL`,
      { replacements: { code: FALLBACK_CATEGORY_CODE } }
    );

    await queryInterface.sequelize.query(
      `UPDATE issues i
       SET customer_full_name = COALESCE(NULLIF(i.customer_full_name, ''), u.full_name, 'Unknown customer'),
           customer_phone_number = COALESCE(NULLIF(i.customer_phone_number, ''), u.phone_number, 'N/A'),
           submitted_by_full_name = COALESCE(NULLIF(i.submitted_by_full_name, ''), u.full_name, 'Unknown user'),
           submitted_by_sector_name = COALESCE(NULLIF(i.submitted_by_sector_name, ''), s.name),
           submitted_by_department_name = COALESCE(NULLIF(i.submitted_by_department_name, ''), d.name),
           submitted_by_role_name = i.submitted_by_role_name,
           submitted_at = COALESCE(i.submitted_at, i.created_at)
       FROM users u
       LEFT JOIN structures s ON s.structure_id = i.structure_id
       LEFT JOIN departments d ON d.department_id = i.department_id
       WHERE u.user_id = i.raised_by_user_id`
    );

    await queryInterface.changeColumn("issues", "ticket_number", {
      type: Sequelize.STRING(32),
      allowNull: false,
    });
    await queryInterface.changeColumn("issues", "customer_full_name", {
      type: Sequelize.STRING(180),
      allowNull: false,
    });
    await queryInterface.changeColumn("issues", "customer_phone_number", {
      type: Sequelize.STRING(50),
      allowNull: false,
    });
    await queryInterface.changeColumn("issues", "issue_category_id", {
      type: Sequelize.UUID,
      allowNull: false,
      references: { model: "issue_categories", key: "issue_category_id" },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    });

    await queryInterface.addIndex("issues", ["ticket_number"], {
      unique: true,
      name: "issues_ticket_number_unique",
    });
    await queryInterface.addIndex("issues", ["issue_category_id"]);
  },

  async down(queryInterface, Sequelize) {
    const issuesColumns = await queryInterface.describeTable("issues");

    if (issuesColumns.issue_category_id) {
      await queryInterface.removeIndex("issues", ["issue_category_id"]).catch(() => {});
      await queryInterface.removeColumn("issues", "issue_category_id");
    }
    if (issuesColumns.ticket_number) {
      await queryInterface.removeIndex("issues", "issues_ticket_number_unique").catch(() => {});
      await queryInterface.removeColumn("issues", "ticket_number");
    }
    if (issuesColumns.customer_full_name) {
      await queryInterface.removeColumn("issues", "customer_full_name");
    }
    if (issuesColumns.customer_phone_number) {
      await queryInterface.removeColumn("issues", "customer_phone_number");
    }
    if (issuesColumns.submitted_by_full_name) {
      await queryInterface.removeColumn("issues", "submitted_by_full_name");
    }
    if (issuesColumns.submitted_by_sector_name) {
      await queryInterface.removeColumn("issues", "submitted_by_sector_name");
    }
    if (issuesColumns.submitted_by_department_name) {
      await queryInterface.removeColumn("issues", "submitted_by_department_name");
    }
    if (issuesColumns.submitted_by_role_name) {
      await queryInterface.removeColumn("issues", "submitted_by_role_name");
    }
    if (issuesColumns.submitted_at) {
      await queryInterface.removeColumn("issues", "submitted_at");
    }

    await queryInterface.sequelize.query(`DROP SEQUENCE IF EXISTS ${TICKET_SEQUENCE}`);

    if (await tableExists(queryInterface, "issue_categories")) {
      await dropTable(queryInterface, issueCategories);
    }
  },
};
