const { Router } = require("express");
const files = require("../controllers/fileController");
const { uploadSingle } = require("../middleware/upload");
const { ensureAuth } = require("../middleware/auth");

const router = Router();

router.get("/dashboard", ensureAuth, files.getDashboard);
router.post("/upload", ensureAuth, uploadSingle("file"), files.postUpload);

router.get("/files/:id", ensureAuth, files.getFile);
router.get("/files/:id/download", ensureAuth, files.getDownload);
router.post("/files/:id/delete", ensureAuth, files.postDeleteFile);

module.exports = router;