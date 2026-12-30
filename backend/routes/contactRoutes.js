const express = require("express");
const router = express.Router();
const { submitContact } = require("../controllers/contactController");
const { createRateLimiter } = require("../middleware/rateLimit");

// Public route: no login needed. Each message sends an email, so it is limited.
const contactLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: "You have sent several messages already. Please try again in 15 minutes.",
});

router.post("/", contactLimiter, submitContact);

module.exports = router;
