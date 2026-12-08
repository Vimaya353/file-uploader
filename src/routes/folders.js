const { Router } = require("express");
const folders = require("../controllers/folderController");
const { ensureAuth } = require("../middleware/auth");

const router = Router();

router.use(ensureAuth); // protect every route in this file

router.post("/", folders.postCreate);
router.get("/:id", folders.getFolder);
router.post("/:id/rename", folders.postRename);
router.post("/:id/delete", folders.postDelete);
router.post("/:id/share", folders.postShare);
router.post("/:id/share/:shareId/delete", folders.postRevokeShare);

module.exports = router;