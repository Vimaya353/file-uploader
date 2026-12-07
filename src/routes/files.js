const { Router } = require("express");
const files = require("../controllers/fileController");
const upload = require("../middleware/upload");
const { ensureAuth } = require("../middleware/auth");

const router = Router();

router.get("/dashboard", ensureAuth, files.getDashboard);
router.post("/upload", ensureAuth, upload.single("file"), files.postUpload);

module.exports = router;