import 'package:flutter/material.dart';
import '../app_state.dart';
import '../app_theme.dart';
import '../models/product.dart';
import 'product_details_screen.dart';
import '../widgets/drippy_image.dart';
import '../widgets/drippy_header.dart';
import '../widgets/drippy_drawer.dart';

class WishlistScreen extends StatefulWidget {
  static const route = '/wishlist';

  const WishlistScreen({super.key});

  @override
  State<WishlistScreen> createState() => _WishlistScreenState();
}

class _WishlistScreenState extends State<WishlistScreen> {
  bool _loading = true;
  bool _didLoad = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();

    if (_didLoad) return;
    _didLoad = true;
    _loadWishlist();
  }

  Future<void> _loadWishlist() async {
    setState(() {
      _loading = true;
    });

    await loadWishlistFromBackend();

    if (!mounted) return;
    setState(() {
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      drawer: const DrippyDrawer(),
      body: Column(
        children: [
          Builder(
            builder: (context) => DrippyHeader(
              showBack: true,
              showMenu: true,
              title: 'WISHLIST',
              onMenuTap: () => Scaffold.of(context).openDrawer(),
            ),
          ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : ValueListenableBuilder<List<Product>>(
                    valueListenable: wishlistNotifier,
                    builder: (context, wishlist, _) {
                      if (wishlist.isEmpty) {
                        return RefreshIndicator(
                          onRefresh: _loadWishlist,
                          child: ListView(
                            children: const [
                              SizedBox(height: 220),
                              Center(
                                child: Text(
                                  'Your wishlist is empty',
                                  style: TextStyle(
                                    fontSize: 16,
                                    color: DrippyColors.textPrimary,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        );
                      }

                      return RefreshIndicator(
                        onRefresh: _loadWishlist,
                        child: GridView.builder(
                          padding: const EdgeInsets.all(12),
                          itemCount: wishlist.length,
                          gridDelegate:
                              const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 2,
                            crossAxisSpacing: 10,
                            mainAxisSpacing: 12,
                            childAspectRatio: 0.62,
                          ),
                          itemBuilder: (context, index) {
                            final p = wishlist[index];
                            return _wishlistCard(context, p);
                          },
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }

  Widget _wishlistCard(BuildContext context, Product p) {
    final price = '${p.basePrice.toStringAsFixed(0)} EGP';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: GestureDetector(
            onTap: () {
              Navigator.pushNamed(
                context,
                ProductDetailsScreen.route,
                arguments: p,
              );
            },
            child: Stack(
              children: [
                Positioned.fill(
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(0),
                    child: drippyImage(
                      p.imageUrl ?? 'assets/banner1.png',
                      fit: BoxFit.cover,
                    ),
                  ),
                ),
                Positioned(
                  right: 6,
                  top: 6,
                  child: GestureDetector(
                    onTap: () async {
                      final res = await removeProductFromWishlist(p.id);

                      if (!context.mounted) return;

                      if (res['success'] == true) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            backgroundColor: DrippyColors.midnightBlack,
                            content: Text(
                              '${p.name} removed from wishlist',
                              style: const TextStyle(
                                color: DrippyColors.textOnDark,
                              ),
                            ),
                            duration: const Duration(seconds: 1),
                          ),
                        );
                      } else {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            backgroundColor: DrippyColors.midnightBlack,
                            content: Text(
                              (res['message'] ?? 'Failed to remove item')
                                  .toString(),
                              style: const TextStyle(
                                color: DrippyColors.textOnDark,
                              ),
                            ),
                          ),
                        );
                      }
                    },
                    child: const CircleAvatar(
                      radius: 10,
                      backgroundColor: DrippyColors.cardBackground,
                      child: Icon(
                        Icons.favorite,
                        size: 12,
                        color: Colors.red,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 6),
        Text(
          p.name,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(
            fontSize: 10,
            color: DrippyColors.textPrimary,
          ),
        ),
        const SizedBox(height: 2),
        Text(
          price,
          style: const TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w500,
            color: DrippyColors.textPrimary,
          ),
        ),
      ],
    );
  }
}