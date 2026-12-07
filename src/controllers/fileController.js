const prisma = require("../lib/prisma");
const fs = require("node:fs/promises");
const path = require("node:path");


// Helper: load a file only if it belongs to the logged-in user
async function findOwnedFile(idParam, userId) {
  const id = parseInt(idParam, 10);
  if (!Number.isInteger(id)) return null;
  return prisma.file.findFirst({
    where: { id, userId },
    include: { folder: true },
  });
}

exports.getFile = async (req, res, next) => {
  try {
    const file = await findOwnedFile(req.params.id, req.user.id);
    if (!file) return res.status(404).send("File not found.");
    res.render("file", { title: file.originalName, file });
  } catch (err) {
    next(err);
  }
};

exports.getDownload = async (req, res, next) => {
  try {
    const file = await findOwnedFile(req.params.id, req.user.id);
    if (!file) return res.status(404).send("File not found.");

    res.download(path.resolve(file.path), file.originalName, (err) => {
      if (err && !res.headersSent) {
        res.status(404).send("File is missing from storage.");
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.postDeleteFile = async (req, res, next) => {
  try {
    const file = await findOwnedFile(req.params.id, req.user.id);
    if (!file) return res.status(404).send("File not found.");

    await prisma.file.delete({ where: { id: file.id } });
    await fs.unlink(file.path).catch(() => {});

    res.redirect(file.folderId ? `/folders/${file.folderId}` : "/dashboard");
  } catch (err) {
    next(err);
  }
};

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