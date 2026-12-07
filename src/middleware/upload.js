const multer = require("multer");

const upload = multer({
  storage: multer.memoryStorage(), // file lives in req.file.buffer
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

module.exports = upload;