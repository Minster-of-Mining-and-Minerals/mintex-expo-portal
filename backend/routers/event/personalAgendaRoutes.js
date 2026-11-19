"use strict";

const express = require("express");
const router = express.Router();
const agendaController = require("../../controllers/event/personalAgendaController");

// Public endpoints (support both client_token and optional bearer token)
router.post("/sync", agendaController.syncPersonalAgenda);
router.post("/remove", agendaController.removeAgendaItem);
router.get("/", agendaController.getPersonalAgenda);
router.get("/export.ics", agendaController.exportToIcs);

module.exports = router;

