const { deleteAsset } = require("../lib/cloudinary");
const prisma = require("../lib/prisma");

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

    const files = await prisma.file.findMany({
      where: { folderId: folder.id, userId: req.user.id },
      orderBy: { uploadedAt: "desc" },
    });
    res.render("folder", { title: folder.name, folder, files });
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