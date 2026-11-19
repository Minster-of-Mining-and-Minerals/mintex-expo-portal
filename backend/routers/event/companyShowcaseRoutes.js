"use strict";

const express = require("express");
const router = express.Router();
const controller = require("../../controllers/event/companyShowcaseController");
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");

router.use(authenticateToken);

router.get("/profiles", checkPermission("company_showcase", "view"), controller.getCompanyProfiles);
router.get("/profiles/:id", checkPermission("company_showcase", "view"), controller.getCompanyProfileById);
router.put("/profiles/:id", checkPermission("company_showcase", "manage"), controller.updateCompanyProfile);
router.post("/products", checkPermission("company_showcase", "manage"), controller.addProduct);
router.post("/activities", checkPermission("company_showcase", "manage"), controller.addActivity);

module.exports = router;

