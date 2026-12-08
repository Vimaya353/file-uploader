const { Router } = require("express");
const share = require("../controllers/shareController");

const router = Router();

router.get("/:id", share.getShare);
router.get("/:id/files/:fileId/download", share.getShareDownload);

module.exports = router;