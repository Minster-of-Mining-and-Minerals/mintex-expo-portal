"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
    class CheckInLog extends Model {
        static associate(models) {

            CheckInLog.belongsTo(models.EventParticipant, {
                foreignKey: "participant_id",
                as: "participant",
            });

            CheckInLog.belongsTo(models.User, {
                foreignKey: "scanned_by",
                as: "agent",
            });
        }
    }

    CheckInLog.init(
        {
            log_id: {
                type: DataTypes.UUID,
                defaultValue: DataTypes.UUIDV4,
                primaryKey: true,
            },

            participant_id: {
                type: DataTypes.UUID,
                allowNull: false,
            },

            scanned_by: {
                type: DataTypes.UUID,
                allowNull: true,
            },

            scan_type: {
                type: DataTypes.ENUM(
                    "QR",
                    "MANUAL"
                ),
                allowNull: false,
            },

            scan_result: {
                type: DataTypes.ENUM(
                    "SUCCESS",
                    "FAILED",
                    "INVALID",
                    "ALREADY_USED"
                ),
                allowNull: false,
            },

            scanned_at: {
                type: DataTypes.DATE,
                defaultValue: DataTypes.NOW,
            },

            device_info: {
                type: DataTypes.STRING,
                allowNull: true,
            },

            ip_address: {
                type: DataTypes.STRING,
                allowNull: true,
            },
        },
        {
            sequelize,
            modelName: "CheckInLog",
            tableName: "check_in_logs",
            timestamps: false,
            underscored: true,
        }
    );

    return CheckInLog;
};