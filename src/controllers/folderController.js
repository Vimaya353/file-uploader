const { deleteAsset } = require("../lib/cloudinary");
const prisma = require("../lib/prisma");

// "1d", "10d", "12h" -> milliseconds (or null if invalid). Max 365 days.
function parseDuration(input) {
  const m = /^(\d+)\s*([hd])$/i.exec((input || "").trim());
  if (!m) return null;
  const n = parseInt(m[1], 10);
  const ms = n * (m[2].toLowerCase() === "h" ? 3600000 : 86400000);
  if (n < 1 || ms > 365 * 86400000) return null;
  return ms;
}

// Helper: load a folder only if it belongs to the logged-in user
async function findOwnedFolder(id, userId) {
  if (!Number.isInteger(id)) return null;
  return prisma.folder.findFirst({ where: { id, userId } });
}

// CREATE
exports.postCreate = async (req, res, next) => {
  const name = (req.body.name || "").trim();
  if (!name || name.length > 100) {
    return res.status(400).send("Folder name must be 1-100 characters.");
  }
  try {
    await prisma.folder.create({ data: { name, userId: req.user.id } });
    res.redirect("/dashboard");
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(400).send("You already have a folder with that name.");
    }
    next(err);
  }
};

// READ (one folder and its files)
exports.getFolder = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const folder = await findOwnedFolder(id, req.user.id);
    if (!folder) return res.status(404).send("Folder not found.");

    const [files, shares] = await Promise.all([
      prisma.file.findMany({
        where: { folderId: folder.id, userId: req.user.id },
        orderBy: { uploadedAt: "desc" },
      }),
      prisma.share.findMany({
        where: { folderId: folder.id, expiresAt: { gt: new Date() } },
        orderBy: { expiresAt: "asc" },
      }),
    ]);

    const baseUrl = `${req.protocol}://${req.get("host")}`;
    res.render("folder", { title: folder.name, folder, files, shares, baseUrl });
  } catch (err) {
    next(err);
  }
};

// UPDATE (rename)
exports.postRename = async (req, res, next) => {
  const name = (req.body.name || "").trim();
  if (!name || name.length > 100) {
    return res.status(400).send("Folder name must be 1-100 characters.");
  }
  try {
    const id = parseInt(req.params.id, 10);
    const folder = await findOwnedFolder(id, req.user.id);
    if (!folder) return res.status(404).send("Folder not found.");

    await prisma.folder.update({ where: { id: folder.id }, data: { name } });
    res.redirect(`/folders/${folder.id}`);
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(400).send("You already have a folder with that name.");
    }
    next(err);
  }
};

// DELETE (folder + its files, including files on disk)
exports.postDelete = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const folder = await findOwnedFolder(id, req.user.id);
    if (!folder) return res.status(404).send("Folder not found.");

    const files = await prisma.file.findMany({ where: { folderId: folder.id } });

    // Delete the DB rows first (cascade removes the File records)
    await prisma.folder.delete({ where: { id: folder.id } });

    // Then remove the physical files; ignore ones that are already gone
    await Promise.all(
  files.map((f) => deleteAsset(f.publicId, f.resourceType).catch(() => {}))
);

    res.redirect("/dashboard");
  } catch (err) {
    next(err);
  }
};

// CREATE a share link
exports.postShare = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const folder = await findOwnedFolder(id, req.user.id);
    if (!folder) return res.status(404).send("Folder not found.");

    const ms = parseDuration(req.body.duration);
    if (!ms) {
      return res
        .status(400)
        .send("Invalid duration. Use something like 12h, 1d or 10d (max 365d).");
    }

    await prisma.share.create({
      data: { folderId: folder.id, expiresAt: new Date(Date.now() + ms) },
    });
    res.redirect(`/folders/${folder.id}`);
  } catch (err) {
    next(err);
  }
};

// REVOKE a share link
exports.postRevokeShare = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    const folder = await findOwnedFolder(id, req.user.id);
    if (!folder) return res.status(404).send("Folder not found.");

    await prisma.share.deleteMany({
      where: { id: req.params.shareId, folderId: folder.id },
    });
    res.redirect(`/folders/${folder.id}`);
  } catch (err) {
    next(err);
  }
};