"use strict";

const express = require("express");
const router = express.Router();
const { authenticateToken, checkPermission } = require("../../middlewares/authMiddleware");
const contact = require("../../controllers/website/contactMessageController");
const newsletter = require("../../controllers/website/newsletterController");
const news = require("../../controllers/website/newsAnnouncementController");
const editions = require("../../controllers/website/pastEditionController");
const faqs = require("../../controllers/website/faqController");

// Contact messages inbox
router.get(
  "/contact-messages",
  authenticateToken,
  checkPermission("contact_messages", "read"),
  contact.listContactMessages
);
router.patch(
  "/contact-messages/:id",
  authenticateToken,
  checkPermission("contact_messages", "update"),
  contact.updateContactMessage
);

// Newsletter subscribers (fixed path before "/:id")
router.get(
  "/newsletter-subscribers/export",
  authenticateToken,
  checkPermission("newsletter_subscribers", "read"),
  newsletter.exportSubscribers
);
router.get(
  "/newsletter-subscribers",
  authenticateToken,
  checkPermission("newsletter_subscribers", "read"),
  newsletter.listSubscribers
);
router.patch(
  "/newsletter-subscribers/:id",
  authenticateToken,
  checkPermission("newsletter_subscribers", "update"),
  newsletter.updateSubscriber
);

// News bar announcements (fixed path "/order" before "/:id")
const NEWS = "news_announcements";
router.get("/news-announcements", authenticateToken, checkPermission(NEWS, "read"), news.listAnnouncements);
router.post("/news-announcements", authenticateToken, checkPermission(NEWS, "create"), news.createAnnouncement);
router.put("/news-announcements/order", authenticateToken, checkPermission(NEWS, "update"), news.reorderAnnouncements);
router.patch("/news-announcements/:id", authenticateToken, checkPermission(NEWS, "update"), news.updateAnnouncement);
router.delete("/news-announcements/:id", authenticateToken, checkPermission(NEWS, "delete"), news.deleteAnnouncement);

// Past editions (Gallery + home "Previous editions" section)
const EDITIONS = "past_editions";
router.get("/past-editions", authenticateToken, checkPermission(EDITIONS, "read"), editions.listPastEditions);
router.post("/past-editions", authenticateToken, checkPermission(EDITIONS, "create"), editions.createPastEdition);
router.patch("/past-editions/:id", authenticateToken, checkPermission(EDITIONS, "update"), editions.updatePastEdition);
router.delete("/past-editions/:id", authenticateToken, checkPermission(EDITIONS, "delete"), editions.deletePastEdition);
router.put("/past-editions-settings", authenticateToken, checkPermission(EDITIONS, "update"), editions.updatePastEditionsSettings);

// FAQs (Help page + home "FAQs" section). Fixed path "/order" before "/:id".
const FAQS = "faqs";
router.get("/faqs", authenticateToken, checkPermission(FAQS, "read"), faqs.listFaqs);
router.post("/faqs", authenticateToken, checkPermission(FAQS, "create"), faqs.createFaq);
router.put("/faqs/order", authenticateToken, checkPermission(FAQS, "update"), faqs.reorderFaqs);
router.patch("/faqs/:id", authenticateToken, checkPermission(FAQS, "update"), faqs.updateFaq);
router.delete("/faqs/:id", authenticateToken, checkPermission(FAQS, "delete"), faqs.deleteFaq);

module.exports = router;
