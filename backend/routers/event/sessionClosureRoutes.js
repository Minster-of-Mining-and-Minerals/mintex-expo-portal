const express = require("express");
const router = express.Router({ mergeParams: true });
const sessionClosureController = require("../../controllers/event/sessionClosureController");
const { authenticateToken } = require("../../middlewares/authMiddleware");

router.use(authenticateToken);

router.get("/", sessionClosureController.getSessionClosure);
router.post("/recording", sessionClosureController.uploadRecording);
router.post("/photos", sessionClosureController.uploadStructurePhotos);
router.post(
  "/reference-documents",
  sessionClosureController.uploadReferenceDocuments
);
router.post("/finalize", sessionClosureController.finalizeSessionClosure);

module.exports = router;
