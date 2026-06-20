const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

const processImage = async (inputPath, albumId) => {
  const filename = path.basename(inputPath);
  const thumbDir = `uploads/thumbnails/${albumId}`;
  const previewDir = `uploads/previews/${albumId}`;

  ensureDir(thumbDir);
  ensureDir(previewDir);

  const thumbnailPath = `${thumbDir}/thumb_${filename}`;
  const previewPath = `${previewDir}/preview_${filename}`;

  await sharp(inputPath)
    .resize(300, 200, {
      fit: 'cover',
      position: 'center',
    })
    .jpeg({ quality: 80 })
    .toFile(thumbnailPath);

  const metadata = await sharp(inputPath).metadata();

  await sharp(inputPath)
    .resize(1200, null, {
      fit: 'inside',
      withoutEnlargement: true,
    })
    .jpeg({ quality: 85 })
    .toFile(previewPath);

  return {
    thumbnailPath,
    previewPath,
    width: metadata.width,
    height: metadata.height,
    size: metadata.size,
    mimeType: metadata.format,
  };
};

module.exports = { processImage };
