const { Readable } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const prisma = require("../lib/prisma");
const { uploadBuffer, deleteAsset } = require("../lib/cloudinary");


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

    const upstream = await fetch(file.url);
    if (!upstream.ok) {
      return res.status(502).send("Could not retrieve the file from storage.");
    }

    res.attachment(file.originalName); // sets Content-Disposition with the original name
    await pipeline(Readable.fromWeb(upstream.body), res);
  } catch (err) {
    next(err);
  }
};

exports.postDeleteFile = async (req, res, next) => {
  try {
    const file = await findOwnedFile(req.params.id, req.user.id);
    if (!file) return res.status(404).send("File not found.");

    await prisma.file.delete({ where: { id: file.id } });
    await deleteAsset(file.publicId, file.resourceType).catch(() => {});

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

    // Validate the folder BEFORE uploading, so we never create orphan uploads
    let folderId = null;
    if (req.body.folderId) {
      const id = parseInt(req.body.folderId, 10);
      const folder = Number.isInteger(id)
        ? await prisma.folder.findFirst({ where: { id, userId: req.user.id } })
        : null;
      if (!folder) return res.status(400).send("Invalid folder.");
      folderId = folder.id;
    }

    const result = await uploadBuffer(req.file.buffer, {
      folder: `file-uploader/user-${req.user.id}`,
      resource_type: "auto",
    });

    try {
      await prisma.file.create({
        data: {
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          size: req.file.size,
          url: result.secure_url,
          publicId: result.public_id,
          resourceType: result.resource_type,
          userId: req.user.id,
          folderId,
        },
      });
    } catch (dbErr) {
      // DB failed: don't leave an orphan in the cloud
      await deleteAsset(result.public_id, result.resource_type).catch(() => {});
      throw dbErr;
    }

    res.redirect(folderId ? `/folders/${folderId}` : "/dashboard");
  } catch (err) {
    next(err);
  }
};