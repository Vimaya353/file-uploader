const prisma = require("../lib/prisma");

exports.getDashboard = async (req, res, next) => {
  try {
    const files = await prisma.file.findMany({
      where: { userId: req.user.id },
      orderBy: { uploadedAt: "desc" },
    });
    res.render("dashboard", { title: "Dashboard", files });
  } catch (err) {
    next(err);
  }
};

exports.postUpload = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).send("No file uploaded.");
    }

    await prisma.file.create({
      data: {
        originalName: req.file.originalname,
        storedName: req.file.filename,
        mimeType: req.file.mimetype,
        size: req.file.size,
        path: req.file.path,
        userId: req.user.id,
      },
    });

    res.redirect("/dashboard");
  } catch (err) {
    next(err);
  }
};