const axios = require('axios');

function getRequiredEnv(name) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`${name} is missing in .env`);
  }
  return value.trim();
}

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

async function callPixaTryOn({ personImageUrl, garmentImageUrl }) {
  const apiKey = getRequiredEnv('PIXA_API_KEY');
  const baseUrl = (
    process.env.PIXA_BASE_URL || 'https://api.developer.pixelcut.ai'
  ).trim().replace(/\/+$/, '');

  const payload = {
    person_image_url: personImageUrl,
    garment_image_url: garmentImageUrl,
    preprocess_garment: 'true',
    remove_background: 'false',
    wait_for_result: 'true',
  };

  try {
    const response = await axios.post(`${baseUrl}/v1/try-on`, payload, {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-API-Key': apiKey,
      },
      timeout: 120000,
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

async function runTryOnWorkflow({
  bodyImageUrl,
  topImageUrl,
  bottomImageUrl,
  onePieceImageUrl,
}) {
  let currentPersonImageUrl = normalizePublicImageUrl(bodyImageUrl);
  const top = normalizePublicImageUrl(topImageUrl);
  const bottom = normalizePublicImageUrl(bottomImageUrl);
  const onePiece = normalizePublicImageUrl(onePieceImageUrl);

  if (!currentPersonImageUrl) {
    throw new Error('Body image URL is missing');
  }

  if (onePiece) {
    return await callPixaTryOn({
      personImageUrl: currentPersonImageUrl,
      garmentImageUrl: onePiece,
    });
  }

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

  return currentPersonImageUrl;
}

module.exports = {
  normalizePublicImageUrl,
  runTryOnWorkflow,
};