const { Readable } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const prisma = require("../lib/prisma");

// Returns the share (with its folder) only if it exists and hasn't expired
async function findActiveShare(id) {
  const share = await prisma.share.findUnique({
    where: { id },
    include: { folder: true },
  });
  if (!share || share.expiresAt <= new Date()) return null;
  return share;
}

function expired(res) {
  return res
    .status(404)
    .render("share-expired", { title: "Link unavailable" });
}

exports.getShare = async (req, res, next) => {
  try {
    const share = await findActiveShare(req.params.id);
    if (!share) return expired(res);

    const files = await prisma.file.findMany({
      where: { folderId: share.folderId },
      orderBy: { uploadedAt: "desc" },
    });
    res.render("share", {
      title: share.folder.name,
      folder: share.folder,
      files,
      share,
    });
  } catch (err) {
    next(err);
  }
};

exports.getShareDownload = async (req, res, next) => {
  try {
    const share = await findActiveShare(req.params.id);
    if (!share) return expired(res);

    const fileId = parseInt(req.params.fileId, 10);
    if (!Number.isInteger(fileId)) return res.status(404).send("File not found.");

    // The file must belong to the SHARED folder
    const file = await prisma.file.findFirst({
      where: { id: fileId, folderId: share.folderId },
    });
    if (!file) return res.status(404).send("File not found.");

    const upstream = await fetch(file.url);
    if (!upstream.ok) {
      return res.status(502).send("Could not retrieve the file from storage.");
    }
    res.attachment(file.originalName);
    await pipeline(Readable.fromWeb(upstream.body), res);
  } catch (err) {
    next(err);
  }
};