import '../models/product.dart';

class CartItem {
  final Product product;
  int qty;
  final String? selectedSize;
  final String? selectedColor;

  CartItem({
    required this.product,
    this.qty = 1,
    this.selectedSize,
    this.selectedColor,
  });

  double get lineTotal => product.basePrice * qty;

  String get cartKey {
    final sizePart = selectedSize?.toString().trim() ?? '';
    final colorPart = selectedColor?.toString().trim() ?? '';

    return [product.id.toString(), sizePart, colorPart].join('__');
  }
}