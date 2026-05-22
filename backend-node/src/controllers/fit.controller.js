const {
  recommendProductSize,
} = require('../services/fit_recommendation.service');

const recommendProduct = async (req, res) => {
  try {
    const productId = Number(req.params.productId);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid productId is required',
      });
    }

    const result = await recommendProductSize(
      productId,
      req.body?.userProfile,
      { debug: req.body?.debug === true }
    );

    return res.json(result);
  } catch (error) {
    const statusCode = error.statusCode || 500;

    console.error('FIT RECOMMEND PRODUCT ERROR:', error);
    return res.status(statusCode).json({
      success: false,
      message:
        statusCode === 500
          ? 'Server error while recommending product size'
          : error.message,
      error: error.message,
    });
  }
};

module.exports = {
  recommendProduct,
};
