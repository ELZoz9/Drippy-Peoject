const app = require('./app');
const couponRoutes = require("./routes/coupon.routes");

const PORT = process.env.PORT || 5000;

app.use("/api/admin/coupons", couponRoutes);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});