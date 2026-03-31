import 'package:flutter/material.dart';
import '../app_theme.dart';
import '../widgets/drippy_image.dart';
import '../checkout/checkout_screen.dart';
import 'cart_controller.dart';
import 'cart_item.dart';

class CartScreen extends StatefulWidget {
  static const route = '/cart';
  final CartController cart;

  const CartScreen({super.key, required this.cart});

  @override
  State<CartScreen> createState() => _CartScreenState();
}

class _CartScreenState extends State<CartScreen> {
  @override
  void initState() {
    super.initState();
    widget.cart.addListener(_onCartChanged);
  }

  @override
  void dispose() {
    widget.cart.removeListener(_onCartChanged);
    super.dispose();
  }

  void _onCartChanged() {
    if (mounted) setState(() {});
  }

  String _productImage(CartItem item) {
    final image = item.product.imageUrl?.trim() ?? '';
    if (image.isEmpty) return 'assets/banner1.png';
    return image;
  }

  @override
  Widget build(BuildContext context) {
    final items = widget.cart.items;

    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      appBar: AppBar(
        title: const Text('Cart'),
        backgroundColor: DrippyColors.headerBackground,
        foregroundColor: DrippyColors.textPrimary,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: DrippyColors.headerBackground,
        shadowColor: Colors.transparent,
      ),
      body: items.isEmpty
          ? const Center(
              child: Text(
                'Your cart is empty',
                style: TextStyle(color: DrippyColors.textPrimary),
              ),
            )
          : Column(
              children: [
                Expanded(
                  child: ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: items.length,
                    separatorBuilder: (_, __) => const Divider(
                      height: 24,
                      color: DrippyColors.borderSoft,
                    ),
                    itemBuilder: (_, i) {
                      final it = items[i];
                      final p = it.product;

                      return Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(8),
                            child: SizedBox(
                              width: 72,
                              height: 72,
                              child: drippyImage(
                                _productImage(it),
                                fit: BoxFit.cover,
                              ),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  p.name,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w600,
                                    color: DrippyColors.textPrimary,
                                  ),
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  '${p.basePrice.toStringAsFixed(2)} EGP',
                                  style: const TextStyle(
                                    color: DrippyColors.textSecondary,
                                  ),
                                ),
                                const SizedBox(height: 6),
                                if ((it.selectedSize ?? '').isNotEmpty)
                                  Text(
                                    'Size: ${it.selectedSize}',
                                    style: const TextStyle(
                                      fontSize: 13,
                                      color: DrippyColors.textPrimary,
                                    ),
                                  ),
                                if ((it.selectedColor ?? '').isNotEmpty)
                                  Text(
                                    'Color: ${it.selectedColor}',
                                    style: const TextStyle(
                                      fontSize: 13,
                                      color: DrippyColors.textPrimary,
                                    ),
                                  ),
                                const SizedBox(height: 8),
                                Row(
                                  children: [
                                    IconButton(
                                      onPressed: () => widget.cart.decItem(it),
                                      icon: const Icon(
                                        Icons.remove_circle_outline,
                                        color: DrippyColors.textPrimary,
                                      ),
                                    ),
                                    Text(
                                      '${it.qty}',
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w600,
                                        color: DrippyColors.textPrimary,
                                      ),
                                    ),
                                    IconButton(
                                      onPressed: () => widget.cart.incItem(it),
                                      icon: const Icon(
                                        Icons.add_circle_outline,
                                        color: DrippyColors.textPrimary,
                                      ),
                                    ),
                                    const Spacer(),
                                    IconButton(
                                      onPressed: () =>
                                          widget.cart.removeItem(it),
                                      icon: const Icon(
                                        Icons.delete_outline,
                                        color: DrippyColors.textPrimary,
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],
                      );
                    },
                  ),
                ),
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: const BoxDecoration(
                    color: DrippyColors.pageBackground,
                    border: Border(
                      top: BorderSide(color: DrippyColors.borderSoft),
                    ),
                  ),
                  child: Column(
                    children: [
                      Row(
                        children: [
                          const Text(
                            'Subtotal',
                            style: TextStyle(
                              fontWeight: FontWeight.w600,
                              color: DrippyColors.textPrimary,
                            ),
                          ),
                          const Spacer(),
                          Text(
                            '${widget.cart.subtotal.toStringAsFixed(2)} EGP',
                            style: const TextStyle(
                              color: DrippyColors.textPrimary,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      SizedBox(
                        height: 48,
                        width: double.infinity,
                        child: FilledButton(
                          onPressed: () => Navigator.pushNamed(
                            context,
                            CheckoutScreen.route,
                          ),
                          style: FilledButton.styleFrom(
                            backgroundColor: DrippyColors.buttonPrimary,
                            foregroundColor: DrippyColors.buttonPrimaryText,
                          ),
                          child: const Text('Proceed to Checkout'),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
    );
  }
}