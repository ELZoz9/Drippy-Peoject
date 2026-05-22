const axios = require('axios');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');

function getRequiredEnv(name) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`${name} is missing in .env`);
  }
  return value.trim();
}

const vfrResultsDir = path.join(__dirname, '..', '..', 'uploads', 'vfr-results');
fs.mkdirSync(vfrResultsDir, { recursive: true });
const vfrGarmentsDir = path.join(__dirname, '..', '..', 'uploads', 'vfr-garments');
fs.mkdirSync(vfrGarmentsDir, { recursive: true });

function normalizePublicImageUrl(rawUrl) {
  const value = (rawUrl || '').toString().trim();
  if (!value) return '';

  const publicBaseUrl = getRequiredEnv('PUBLIC_BASE_URL').replace(/\/+$/, '');

  if (value.startsWith('http://localhost:5000')) {
    return value.replace('http://localhost:5000', publicBaseUrl);
  }

  if (value.startsWith('http://127.0.0.1:5000')) {
    return value.replace('http://127.0.0.1:5000', publicBaseUrl);
  }

  if (value.startsWith('http://10.0.2.2:5000')) {
    return value.replace('http://10.0.2.2:5000', publicBaseUrl);
  }

  if (value.startsWith('/')) {
    return `${publicBaseUrl}${value}`;
  }

  if (value.startsWith('uploads/')) {
    return `${publicBaseUrl}/${value}`;
  }

  return value;
}

function getPixaBaseUrl() {
  return (
    process.env.PIXA_BASE_URL || 'https://api.developer.pixelcut.ai'
  ).trim().replace(/\/+$/, '');
}

function getPixaHeaders() {
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-API-Key': getRequiredEnv('PIXA_API_KEY'),
  };
}

function getTryOnTimeoutMs() {
  const parsed = Number(process.env.PIXA_TRY_ON_TIMEOUT_MS || 120000);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 120000;
}

function getRemoveBackgroundTimeoutMs() {
  const parsed = Number(process.env.PIXA_REMOVE_BACKGROUND_TIMEOUT_MS || 120000);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 120000;
}

function getDownloadTimeoutMs() {
  const parsed = Number(process.env.PIXA_DOWNLOAD_TIMEOUT_MS || 120000);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 120000;
}

function getExtensionFromContentType(contentType) {
  const normalized = (contentType || '').toLowerCase();

  if (normalized.includes('image/png')) return '.png';
  if (normalized.includes('image/jpeg')) return '.jpg';
  if (normalized.includes('image/jpg')) return '.jpg';
  if (normalized.includes('image/webp')) return '.webp';

  return '';
}

function getExtensionFromUrl(rawUrl) {
  try {
    const pathname = new URL(rawUrl).pathname || '';
    const ext = path.extname(pathname).toLowerCase();

    if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
      return ext === '.jpeg' ? '.jpg' : ext;
    }
  } catch (error) {
    return '';
  }

  return '';
}

function getUploadsPathname(rawUrl) {
  const value = (rawUrl || '').toString().trim();

  if (!value) return '';

  if (value.startsWith('/uploads/')) {
    return value;
  }

  try {
    const parsed = new URL(normalizePublicImageUrl(value));
    return parsed.pathname || '';
  } catch (error) {
    return '';
  }
}

async function ensurePixaCompatibleGarmentImageUrl(rawUrl) {
  const originalGarmentUrl = (rawUrl || '').toString().trim();
  const uploadsPathname = getUploadsPathname(originalGarmentUrl);

  console.info(
    `VFR GARMENT INPUT original_url=${originalGarmentUrl || 'N/A'}`
  );

  if (!originalGarmentUrl) {
    console.info('VFR GARMENT INPUT conversion_needed=false reason=missing_url');
    return '';
  }

  if (!uploadsPathname.startsWith('/uploads/')) {
    console.info('VFR GARMENT INPUT conversion_needed=false reason=non_local_url');
    return normalizePublicImageUrl(originalGarmentUrl);
  }

  const extension = path.extname(uploadsPathname).toLowerCase();

  if (extension !== '.webp') {
    console.info(
      `VFR GARMENT INPUT conversion_needed=false reason=extension_${extension || 'unknown'}`
    );
    return normalizePublicImageUrl(uploadsPathname);
  }

  const localInputPath = path.join(
    __dirname,
    '..',
    '..',
    uploadsPathname.replace(/^\/+/, '')
  );

  const outputFileName = `vfr-garment-${Date.now()}-${crypto.randomUUID()}.jpg`;
  const outputPath = path.join(vfrGarmentsDir, outputFileName);

  await sharp(localInputPath)
    .rotate()
    .jpeg({
      quality: 92,
      mozjpeg: true,
    })
    .toFile(outputPath);

  const convertedPublicUrl = normalizePublicImageUrl(
    `/uploads/vfr-garments/${outputFileName}`
  );

  console.info(
    `VFR GARMENT INPUT conversion_needed=true converted_url=${convertedPublicUrl}`
  );

  return convertedPublicUrl;
}

