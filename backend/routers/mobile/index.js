const express = require("express");
const router = express.Router();
const authRoutes = require("./authRoutes");
const branchRoutes = require("./branchRoutes");
const userRoutes = require("./userRoutes");
const sessionRoutes = require("./sessionRoutes");
const checkInRoutes = require("./checkInRoutes");

router.use("/auth", authRoutes);
router.use("/branches", branchRoutes);
router.use("/users", userRoutes);
router.use("/sessions", sessionRoutes);
router.use("/check-in", checkInRoutes);

module.exports = router;
