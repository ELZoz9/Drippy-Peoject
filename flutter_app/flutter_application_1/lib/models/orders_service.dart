import '../models/order_model.dart';

class OrdersService {
  static final List<OrderModel> _orders = [];

  Future<List<OrderModel>> listOrders() async {
    await Future.delayed(const Duration(milliseconds: 250));
    return List<OrderModel>.from(_orders.reversed);
  }

  Future<OrderModel> createOrder({
    required String fullName,
    required String phone,
    required String city,
    required String address,
    required String paymentMethod,
    required double subtotal,
    required double deliveryFee,
    required List<OrderItemModel> items,
  }) async {
    await Future.delayed(const Duration(milliseconds: 250));

    final total = subtotal + deliveryFee;

    final order = OrderModel(
      id: DateTime.now().millisecondsSinceEpoch,
      status: paymentMethod == 'visa' ? 'pending' : 'pending',
      totalAmount: total,
      shippingAddress: address,
      shippingCity: city,
      shippingPhone: phone,
      createdAt: DateTime.now(),
      items: items,
    );

    _orders.add(order);
    return order;
  }

  Future<OrderModel?> getOrderById(int id) async {
    await Future.delayed(const Duration(milliseconds: 150));
    try {
      return _orders.firstWhere((o) => o.id == id);
    } catch (_) {
      return null;
    }
  }
}