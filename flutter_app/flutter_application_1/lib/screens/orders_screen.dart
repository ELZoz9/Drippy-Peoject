import 'package:flutter/material.dart';
import '../app_state.dart';
import '../app_theme.dart';
import 'order_details_screen.dart';
import '../widgets/drippy_image.dart';

class OrdersScreen extends StatefulWidget {
  static const route = "/orders";

  const OrdersScreen({super.key});

  @override
  State<OrdersScreen> createState() => _OrdersScreenState();
}

enum OrdersTab { all, open, cancelled }

class _OrdersScreenState extends State<OrdersScreen> {
  OrdersTab selectedTab = OrdersTab.all;
  bool _loading = true;
  List<Map<String, dynamic>> _orders = [];

  @override
  void initState() {
    super.initState();
    _loadOrders();
  }

  Future<void> _loadOrders() async {
    try {
      final res = await ordersService.list();

      if (!mounted) return;

      if (res['success'] == true && res['orders'] is List) {
        setState(() {
          _orders = (res['orders'] as List)
              .whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .toList();
          _loading = false;
        });
      } else {
        setState(() {
          _orders = [];
          _loading = false;
        });
      }
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _orders = [];
        _loading = false;
      });
    }
  }

  List<Map<String, dynamic>> get filteredOrders {
    switch (selectedTab) {
      case OrdersTab.open:
        return _orders.where((o) {
          final status = (o["status"] ?? "").toString();
          return status == "Being Prepared" ||
              status == "Shipped" ||
              status == "Pending Payment";
        }).toList();

      case OrdersTab.cancelled:
        return _orders
            .where((o) => (o["status"] ?? "").toString() == "Cancelled")
            .toList();

      case OrdersTab.all:
        return _orders;
    }
  }

  bool get showEmptyState => filteredOrders.isEmpty;

  String _formatTotal(dynamic total) {
    final value = total is num
        ? total.toDouble()
        : double.tryParse(total?.toString() ?? '') ?? 0.0;
    return '${value.toStringAsFixed(2)} EGP';
  }

  String _formatDate(dynamic value) {
    final raw = value?.toString() ?? '';
    if (raw.isEmpty) return '';

    try {
      final dt = DateTime.parse(raw).toLocal();
      final year = dt.year.toString().padLeft(4, '0');
      final month = dt.month.toString().padLeft(2, '0');
      final day = dt.day.toString().padLeft(2, '0');
      final hour = dt.hour.toString().padLeft(2, '0');
      final minute = dt.minute.toString().padLeft(2, '0');
      return '$year-$month-$day $hour:$minute';
    } catch (_) {
      return raw;
    }
  }

  int _productsCount(Map<String, dynamic> order) {
    final value = order["productsCount"] ??
        order["itemsCount"] ??
        order["items_count"] ??
        0;

    if (value is int) return value;
    return int.tryParse(value.toString()) ?? 0;
  }

  String _orderImage(Map<String, dynamic> order) {
    final candidates = [
      order["imageUrl"],
      order["image_url"],
      order["productImage"],
      order["product_image"],
      order["firstItemImage"],
      order["first_item_image"],
    ];

    for (final item in candidates) {
      final value = (item ?? '').toString().trim();
      if (value.isNotEmpty) return value;
    }

    return 'assets/banner1.png';
  }

  @override
  Widget build(BuildContext context) {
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
          "MY ORDERS",
          style: TextStyle(
            color: DrippyColors.textPrimary,
            fontWeight: FontWeight.w500,
            fontSize: 18,
          ),
        ),
      ),
      body: Column(
        children: [
          const SizedBox(height: 8),
          _tabs(),
          const SizedBox(height: 12),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : showEmptyState
                    ? _emptyState()
                    : RefreshIndicator(
                        onRefresh: _loadOrders,
                        child: _ordersList(),
                      ),
          ),
        ],
      ),
    );
  }

  Widget _tabs() {
    return Container(
      color: DrippyColors.pageBackground,
      child: Row(
        children: [
          _tabItem("All Orders", OrdersTab.all),
          _tabItem("Open Orders", OrdersTab.open),
          _tabItem("Cancelled Orders", OrdersTab.cancelled),
        ],
      ),
    );
  }

  Widget _tabItem(String title, OrdersTab tab) {
    final isSelected = selectedTab == tab;

    return Expanded(
      child: InkWell(
        onTap: () {
          setState(() {
            selectedTab = tab;
          });
        },
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 14),
              child: Text(
                title,
                style: TextStyle(
                  fontSize: 12,
                  color: DrippyColors.textPrimary.withOpacity(0.85),
                  fontWeight: FontWeight.w400,
                ),
              ),
            ),
            Container(
              height: 2,
              color: isSelected
                  ? DrippyColors.midnightBlack
                  : DrippyColors.borderSoft,
            ),
          ],
        ),
      ),
    );
  }

  Widget _emptyState() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 30),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(
              Icons.shopping_bag_outlined,
              size: 90,
              color: DrippyColors.textPrimary,
            ),
            const SizedBox(height: 16),
            const Text(
              "You don’t have any order yet",
              style: TextStyle(
                fontSize: 16,
                color: DrippyColors.textPrimary,
              ),
            ),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              height: 48,
              child: ElevatedButton(
                onPressed: () => Navigator.pop(context),
                style: ElevatedButton.styleFrom(
                  backgroundColor: DrippyColors.buttonPrimary,
                  foregroundColor: DrippyColors.buttonPrimaryText,
                  shape: const RoundedRectangleBorder(
                    borderRadius: BorderRadius.zero,
                  ),
                ),
                child: const Text(
                  "START SHOPPING",
                  style: TextStyle(
                    letterSpacing: 0.5,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _ordersList() {
    return ListView.separated(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      itemCount: filteredOrders.length,
      separatorBuilder: (_, __) => const SizedBox(height: 14),
      itemBuilder: (context, index) {
        final order = filteredOrders[index];
        return _orderCard(order);
      },
    );
  }

  Widget _orderCard(Map<String, dynamic> order) {
    final productsCount = _productsCount(order);
    final orderImage = _orderImage(order);

    return Container(
      padding: const EdgeInsets.all(12),
      color: DrippyColors.pageBackground,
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
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: _infoColumn(
                  left1: "Order Summary:",
                  right1: "$productsCount Product",
                  left2: "Order Date:",
                  right2: _formatDate(order["date"]),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _infoColumn(
                  left1: "Order #:",
                  right1: (order["orderNumber"] ?? "").toString(),
                  left2: "Total Amount:",
                  right2: _formatTotal(order["total"]),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Container(
                width: 48,
                height: 58,
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  color: DrippyColors.surfaceSoft,
                  borderRadius: BorderRadius.circular(4),
                ),
                child: drippyImage(orderImage, fit: BoxFit.cover),
              ),
              const Spacer(),
              InkWell(
                onTap: () {
                  Navigator.pushNamed(
                    context,
                    OrderDetailsScreen.route,
                    arguments: {
                      'orderId': order['id'],
                    },
                  );
                },
                child: const Row(
                  children: [
                    Text(
                      "Order Details",
                      style: TextStyle(
                        fontSize: 13,
                        color: DrippyColors.navyBlue,
                        decoration: TextDecoration.underline,
                      ),
                    ),
                    SizedBox(width: 4),
                    Icon(
                      Icons.arrow_forward_ios,
                      size: 12,
                      color: DrippyColors.textPrimary,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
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
}