const prisma = require("../lib/prisma");

exports.getDashboard = async (req, res, next) => {
  try {
    const [folders, files] = await Promise.all([
      prisma.folder.findMany({
        where: { userId: req.user.id },
        orderBy: { name: "asc" },
      }),
      // Only top-level files (not in any folder)
      prisma.file.findMany({
        where: { userId: req.user.id, folderId: null },
        orderBy: { uploadedAt: "desc" },
      }),
    ]);
    res.render("dashboard", { title: "Dashboard", folders, files });
  } catch (err) {
    next(err);
  }
};

exports.postUpload = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).send("No file uploaded.");
    }

    // Optional folder: must exist AND belong to this user
    let folderId = null;
    if (req.body.folderId) {
      const id = parseInt(req.body.folderId, 10);
      const folder = Number.isInteger(id)
        ? await prisma.folder.findFirst({ where: { id, userId: req.user.id } })
        : null;
      if (!folder) return res.status(400).send("Invalid folder.");
      folderId = folder.id;
    }

    await prisma.file.create({
      data: {
        originalName: req.file.originalname,
        storedName: req.file.filename,
        mimeType: req.file.mimetype,
        size: req.file.size,
        path: req.file.path,
        userId: req.user.id,
        folderId,
      },
    });

    res.redirect(folderId ? `/folders/${folderId}` : "/dashboard");
  } catch (err) {
    next(err);
  }
};