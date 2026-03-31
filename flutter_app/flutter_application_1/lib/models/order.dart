class Order {
  final int id;
  final String status;
  final String date;
  final double total;

  Order({
    required this.id,
    required this.status,
    required this.date,
    required this.total,
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    return Order(
      id: json['id'],
      status: json['status'],
      date: json['created_at'],
      total: double.tryParse(json['total'].toString()) ?? 0,
    );
  }
}