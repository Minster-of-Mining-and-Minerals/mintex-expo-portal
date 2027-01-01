"use strict";

const express = require("express");
const router = express.Router();
const rateLimiter = require("../../middlewares/rateLimiter");
const contact = require("../../controllers/website/contactMessageController");
const newsletter = require("../../controllers/website/newsletterController");
const news = require("../../controllers/website/newsAnnouncementController");
const editions = require("../../controllers/website/pastEditionController");
const faqs = require("../../controllers/website/faqController");

// Public, no login. Rate-limited per IP to slow down spam.
const contactLimiter = rateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 5,
  message: "You have sent several messages in a short time. Please wait a few minutes and try again.",
});
const newsletterLimiter = rateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: "Too many attempts. Please wait a few minutes and try again.",
});

router.post("/contact-messages", contactLimiter, contact.submitContactMessage);
router.post("/newsletter/subscribe", newsletterLimiter, newsletter.subscribe);
router.get("/news-announcements", news.listPublicAnnouncements);
router.get("/past-editions", editions.getPublicPastEditions);
router.get("/faqs", faqs.getPublicFaqs);

module.exports = router;
