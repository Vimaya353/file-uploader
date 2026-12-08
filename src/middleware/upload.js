const path = require("node:path");
const multer = require("multer");

const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

// Allowed MIME type -> allowed extensions
const ALLOWED = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/gif": [".gif"],
  "image/webp": [".webp"],
  "application/pdf": [".pdf"],
  "text/plain": [".txt"],
  "text/csv": [".csv"],
  "application/zip": [".zip"],
  "application/msword": [".doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
};

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedExts = ALLOWED[file.mimetype];

  if (!allowedExts || !allowedExts.includes(ext)) {
    const err = new Error("That file type is not allowed.");
    err.code = "INVALID_FILE_TYPE";
    return cb(err);
  }
  cb(null, true);
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE, files: 1 },
  fileFilter,
});

// Wrapper: runs Multer and turns its errors into friendly messages
function uploadSingle(fieldName) {
  const handler = upload.single(fieldName);

  return (req, res, next) => {
    handler(req, res, (err) => {
      if (!err) return next();

      let message = "Upload failed. Please try again.";
      if (err.code === "LIMIT_FILE_SIZE") {
        message = "File is too large. The maximum size is 10 MB.";
      } else if (err.code === "INVALID_FILE_TYPE") {
        message = err.message;
      } else if (err.code === "LIMIT_UNEXPECTED_FILE") {
        message = "Unexpected file field.";
      }

      req.session.uploadError = message;
      // Go back to where the upload form was
      res.redirect(req.get("Referer") || "/dashboard");
    });
  };
}

module.exports = { uploadSingle, ALLOWED, MAX_SIZE };