import 'package:flutter/foundation.dart';
import '../models/product.dart';
import 'cart_item.dart';

class CartController extends ChangeNotifier {
  final Map<String, CartItem> _items = {};

  List<CartItem> get items => _items.values.toList();

  int get totalQty => _items.values.fold(0, (sum, it) => sum + it.qty);

  double get subtotal =>
      _items.values.fold(0.0, (sum, it) => sum + it.lineTotal);

  String _makeKey(
    Product p, {
    String? selectedSize,
    String? selectedColor,
  }) {
    final sizePart = selectedSize?.toString().trim() ?? '';
    final colorPart = selectedColor?.toString().trim() ?? '';

    return [p.id.toString(), sizePart, colorPart].join('__');
  }

  void add(
    Product p, {
    int qty = 1,
    String? selectedSize,
    String? selectedColor,
  }) {
    final key = _makeKey(
      p,
      selectedSize: selectedSize,
      selectedColor: selectedColor,
    );

    if (_items.containsKey(key)) {
      _items[key]!.qty += qty;
    } else {
      _items[key] = CartItem(
        product: p,
        qty: qty,
        selectedSize: selectedSize,
        selectedColor: selectedColor,
      );
    }

    notifyListeners();
  }

  void removeItem(CartItem item) {
    _items.remove(item.cartKey);
    notifyListeners();
  }

  void incItem(CartItem item) {
    if (_items.containsKey(item.cartKey)) {
      _items[item.cartKey]!.qty += 1;
      notifyListeners();
    }
  }

  void decItem(CartItem item) {
    if (!_items.containsKey(item.cartKey)) return;

    _items[item.cartKey]!.qty -= 1;

    if (_items[item.cartKey]!.qty <= 0) {
      _items.remove(item.cartKey);
    }

    notifyListeners();
  }

  void clear() {
    _items.clear();
    notifyListeners();
  }
}