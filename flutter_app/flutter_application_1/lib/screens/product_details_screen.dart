import 'package:flutter/material.dart';
import '../app_state.dart';
import '../app_theme.dart';
import '../models/product.dart';
import '../widgets/drippy_image.dart';
import '../utils/media_url.dart';
import 'my_fit_screen.dart';
import 'virtual_fitting_room_screen.dart';
import 'auth_screen.dart';


class ProductDetailsScreen extends StatefulWidget {
  static const route = '/product-details';
  const ProductDetailsScreen({super.key});

  @override
  State<ProductDetailsScreen> createState() => _ProductDetailsScreenState();
}

class _ProductDetailsScreenState extends State<ProductDetailsScreen> {
  bool _loading = true;
  bool _didLoad = false;
  Map<String, dynamic>? _details;

  String? _selectedSize;
  String? _selectedColor;
  int _quantity = 1;
  int _selectedImageIndex = 0;
  bool _descriptionExpanded = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();

    if (_didLoad) return;
    _didLoad = true;

    final p = ModalRoute.of(context)?.settings.arguments as Product?;

    if (p == null) {
      setState(() {
        _loading = false;
      });
      return;
    }

    _fetch(p.id);
  }

  Future<void> _fetch(int id) async {
    try {
      final res = await productsService.details(id);

      if (!mounted) return;

      if (res['success'] == true) {
        final variants = (res['variants'] is List)
            ? (res['variants'] as List)
                .whereType<Map>()
                .map((e) => Map<String, dynamic>.from(e))
                .toList()
            : <Map<String, dynamic>>[];

        final images = (res['images'] is List)
            ? (res['images'] as List)
                .whereType<Map>()
                .map((e) => Map<String, dynamic>.from(e))
                .toList()
            : <Map<String, dynamic>>[];

        int selectedIndex = 0;
        final mainIndex = images.indexWhere((img) {
          final value = img['isMain'];
          return value == true || value == 1 || value == '1';
        });
        if (mainIndex != -1) {
          selectedIndex = mainIndex;
        }

        if (variants.isNotEmpty) {
          _selectedSize ??= (variants.first['size'] ?? '').toString().isEmpty
              ? null
              : (variants.first['size'] ?? '').toString();

          _selectedColor ??= (variants.first['color'] ?? '').toString().isEmpty
              ? null
              : (variants.first['color'] ?? '').toString();
        }

        setState(() {
          _details = res;
          _selectedImageIndex = selectedIndex;
          _loading = false;
        });
      } else {
        setState(() {
          _loading = false;
        });
      }
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
      });
    }
  }

  Future<void> _handleWishlistTap(Product p) async {
    final wasLiked = wishlistNotifier.value.any((item) => item.id == p.id);
    final res = await toggleWishlistProduct(p);

    if (!mounted) return;

    if (res['success'] == true) {
      setState(() {});
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: DrippyColors.midnightBlack,
          content: Text(
            wasLiked
                ? '${p.name} removed from wishlist'
                : '${p.name} added to wishlist',
            style: const TextStyle(
              color: DrippyColors.textOnDark,
            ),
          ),
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: DrippyColors.midnightBlack,
          content: Text(
            (res['message'] ?? 'Wishlist action failed').toString(),
            style: const TextStyle(
              color: DrippyColors.textOnDark,
            ),
          ),
        ),
      );
    }
  }

