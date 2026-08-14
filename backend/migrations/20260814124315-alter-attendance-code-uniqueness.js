'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    try {
      await queryInterface.removeConstraint('event_participants', 'event_participants_attendance_code_key');
    } catch (error) {
      console.warn("Constraint 'event_participants_attendance_code_key' may not exist or was already removed.");
    }
    try {
      await queryInterface.removeIndex('event_participants', 'event_participants_attendance_code_key');
    } catch (error) {}

    await queryInterface.addConstraint('event_participants', {
      fields: ['schedule_id', 'attendance_code'],
      type: 'unique',
      name: 'unique_schedule_attendance_code'
    });
  },

  async down(queryInterface, Sequelize) {
    try {
      await queryInterface.removeConstraint('event_participants', 'unique_schedule_attendance_code');
    } catch (error) {
      console.warn("Constraint 'unique_schedule_attendance_code' may not exist.");
    }

    try {
      await queryInterface.addConstraint('event_participants', {
        fields: ['attendance_code'],
        type: 'unique',
        name: 'event_participants_attendance_code_key'
      });
    } catch (error) {
      console.error("Failed to restore global unique constraint. There may be duplicates.");
    }
  }
};
