const { Router } = require("express");
const auth = require("../controllers/authController");
const { ensureGuest } = require("../middleware/auth");

const router = Router();

router.get("/sign-up", ensureGuest, auth.getSignUp);
router.post("/sign-up", ensureGuest, auth.postSignUp);
router.get("/log-in", ensureGuest, auth.getLogIn);
router.post("/log-in", ensureGuest, auth.postLogIn);
router.get("/log-out", auth.logOut);

module.exports = router;