Future<void> _handleTryItOnTap(Product p) async {
  if (!isLoggedInNotifier.value) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        backgroundColor: DrippyColors.midnightBlack,
        content: Text(
          'Please log in first to use Try It On',
          style: TextStyle(color: DrippyColors.textOnDark),
        ),
      ),
    );

    await Navigator.pushNamed(context, AuthScreen.route);
    return;
  }

  if (!hasCompletedMyFit) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        backgroundColor: DrippyColors.midnightBlack,
        content: Text(
          'Complete My Fit first to continue',
          style: TextStyle(color: DrippyColors.textOnDark),
        ),
      ),
    );

    await Navigator.pushNamed(context, MyFitScreen.route);

    if (!mounted) return;

    if (!hasCompletedMyFit) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          backgroundColor: DrippyColors.midnightBlack,
          content: Text(
            'My Fit is still incomplete',
            style: TextStyle(color: DrippyColors.textOnDark),
          ),
        ),
      );
      return;
    }
  }

  if (!mounted) return;

  await Navigator.pushNamed(
  context,
  VirtualFittingRoomScreen.route,
  arguments: {
    'initialProduct': p,
    'autoStartTryOn': true,
  },
);
}
  @override
  Widget build(BuildContext context) {
    final p = ModalRoute.of(context)?.settings.arguments as Product?;

    if (p == null) {
      return const Scaffold(
        backgroundColor: DrippyColors.pageBackground,
        body: Center(
          child: Text(
            'Product not found',
            style: TextStyle(color: DrippyColors.textPrimary),
          ),
        ),
      );
    }

    if (_loading) {
      return const Scaffold(
        backgroundColor: DrippyColors.pageBackground,
        body: Center(child: CircularProgressIndicator()),
      );
    }

    return _buildScaffold(p);
  }

  Widget _buildScaffold(Product p) {
    final variants = (_details?['variants'] is List)
        ? (_details!['variants'] as List)
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .toList()
        : <Map<String, dynamic>>[];

    final matchingVariant = variants.cast<Map<String, dynamic>?>().firstWhere(
      (v) {
        if (v == null) return false;

        final size = (v['size'] ?? '').toString();
        final color = (v['color'] ?? '').toString();

        final sizeMatches = _selectedSize == null || _selectedSize == size;
        final colorMatches = _selectedColor == null || _selectedColor == color;

        return sizeMatches && colorMatches;
      },
      orElse: () => null,
    );

    final currentStock = matchingVariant == null
        ? 0
        : int.tryParse((matchingVariant['stock'] ?? 0).toString()) ?? 0;

    if (_quantity > currentStock && currentStock > 0) {
      _quantity = currentStock;
    }
    if (currentStock == 0) {
      _quantity = 1;
    }

    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      body: _buildContent(p),
      bottomNavigationBar: SafeArea(
        top: false,
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 14),
          decoration: const BoxDecoration(
            color: DrippyColors.pageBackground,
            border: Border(
              top: BorderSide(color: DrippyColors.borderSoft),
            ),
          ),
          child: SizedBox(
            height: 50,
            child: FilledButton(
              onPressed: currentStock <= 0
                  ? null
                  : () {
                      cart.add(
                        p,
                        qty: _quantity,
                        selectedSize: _selectedSize,
                        selectedColor: _selectedColor,
                      );

                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          backgroundColor: DrippyColors.midnightBlack,
                          content: Text(
                            '${p.name} added to cart',
                            style: const TextStyle(
                              color: DrippyColors.textOnDark,
                            ),
                          ),
                          duration: const Duration(seconds: 1),
                        ),
                      );
                    },
              style: FilledButton.styleFrom(
                backgroundColor: DrippyColors.buttonPrimary,
                foregroundColor: DrippyColors.buttonPrimaryText,
                disabledBackgroundColor: Colors.black26,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(0),
                ),
              ),
              child: Text(
                currentStock <= 0 ? 'OUT OF STOCK' : 'ADD TO CART',
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildContent(Product p) {
    final product = (_details?['product'] is Map)
        ? Map<String, dynamic>.from(_details!['product'])
        : <String, dynamic>{};

    final imageItems = (_details?['images'] is List)
        ? (_details!['images'] as List)
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .toList()
        : <Map<String, dynamic>>[];

    final images = imageItems
        .map((e) => resolveMediaUrl((e['imageUrl'] ?? '').toString()))
        .where((e) => e.isNotEmpty)
        .toList();

    final variants = (_details?['variants'] is List)
        ? (_details!['variants'] as List)
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .toList()
        : <Map<String, dynamic>>[];

    final title = (product['name'] ?? p.name).toString();
    final desc = (product['description'] ?? p.description ?? '').toString();
    final brand = (product['brand'] ?? p.brand ?? '').toString();
    final isLiked = wishlistNotifier.value.any((item) => item.id == p.id);

    final priceVal = product['basePrice'] ?? p.basePrice;
    final oldPrice = (priceVal is num)
        ? priceVal.toDouble() * 1.2
        : (double.tryParse(priceVal.toString()) ?? p.basePrice) * 1.2;

    final price = (priceVal is num)
        ? priceVal.toDouble()
        : double.tryParse(priceVal.toString()) ?? p.basePrice;

    String mainImage = '';
    if (images.isNotEmpty) {
      final safeIndex =
          _selectedImageIndex >= 0 && _selectedImageIndex < images.length
              ? _selectedImageIndex
              : 0;
      mainImage = images[safeIndex];
    } else {
      mainImage = resolveMediaUrl(p.imageUrl ?? '');
    }

    final availableSizes = variants
        .map((v) => (v['size'] ?? '').toString())
        .where((s) => s.trim().isNotEmpty)
        .toSet()
        .toList();

    final availableColors = variants
        .map((v) => (v['color'] ?? '').toString())
        .where((c) => c.trim().isNotEmpty)
        .toSet()
        .toList();

    final matchingVariant = variants.cast<Map<String, dynamic>?>().firstWhere(
      (v) {
        if (v == null) return false;

        final size = (v['size'] ?? '').toString();
        final color = (v['color'] ?? '').toString();

        final sizeMatches = _selectedSize == null || _selectedSize == size;
        final colorMatches = _selectedColor == null || _selectedColor == color;

        return sizeMatches && colorMatches;
      },
      orElse: () => null,
    );

    final currentStock = matchingVariant == null
        ? 0
        : int.tryParse((matchingVariant['stock'] ?? 0).toString()) ?? 0;

    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.only(bottom: 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Stack(
              children: [
                SizedBox(
                  height: 470,
                  width: double.infinity,
                  child: drippyImage(
                    mainImage.isEmpty ? 'assets/banner1.png' : mainImage,
                    fit: BoxFit.cover,
                    width: double.infinity,
                    height: 470,
                  ),
                ),
                Positioned(
                  top: 12,
                  left: 12,
                  child: CircleAvatar(
                    radius: 18,
                    backgroundColor:
                        DrippyColors.cardBackground.withOpacity(0.92),
                    child: IconButton(
                      icon: const Icon(
                        Icons.arrow_back_ios_new,
                        size: 16,
                        color: DrippyColors.textPrimary,
                      ),
                      onPressed: () => Navigator.of(context).pop(),
                    ),
                  ),
                ),
                Positioned(
                  top: 12,
                  right: 12,
                  child: Column(
                    children: [
                      CircleAvatar(
                        radius: 18,
                        backgroundColor:
                            DrippyColors.cardBackground.withOpacity(0.92),
                        child: IconButton(
                          icon: const Icon(
                            Icons.shopping_bag_outlined,
                            size: 18,
                            color: DrippyColors.textPrimary,
                          ),
                          onPressed: () {
                            cart.add(
                              p,
                              qty: _quantity,
                              selectedSize: _selectedSize,
                              selectedColor: _selectedColor,
                            );

                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                backgroundColor: DrippyColors.midnightBlack,
                                content: Text(
                                  '${p.name} added to cart',
                                  style: const TextStyle(
                                    color: DrippyColors.textOnDark,
                                  ),
                                ),
                                duration: const Duration(seconds: 1),
                              ),
                            );
                          },
                        ),
                      ),
                      const SizedBox(height: 10),
                      CircleAvatar(
                        radius: 18,
                        backgroundColor:
                            DrippyColors.cardBackground.withOpacity(0.92),
                        child: IconButton(
                          icon: Icon(
                            isLiked ? Icons.favorite : Icons.favorite_border,
                            size: 18,
                            color: isLiked
                                ? Colors.red
                                : DrippyColors.textPrimary,
                          ),
                          onPressed: () => _handleWishlistTap(p),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            if (images.length > 1)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
                child: SizedBox(
                  height: 82,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: images.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 10),
                    itemBuilder: (context, index) {
                      final selected = index == _selectedImageIndex;

                      return GestureDetector(
                        onTap: () {
                          setState(() {
                            _selectedImageIndex = index;
                          });
                        },
                        child: Container(
                          width: 70,
                          height: 82,
                          decoration: BoxDecoration(
                            color: DrippyColors.cardBackground,
                            border: Border.all(
                              color: selected
                                  ? DrippyColors.midnightBlack
                                  : DrippyColors.borderSoft,
                              width: selected ? 2 : 1,
                            ),
                          ),
                          child: drippyImage(
                            images[index],
                            fit: BoxFit.cover,
                            width: 70,
                            height: 82,
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Text(
                          title,
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w500,
                            color: DrippyColors.textPrimary,
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      SizedBox(
                        width: 130,
                        height: 44,
                        child: FilledButton(
                          onPressed: () => _handleTryItOnTap(p),
                          style: FilledButton.styleFrom(
                            backgroundColor: DrippyColors.buttonPrimary,
                            foregroundColor: DrippyColors.buttonPrimaryText,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(0),
                            ),
                          ),
                          child: const Text(
                            'TRY IT ON',
                            style: TextStyle(
                              fontSize: 12,
                              letterSpacing: 0.6,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Text(
                        '${price.toStringAsFixed(0)} EGP',
                        style: const TextStyle(
                          fontSize: 22,
                          fontWeight: FontWeight.w500,
                          color: DrippyColors.textPrimary,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Text(
                        '${oldPrice.toStringAsFixed(0)} EGP',
                        style: const TextStyle(
                          fontSize: 13,
                          color: DrippyColors.deepSlateGray,
                          decoration: TextDecoration.lineThrough,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: DrippyColors.accent,
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: const Text(
                          '60%',
                          style: TextStyle(
                            fontSize: 10,
                            color: DrippyColors.textPrimary,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  if (brand.isNotEmpty) ...[
                    const SizedBox(height: 2),
                    Text(
                      brand,
                      style: const TextStyle(
                        color: DrippyColors.textSecondary,
                        fontSize: 13,
                      ),
                    ),
                    const SizedBox(height: 14),
                  ],
                  if (availableColors.isNotEmpty) ...[
                    const Text(
                      'Color',
                      style: TextStyle(
                        fontSize: 14,
                        color: DrippyColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: availableColors.map((color) {
                        final selected = _selectedColor == color;
                        return GestureDetector(
                          onTap: () {
                            setState(() {
                              _selectedColor = color;
                              _quantity = 1;
                            });
                          },
                          child: Container(
                            margin: const EdgeInsets.only(right: 10),
                            width: 24,
                            height: 24,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: _mapColor(color),
                              border: Border.all(
                                color: selected
                                    ? DrippyColors.midnightBlack
                                    : Colors.transparent,
                                width: 2,
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 18),
                  ],
                  Row(
                    children: [
                      const Text(
                        'Size',
                        style: TextStyle(
                          fontSize: 14,
                          color: DrippyColors.textPrimary,
                        ),
                      ),
                      const Spacer(),
                      TextButton(
                        onPressed: () {},
                        child: const Text(
                          'Size Chart',
                          style: TextStyle(
                            color: DrippyColors.textPrimary,
                            decoration: TextDecoration.underline,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  if (availableSizes.isNotEmpty)
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: availableSizes.map((size) {
                        final sizeStock = variants.where((v) {
                          final vSize = (v['size'] ?? '').toString();
                          final vColor = (v['color'] ?? '').toString();
                          final stock =
                              int.tryParse((v['stock'] ?? 0).toString()) ?? 0;

                          final sizeMatches = vSize == size;
                          final colorMatches = _selectedColor == null ||
                              _selectedColor == vColor;

                          return sizeMatches && colorMatches && stock > 0;
                        }).isNotEmpty;

                        final selected = _selectedSize == size;

                        return GestureDetector(
                          onTap: sizeStock
                              ? () {
                                  setState(() {
                                    _selectedSize = size;
                                    if (_quantity > currentStock &&
                                        currentStock > 0) {
                                      _quantity = currentStock;
                                    }
                                  });
                                }
                              : null,
                          child: Container(
                            width: 52,
                            height: 34,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: selected
                                  ? DrippyColors.midnightBlack
                                  : DrippyColors.cardBackground,
                              border: Border.all(
                                color: sizeStock
                                    ? DrippyColors.deepSlateGray
                                    : DrippyColors.borderSoft,
                              ),
                            ),
                            child: Text(
                              size,
                              style: TextStyle(
                                color: !sizeStock
                                    ? Colors.black26
                                    : selected
                                        ? DrippyColors.textOnDark
                                        : DrippyColors.textPrimary,
                                fontSize: 12,
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    )
                  else
                    const Text(
                      'No sizes available',
                      style: TextStyle(color: DrippyColors.textSecondary),
                    ),
                  const SizedBox(height: 18),
                  Row(
                    children: [
                      IconButton(
                        onPressed: () {
                          if (_quantity > 1) {
                            setState(() {
                              _quantity--;
                            });
                          }
                        },
                        icon: const Icon(
                          Icons.remove,
                          color: DrippyColors.textPrimary,
                        ),
                      ),
                      Text(
                        'Quantity: $_quantity',
                        style: const TextStyle(
                          fontSize: 14,
                          color: DrippyColors.textPrimary,
                        ),
                      ),
                      IconButton(
                        onPressed: () {
                          if (_quantity < currentStock) {
                            setState(() {
                              _quantity++;
                            });
                          }
                        },
                        icon: const Icon(
                          Icons.add,
                          color: DrippyColors.textPrimary,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    currentStock > 0
                        ? 'Available stock: $currentStock'
                        : 'Out of stock',
                    style: TextStyle(
                      fontSize: 13,
                      color: currentStock > 0
                          ? DrippyColors.textSecondary
                          : Colors.red,
                      fontWeight: currentStock > 0
                          ? FontWeight.w400
                          : FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 18),
                  if (desc.isNotEmpty) ...[
                    AnimatedCrossFade(
                      duration: const Duration(milliseconds: 220),
                      crossFadeState: _descriptionExpanded
                          ? CrossFadeState.showSecond
                          : CrossFadeState.showFirst,
                      firstChild: Text(
                        desc,
                        maxLines: 4,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          height: 1.5,
                          color: DrippyColors.textSecondary,
                        ),
                      ),
                      secondChild: Text(
                        desc,
                        style: const TextStyle(
                          height: 1.5,
                          color: DrippyColors.textSecondary,
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                    GestureDetector(
                      onTap: () {
                        setState(() {
                          _descriptionExpanded = !_descriptionExpanded;
                        });
                      },
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            _descriptionExpanded ? 'Show less' : 'Read more',
                            style: const TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w500,
                              color: DrippyColors.textPrimary,
                            ),
                          ),
                          const SizedBox(width: 4),
                          Icon(
                            _descriptionExpanded
                                ? Icons.keyboard_arrow_up
                                : Icons.keyboard_arrow_down,
                            size: 18,
                            color: DrippyColors.textPrimary,
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Color _mapColor(String colorName) {
    switch (colorName.toLowerCase()) {
      case 'black':
        return Colors.black;
      case 'blue':
        return const Color(0xFF243D73);
      case 'red':
        return const Color(0xFFB52E4A);
      case 'pink':
        return const Color(0xFFCC7B8D);
      case 'brown':
        return const Color(0xFF8B5A3C);
      case 'green':
        return const Color(0xFF85A96D);
      case 'white':
        return Colors.white;
      case 'cream':
        return const Color(0xFFF3EBDD);
      default:
        return Colors.grey;
    }
  }
}