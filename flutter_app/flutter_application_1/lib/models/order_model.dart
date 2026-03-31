class OrderModel {
  final int id;
  final String status;
  final double totalAmount;
  final String shippingAddress;
  final String shippingCity;
  final String shippingPhone;
  final DateTime createdAt;
  final List<OrderItemModel> items;

  OrderModel({
    required this.id,
    required this.status,
    required this.totalAmount,
    required this.shippingAddress,
    required this.shippingCity,
    required this.shippingPhone,
    required this.createdAt,
    required this.items,
  });
}

class OrderItemModel {
  final int productId;
  final String productName;
  final String? imageUrl;
  final int quantity;
  final double price;
  final String? size;
  final String? color;

  OrderItemModel({
    required this.productId,
    required this.productName,
    this.imageUrl,
    required this.quantity,
    required this.price,
    this.size,
    this.color,
  });
}