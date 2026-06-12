const express = require("express");
const router = express.Router();
const authRoutes = require("./authRoutes");
const branchRoutes = require("./branchRoutes");
const userRoutes = require("./userRoutes");

router.use("/auth", authRoutes);
router.use("/branches", branchRoutes);
router.use("/users", userRoutes);

module.exports = router;