async function downloadResultImageToLocal(resultImageUrl) {
  const normalizedUrl = normalizePublicImageUrl(resultImageUrl);

  if (!normalizedUrl) {
    throw new Error('Result image URL is missing');
  }

  const response = await axios.get(normalizedUrl, {
    responseType: 'arraybuffer',
    timeout: getDownloadTimeoutMs(),
  });

  const contentType = response.headers['content-type'] || '';
  const extension =
    getExtensionFromContentType(contentType) ||
    getExtensionFromUrl(normalizedUrl) ||
    '.png';

  const fileName = `vfr-result-${Date.now()}-${crypto.randomUUID()}${extension}`;
  const filePath = path.join(vfrResultsDir, fileName);

  fs.writeFileSync(filePath, Buffer.from(response.data));

  return normalizePublicImageUrl(`/uploads/vfr-results/${fileName}`);
}

async function callPixaTryOn({ personImageUrl, garmentImageUrl }) {
  const baseUrl = getPixaBaseUrl();

  const payload = {
    person_image_url: personImageUrl,
    garment_image_url: garmentImageUrl,
    preprocess_garment: 'true',
    remove_background: 'false',
    wait_for_result: 'true',
  };

  try {
    const response = await axios.post(`${baseUrl}/v1/try-on`, payload, {
      headers: getPixaHeaders(),
      timeout: getTryOnTimeoutMs(),
    });

    const resultUrl = response.data?.result_url?.toString().trim();

    if (!resultUrl) {
      throw new Error('Pixa did not return result_url');
    }

    return resultUrl;
  } catch (error) {
    const apiMessage =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message;

    throw new Error(`Pixa try-on failed: ${apiMessage}`);
  }
}

async function callPixaRemoveBackground({ imageUrl }) {
  const normalizedImageUrl = normalizePublicImageUrl(imageUrl);
  const baseUrl = getPixaBaseUrl();

  if (!normalizedImageUrl) {
    throw new Error('Image URL is missing for remove-background');
  }

  const payload = {
    image_url: normalizedImageUrl,
    format: 'png',
  };

  try {
    const response = await axios.post(`${baseUrl}/v1/remove-background`, payload, {
      headers: getPixaHeaders(),
      timeout: getRemoveBackgroundTimeoutMs(),
    });

    const resultUrl = response.data?.result_url?.toString().trim();

    if (!resultUrl) {
      throw new Error('Pixa did not return result_url');
    }

    return resultUrl;
  } catch (error) {
    const apiMessage =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message;

    throw new Error(`Pixa remove-background failed: ${apiMessage}`);
  }
}

async function runTryOnWorkflow({
  bodyImageUrl,
  topImageUrl,
  bottomImageUrl,
  onePieceImageUrl,
}) {
  let currentPersonImageUrl = normalizePublicImageUrl(bodyImageUrl);
  const top = await ensurePixaCompatibleGarmentImageUrl(topImageUrl);
  const bottom = await ensurePixaCompatibleGarmentImageUrl(bottomImageUrl);
  const onePiece = await ensurePixaCompatibleGarmentImageUrl(onePieceImageUrl);

  if (!currentPersonImageUrl) {
    throw new Error('Body image URL is missing');
  }

  let tryOnResultImageUrl = '';

  if (onePiece) {
    tryOnResultImageUrl = await callPixaTryOn({
      personImageUrl: currentPersonImageUrl,
      garmentImageUrl: onePiece,
    });
  } else {
    if (top) {
      currentPersonImageUrl = await callPixaTryOn({
        personImageUrl: currentPersonImageUrl,
        garmentImageUrl: top,
      });
    }

    if (bottom) {
      currentPersonImageUrl = await callPixaTryOn({
        personImageUrl: currentPersonImageUrl,
        garmentImageUrl: bottom,
      });
    }

    if (!top && !bottom) {
      throw new Error('No garment image was provided');
    }

    tryOnResultImageUrl = currentPersonImageUrl;
  }

  try {
    const removedBackgroundImageUrl = await callPixaRemoveBackground({
      imageUrl: tryOnResultImageUrl,
    });

    const localResultImageUrl = await downloadResultImageToLocal(
      removedBackgroundImageUrl
    );

    return {
      resultImageUrl: localResultImageUrl,
      usedBackgroundRemoval: true,
      fallbackToOriginal: false,
    };
  } catch (error) {
    const localFallbackResultImageUrl = await downloadResultImageToLocal(
      tryOnResultImageUrl
    );

    return {
      resultImageUrl: localFallbackResultImageUrl,
      usedBackgroundRemoval: false,
      fallbackToOriginal: true,
      backgroundRemovalError: error.message,
    };
  }
}

module.exports = {
  normalizePublicImageUrl,
  runTryOnWorkflow,
};
