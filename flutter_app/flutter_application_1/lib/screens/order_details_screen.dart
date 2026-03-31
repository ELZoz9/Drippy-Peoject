import 'package:flutter/material.dart';
import '../app_state.dart';
import '../app_theme.dart';
import '../widgets/drippy_image.dart';

class OrderDetailsScreen extends StatefulWidget {
  static const route = "/order-details";

  const OrderDetailsScreen({super.key});

  @override
  State<OrderDetailsScreen> createState() => _OrderDetailsScreenState();
}

class _OrderDetailsScreenState extends State<OrderDetailsScreen> {
  bool _loading = true;
  Map<String, dynamic>? _order;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();

    final args =
        ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;

    final orderId = args?['orderId'];

    if (_loading && orderId != null) {
      _loadOrderDetails(int.tryParse(orderId.toString()) ?? 0);
    }
  }

  Future<void> _loadOrderDetails(int id) async {
    final res = await ordersService.details(id);

    if (!mounted) return;

    if (res['success'] == true && res['order'] is Map) {
      setState(() {
        _order = Map<String, dynamic>.from(res['order']);
        _loading = false;
      });
    } else {
      setState(() {
        _order = null;
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Scaffold(
        backgroundColor: DrippyColors.pageBackground,
        body: Center(child: CircularProgressIndicator()),
      );
    }

    if (_order == null) {
      return const Scaffold(
        backgroundColor: DrippyColors.pageBackground,
        body: Center(
          child: Text(
            'Order not found',
            style: TextStyle(color: DrippyColors.textPrimary),
          ),
        ),
      );
    }

    final order = _order!;
    final status = (order["status"] ?? "").toString();

    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      appBar: AppBar(
        backgroundColor: DrippyColors.headerBackground,
        foregroundColor: DrippyColors.textPrimary,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: DrippyColors.headerBackground,
        shadowColor: Colors.transparent,
        leading: IconButton(
          icon: const Icon(
            Icons.arrow_back_ios_new,
            color: DrippyColors.textPrimary,
          ),
          onPressed: () => Navigator.pop(context),
        ),
        centerTitle: true,
        title: const Text(
          "ORDER DETAILS",
          style: TextStyle(
            color: DrippyColors.textPrimary,
            fontWeight: FontWeight.w500,
            fontSize: 18,
          ),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _summaryBox(order),
            const SizedBox(height: 12),
            _deliveryCard(status, order),
            const SizedBox(height: 12),
            _deliveryInfoCard(order),
            const SizedBox(height: 12),
            if (status != "Cancelled") _paymentInfoCard(order),
            const SizedBox(height: 20),
          ],
        ),
      ),
    );
  }

  Widget _summaryBox(Map<String, dynamic> order) {
    final items = (order["items"] as List?) ?? [];
    return Container(
      width: double.infinity,
      color: DrippyColors.pageBackground,
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            (order["status"] ?? "").toString(),
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w500,
              color: DrippyColors.textPrimary,
            ),
          ),
          const SizedBox(height: 8),
          Container(height: 4, color: DrippyColors.midnightBlack),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: _infoColumn(
                  left1: "Order Summary:",
                  right1: "${items.length} Product",
                  left2: "Order Date:",
                  right2: (order["date"] ?? "").toString(),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _infoColumn(
                  left1: "Order #:",
                  right1: (order["orderNumber"] ?? "").toString(),
                  left2: "Total Amount:",
                  right2: "${_asDouble(order["grandTotal"]).toStringAsFixed(2)} EGP",
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _deliveryCard(String status, Map<String, dynamic> order) {
    final items = (order["items"] as List?) ?? [];

    return Container(
      width: double.infinity,
      color: DrippyColors.pageBackground,
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            "Delivery",
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w500,
              color: DrippyColors.textPrimary,
            ),
          ),
          const SizedBox(height: 16),
          _progressSection(status),
          const SizedBox(height: 18),
          ...items.map((item) {
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: _productRow(Map<String, dynamic>.from(item)),
            );
          }),
        ],
      ),
    );
  }

  Widget _progressSection(String status) {
    final received = true;
    final prepared = status == "Being Prepared" ||
        status == "Shipped" ||
        status == "Delivered";
    final shipped = status == "Shipped" || status == "Delivered";
    final delivered = status == "Delivered";
    final isCancelled = status == "Cancelled";

    return Column(
      children: [
        Row(
          children: [
            _progressCircle(received, isCancelled),
            _progressLine(),
            _progressCircle(prepared, isCancelled),
            _progressLine(),
            _progressCircle(shipped, isCancelled),
            _progressLine(),
            _progressCircle(delivered, isCancelled),
          ],
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            _progressLabel("Your order has\nbeen received"),
            _progressLabel("Being Prepared"),
            _progressLabel("Shipped"),
            _progressLabel("Delivered"),
          ],
        ),
      ],
    );
  }

  Widget _progressCircle(bool active, bool isCancelled) {
    if (isCancelled) {
      return Container(
        width: 18,
        height: 18,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          border: Border.all(color: DrippyColors.deepSlateGray),
          color: DrippyColors.pageBackground,
        ),
      );
    }

    return Container(
      width: 18,
      height: 18,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        border: Border.all(color: DrippyColors.midnightBlack),
        color: active
            ? DrippyColors.midnightBlack
            : DrippyColors.cardBackground,
      ),
      child: active
          ? const Center(
              child: CircleAvatar(
                radius: 3,
                backgroundColor: DrippyColors.cardBackground,
              ),
            )
          : null,
    );
  }

  Widget _progressLine() {
    return Expanded(
      child: Container(height: 1, color: DrippyColors.midnightBlack),
    );
  }

  Widget _progressLabel(String text) {
    return Expanded(
      child: Padding(
        padding: const EdgeInsets.only(top: 2),
        child: Text(
          text,
          textAlign: TextAlign.center,
          style: const TextStyle(
            fontSize: 10,
            color: DrippyColors.textPrimary,
          ),
        ),
      ),
    );
  }

  Widget _productRow(Map<String, dynamic> item) {
    final price = _asDouble(item["price"]);
    final image = (item["image"] ?? '').toString().trim();
    final imagePath = image.isEmpty ? 'assets/banner1.png' : image;

    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 82,
          height: 110,
          clipBehavior: Clip.antiAlias,
          decoration: const BoxDecoration(
            color: DrippyColors.surfaceSoft,
          ),
          child: drippyImage(imagePath, fit: BoxFit.cover),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                (item["name"] ?? '').toString(),
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w400,
                  color: DrippyColors.textPrimary,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                "${price.toStringAsFixed(0)} EGP",
                style: const TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.w500,
                  color: DrippyColors.textPrimary,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                (item["color"] ?? '').toString(),
                style: const TextStyle(
                  fontSize: 14,
                  color: DrippyColors.textPrimary,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                (item["size"] ?? '').toString(),
                style: const TextStyle(
                  fontSize: 14,
                  color: DrippyColors.textPrimary,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                "Quantity: ${item["qty"] ?? 1}",
                style: const TextStyle(
                  fontSize: 14,
                  color: DrippyColors.textPrimary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _deliveryInfoCard(Map<String, dynamic> order) {
    return Container(
      width: double.infinity,
      color: DrippyColors.pageBackground,
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            "Delivery Information",
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w500,
              color: DrippyColors.textPrimary,
            ),
          ),
          const SizedBox(height: 10),
          Text(
            "Delivery Address: ${(order["deliveryAddress"] ?? "").toString()}",
            style: const TextStyle(
              fontSize: 14,
              color: DrippyColors.textPrimary,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            "City: ${(order["city"] ?? "").toString()}",
            style: const TextStyle(
              fontSize: 14,
              color: DrippyColors.textPrimary,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            "Phone: ${(order["phone"] ?? "").toString()}",
            style: const TextStyle(
              fontSize: 14,
              color: DrippyColors.textPrimary,
            ),
          ),
        ],
      ),
    );
  }

  Widget _paymentInfoCard(Map<String, dynamic> order) {
    final subtotal = _asDouble(order["subtotal"]);
    final shipment = _asDouble(order["shipment"]);
    final discount = _asDouble(order["discount"]);
    final grandTotal = _asDouble(order["grandTotal"]);

    return Container(
      width: double.infinity,
      color: DrippyColors.pageBackground,
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            "Payment Information",
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w500,
              color: DrippyColors.textPrimary,
            ),
          ),
          const SizedBox(height: 10),
          _paymentRow(
            "Payment Method:",
            (order["paymentMethod"] ?? "Cash On Delivery").toString(),
          ),
          const SizedBox(height: 8),
          _paymentRow("Subtotal:", "${subtotal.toStringAsFixed(2)} EGP"),
          const SizedBox(height: 8),
          _paymentRow("Shipment", "${shipment.toStringAsFixed(2)} EGP"),
          const SizedBox(height: 8),
          _paymentRow("Discount Code", "-${discount.toStringAsFixed(2)} EGP"),
          const SizedBox(height: 8),
          _paymentRow(
            "Total:",
            "${grandTotal.toStringAsFixed(2)} EGP",
            bold: true,
          ),
        ],
      ),
    );
  }

  Widget _paymentRow(String left, String right, {bool bold = false}) {
    return Row(
      children: [
        Text(
          left,
          style: TextStyle(
            fontSize: 14,
            fontWeight: bold ? FontWeight.w600 : FontWeight.w400,
            color: DrippyColors.textPrimary,
          ),
        ),
        const Spacer(),
        Text(
          right,
          style: TextStyle(
            fontSize: 14,
            fontWeight: bold ? FontWeight.w700 : FontWeight.w400,
            color: DrippyColors.textPrimary,
          ),
        ),
      ],
    );
  }

  Widget _infoColumn({
    required String left1,
    required String right1,
    required String left2,
    required String right2,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Text(left1, style: _smallText()),
            const SizedBox(width: 4),
            Expanded(
              child: Text(
                right1,
                style: _smallText(),
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        Row(
          children: [
            Text(left2, style: _smallText()),
            const SizedBox(width: 4),
            Expanded(
              child: Text(
                right2,
                style: _smallText(),
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
      ],
    );
  }

  TextStyle _smallText() {
    return const TextStyle(
      fontSize: 11,
      color: DrippyColors.textPrimary,
    );
  }

  double _asDouble(dynamic value) {
    if (value is num) return value.toDouble();
    return double.tryParse(value.toString()) ?? 0.0;
  }
}