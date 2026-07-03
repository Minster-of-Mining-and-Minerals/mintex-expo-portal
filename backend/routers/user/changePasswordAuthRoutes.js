const express = require("express");
const router = express.Router();
const {
  changePasswordWithCredentials,
} = require("../../controllers/user/passwordChangeController");
const {
  validateChangePasswordWithCredentials,
} = require("../../validators/user/authValidator");

/**
 * @swagger
 * /api/auth/change-password:
 *   post:
 *     summary: Change password using email and current password (no JWT)
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - current_password
 *               - new_password
 *               - confirm_password
 *               - confirm_change
 *             properties:
 *               email:
 *                 type: string
 *               current_password:
 *                 type: string
 *               new_password:
 *                 type: string
 *               confirm_password:
 *                 type: string
 *               confirm_change:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Password changed successfully
 *       400:
 *         description: Validation or credential error
 */
router.post("/", validateChangePasswordWithCredentials, changePasswordWithCredentials);

module.exports = router;
