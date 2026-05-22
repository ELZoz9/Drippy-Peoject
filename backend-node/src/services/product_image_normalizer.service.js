const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const DISPLAY_SIZE = 1400;

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

async function normalizeProductImageForDisplay({
  inputPath,
  outputDir,
  baseName,
}) {
  ensureDir(outputDir);

  const outputFileName = `${baseName}-display.webp`;
  const outputPath = path.join(outputDir, outputFileName);

  await sharp(inputPath)
    .rotate()
    .resize(DISPLAY_SIZE, DISPLAY_SIZE, {
      fit: 'inside',
      withoutEnlargement: true,
  })
    .webp({
      quality: 92,
      effort: 4,
    })
    .toFile(outputPath);

  return {
    outputFileName,
    outputPath,
  };
}

module.exports = {
  normalizeProductImageForDisplay,
};
