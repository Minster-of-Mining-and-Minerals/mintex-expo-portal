const express = require("express");
const router = express.Router();
const authRoutes = require("./authRoutes");
const userRoutes = require("./userRoutes");
const sessionRoutes = require("./sessionRoutes");
const checkInRoutes = require("./checkInRoutes");
const imageRoutes = require("./imageRoutes");

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/sessions", sessionRoutes);
router.use("/check-in", checkInRoutes);
router.use("/images", imageRoutes);

module.exports = router;
