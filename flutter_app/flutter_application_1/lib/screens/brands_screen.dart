import 'package:flutter/material.dart';

import '../app_state.dart';
import '../app_theme.dart';
import '../models/product.dart';
import '../widgets/drippy_drawer.dart';
import '../widgets/drippy_header.dart';
import '../widgets/drippy_image.dart';
import 'product_listing_screen.dart';

class BrandsScreen extends StatefulWidget {
  static const route = '/brands';

  const BrandsScreen({super.key});

  @override
  State<BrandsScreen> createState() => _BrandsScreenState();
}

class _BrandsScreenState extends State<BrandsScreen> {
  final TextEditingController _searchController = TextEditingController();

  String _query = '';
  String _sortValue = 'a_z';

  String _departmentFilter = 'all';
  String _saleFilter = 'all';
  bool _favoriteOnly = false;

  final Set<String> _favoriteBrands = {};

  bool _loadingBrands = true;
  List<_BrandItem> _allBrands = [];

  @override
  void initState() {
    super.initState();
    _loadBrands();
  }

  Future<void> _loadBrands() async {
    setState(() {
      _loadingBrands = true;
    });

    try {
      final res = await api.get('/brands', auth: false);
      final products = productCatalogNotifier.value;

      final Map<String, List<Product>> groupedProducts = {};
      for (final product in products) {
        final brandName =
            (product.brand == null || product.brand!.trim().isEmpty)
                ? 'Unknown Brand'
                : product.brand!.trim();

        groupedProducts.putIfAbsent(brandName.toLowerCase(), () => []);
        groupedProducts[brandName.toLowerCase()]!.add(product);
      }

      final List<_BrandItem> loaded = [];

      if (res['success'] == true && res['brands'] is List) {
        for (final item in (res['brands'] as List)) {
          if (item is! Map) continue;

          final map = Map<String, dynamic>.from(item);
          final name = (map['name'] ?? '').toString().trim();
          if (name.isEmpty) continue;

          final logoUrl = _normalizeImageUrl(map['logoUrl']?.toString());
          final brandProducts =
              groupedProducts[name.toLowerCase()] ?? <Product>[];

          loaded.add(
            _BrandItem(
              id: int.tryParse('${map['id'] ?? 0}') ?? 0,
              name: name,
              image: (logoUrl != null && logoUrl.isNotEmpty)
                  ? logoUrl
                  : (brandProducts.isNotEmpty
                        ? (brandProducts.first.imageUrl?.trim() ?? '')
                        : ''),
              products: brandProducts,
              productsCount:
                  int.tryParse('${map['productsCount'] ?? 0}') ??
                  brandProducts.length,
            ),
          );
        }
      }

      if (!mounted) return;

      setState(() {
        _allBrands = loaded;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _allBrands = [];
      });
    } finally {
      if (!mounted) return;
      setState(() {
        _loadingBrands = false;
      });
    }
  }

  String? _normalizeImageUrl(String? raw) {
    final value = (raw ?? '').trim();
    if (value.isEmpty) return null;

    if (value.startsWith('http://') || value.startsWith('https://')) {
      return value;
    }

    final apiBase = api.baseUrl.replaceAll(RegExp(r'/api/?$'), '');

    if (value.startsWith('/')) {
      return '$apiBase$value';
    }

    return '$apiBase/$value';
  }

  List<_BrandItem> get _filteredBrands {
    List<_BrandItem> list = List<_BrandItem>.from(_allBrands);

    if (_query.trim().isNotEmpty) {
      list = list
          .where(
            (b) => b.name.toLowerCase().contains(_query.trim().toLowerCase()),
          )
          .toList();
    }

    if (_favoriteOnly) {
      list = list.where((b) => _favoriteBrands.contains(b.name)).toList();
    }

    if (_departmentFilter != 'all') {
      list = list.where((brand) {
        if (brand.products.isEmpty) return true;

        return brand.products.any((product) {
          final audience = _getAudience(product);

          if (_departmentFilter == 'men') {
            return audience == 'men' || audience == 'unisex';
          }

          if (_departmentFilter == 'women') {
            return audience == 'women' || audience == 'unisex';
          }

          return true;
        });
      }).toList();
    }

    if (_saleFilter != 'all') {
      list = list.where((brand) {
        if (brand.products.isEmpty) return _saleFilter == 'all';

        return brand.products.any((product) {
          final onSale = _isOnSale(product);

          if (_saleFilter == 'sale_only') return onSale;
          if (_saleFilter == 'full_price') return !onSale;

          return true;
        });
      }).toList();
    }

    if (_sortValue == 'a_z') {
      list.sort(
        (a, b) => a.name.toLowerCase().compareTo(b.name.toLowerCase()),
      );
    } else if (_sortValue == 'z_a') {
      list.sort(
        (a, b) => b.name.toLowerCase().compareTo(a.name.toLowerCase()),
      );
    }

    return list;
  }

  String _getAudience(Product product) {
    final department = (product.department ?? '').toLowerCase().trim();

    if (department == 'men') return 'men';
    if (department == 'women') return 'women';
    return 'unisex';
  }

  bool _isOnSale(Product product) {
    final compareAt = product.compareAtPrice;
    return compareAt != null && compareAt > product.basePrice;
  }

  List<Product> _brandProductsAfterFilters(_BrandItem brand) {
    return brand.products.where((product) {
      if (_departmentFilter != 'all') {
        final audience = _getAudience(product);

        if (_departmentFilter == 'men' &&
            audience != 'men' &&
            audience != 'unisex') {
          return false;
        }

        if (_departmentFilter == 'women' &&
            audience != 'women' &&
            audience != 'unisex') {
          return false;
        }
      }

      if (_saleFilter == 'sale_only' && !_isOnSale(product)) {
        return false;
      }

      if (_saleFilter == 'full_price' && _isOnSale(product)) {
        return false;
      }

      return true;
    }).toList();
  }

  void _openBrand(_BrandItem brand) {
    final filteredProducts = _brandProductsAfterFilters(brand);

    Navigator.pushNamed(
      context,
      ProductListingScreen.route,
      arguments: {
        'title': brand.name,
        'products': filteredProducts,
      },
    );
  }

  void _openFiltersSheet() {
    String tempDepartment = _departmentFilter;
    String tempSale = _saleFilter;
    bool tempFavoriteOnly = _favoriteOnly;

    showModalBottomSheet(
      context: context,
      backgroundColor: DrippyColors.pageBackground,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Padding(
              padding: const EdgeInsets.fromLTRB(16, 20, 16, 24),
              child: SingleChildScrollView(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Center(
                      child: Text(
                        'FILTERS',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                          letterSpacing: 0.6,
                          color: DrippyColors.textPrimary,
                        ),
                      ),
                    ),
                    const SizedBox(height: 24),
                    const Text(
                      'Department',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: DrippyColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        _filterChip(
                          label: 'All',
                          selected: tempDepartment == 'all',
                          onTap: () {
                            setModalState(() => tempDepartment = 'all');
                          },
                        ),
                        _filterChip(
                          label: 'Men',
                          selected: tempDepartment == 'men',
                          onTap: () {
                            setModalState(() => tempDepartment = 'men');
                          },
                        ),
                        _filterChip(
                          label: 'Women',
                          selected: tempDepartment == 'women',
                          onTap: () {
                            setModalState(() => tempDepartment = 'women');
                          },
                        ),
                      ],
                    ),
                    const SizedBox(height: 24),
                    const Text(
                      'Sale Discount',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: DrippyColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        _filterChip(
                          label: 'All',
                          selected: tempSale == 'all',
                          onTap: () {
                            setModalState(() => tempSale = 'all');
                          },
                        ),
                        _filterChip(
                          label: 'Full Price',
                          selected: tempSale == 'full_price',
                          onTap: () {
                            setModalState(() => tempSale = 'full_price');
                          },
                        ),
                        _filterChip(
                          label: 'Sale Only',
                          selected: tempSale == 'sale_only',
                          onTap: () {
                            setModalState(() => tempSale = 'sale_only');
                          },
                        ),
                      ],
                    ),
                    const SizedBox(height: 24),
                    const Text(
                      'Filter by',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: DrippyColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 10),
                    SwitchListTile(
                      value: tempFavoriteOnly,
                      contentPadding: EdgeInsets.zero,
                      activeThumbColor: DrippyColors.midnightBlack,
                      activeTrackColor: DrippyColors.accentSoft,
                      title: const Text(
                        'Favorite Brands',
                        style: TextStyle(
                          fontSize: 14,
                          color: DrippyColors.textPrimary,
                        ),
                      ),
                      onChanged: (value) {
                        setModalState(() => tempFavoriteOnly = value);
                      },
                    ),
                    const SizedBox(height: 20),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton(
                            onPressed: () {
                              setState(() {
                                _departmentFilter = 'all';
                                _saleFilter = 'all';
                                _favoriteOnly = false;
                              });
                              Navigator.pop(context);
                            },
                            style: OutlinedButton.styleFrom(
                              side: const BorderSide(
                                color: DrippyColors.midnightBlack,
                              ),
                              shape: const RoundedRectangleBorder(
                                borderRadius: BorderRadius.zero,
                              ),
                            ),
                            child: const Text(
                              'RESET',
                              style: TextStyle(
                                color: DrippyColors.textPrimary,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: FilledButton(
                            onPressed: () {
                              setState(() {
                                _departmentFilter = tempDepartment;
                                _saleFilter = tempSale;
                                _favoriteOnly = tempFavoriteOnly;
                              });
                              Navigator.pop(context);
                            },
                            style: FilledButton.styleFrom(
                              backgroundColor: DrippyColors.buttonPrimary,
                              foregroundColor:
                                  DrippyColors.buttonPrimaryText,
                              shape: const RoundedRectangleBorder(
                                borderRadius: BorderRadius.zero,
                              ),
                            ),
                            child: const Text('APPLY'),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  Widget _filterChip({
    required String label,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
        decoration: BoxDecoration(
          color: selected
              ? DrippyColors.midnightBlack
              : DrippyColors.pageBackground,
          border: Border.all(color: DrippyColors.borderSoft),
          borderRadius: BorderRadius.circular(20),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 13,
            color: selected
                ? DrippyColors.textOnDark
                : DrippyColors.textPrimary,
          ),
        ),
      ),
    );
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final brands = _filteredBrands;

    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      drawer: const DrippyDrawer(),
      body: SafeArea(
        child: Column(
          children: [
            Builder(
              builder: (context) => DrippyHeader(
                showBack: true,
                showMenu: true,
                title: 'BRANDS',
                onMenuTap: () => Scaffold.of(context).openDrawer(),
              ),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 18, 12, 16),
                child: Column(
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Container(
                            height: 50,
                            decoration: BoxDecoration(
                              color: DrippyColors.cardBackground,
                              border: Border.all(
                                color: DrippyColors.borderSoft,
                              ),
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: TextField(
                              controller: _searchController,
                              onChanged: (value) {
                                setState(() {
                                  _query = value;
                                });
                              },
                              style: const TextStyle(
                                color: DrippyColors.textPrimary,
                              ),
                              decoration: const InputDecoration(
                                hintText: 'Search brand',
                                hintStyle: TextStyle(
                                  color: DrippyColors.textSecondary,
                                ),
                                prefixIcon: Icon(
                                  Icons.search,
                                  color: DrippyColors.textSecondary,
                                ),
                                border: InputBorder.none,
                                contentPadding: EdgeInsets.symmetric(
                                  vertical: 14,
                                ),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Container(
                          height: 50,
                          padding: const EdgeInsets.symmetric(horizontal: 10),
                          decoration: BoxDecoration(
                            color: DrippyColors.cardBackground,
                            border: Border.all(
                              color: DrippyColors.borderSoft,
                            ),
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: DropdownButtonHideUnderline(
                            child: DropdownButton<String>(
                              value: _sortValue,
                              icon: const Icon(
                                Icons.keyboard_arrow_down,
                                color: DrippyColors.textPrimary,
                              ),
                              dropdownColor: DrippyColors.pageBackground,
                              style: const TextStyle(
                                color: DrippyColors.textPrimary,
                                fontSize: 13,
                              ),
                              items: const [
                                DropdownMenuItem(
                                  value: 'a_z',
                                  child: Text('A-Z'),
                                ),
                                DropdownMenuItem(
                                  value: 'z_a',
                                  child: Text('Z-A'),
                                ),
                              ],
                              onChanged: (value) {
                                if (value == null) return;
                                setState(() {
                                  _sortValue = value;
                                });
                              },
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        InkWell(
                          onTap: _openFiltersSheet,
                          borderRadius: BorderRadius.circular(14),
                          child: Container(
                            width: 50,
                            height: 50,
                            decoration: BoxDecoration(
                              color: DrippyColors.cardBackground,
                              border: Border.all(
                                color: DrippyColors.borderSoft,
                              ),
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: const Icon(
                              Icons.tune,
                              color: DrippyColors.textPrimary,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        Text(
                          '${brands.length} brand(s)',
                          style: const TextStyle(
                            fontSize: 13,
                            color: DrippyColors.textSecondary,
                          ),
                        ),
                        const Spacer(),
                        Text(
                          _sortValue == 'a_z' ? 'A-Z' : 'Z-A',
                          style: const TextStyle(
                            fontSize: 13,
                            color: DrippyColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    Expanded(
                      child: _loadingBrands
                          ? const Center(child: CircularProgressIndicator())
                          : brands.isEmpty
                          ? const Center(
                              child: Text(
                                'No brands found',
                                style: TextStyle(
                                  fontSize: 16,
                                  color: DrippyColors.textPrimary,
                                ),
                              ),
                            )
                          : ListView.separated(
                              itemCount: brands.length,
                              separatorBuilder: (_, __) =>
                                  const SizedBox(height: 14),
                              itemBuilder: (_, i) {
                                final brand = brands[i];
                                return _brandCard(brand);
                              },
                            ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _brandCard(_BrandItem brand) {
    final isFavorite = _favoriteBrands.contains(brand.name);

    return InkWell(
      onTap: () => _openBrand(brand),
      borderRadius: BorderRadius.circular(20),
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: DrippyColors.midnightBlack,
          borderRadius: BorderRadius.circular(20),
        ),
        child: Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(16),
              child: Container(
                width: 74,
                height: 74,
                color: DrippyColors.surfaceSoft,
                child: drippyImage(
                  brand.image,
                  fit: BoxFit.cover,
                ),
              ),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    brand.name,
                    style: const TextStyle(
                      color: DrippyColors.textOnDark,
                      fontSize: 18,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    '${brand.productsCount} product(s)',
                    style: const TextStyle(
                      color: Color(0xFFD9D4C7),
                      fontSize: 14,
                    ),
                  ),
                ],
              ),
            ),
            GestureDetector(
              onTap: () {
                setState(() {
                  if (isFavorite) {
                    _favoriteBrands.remove(brand.name);
                  } else {
                    _favoriteBrands.add(brand.name);
                  }
                });
              },
              child: CircleAvatar(
                radius: 16,
                backgroundColor: DrippyColors.cardBackground,
                child: Icon(
                  isFavorite ? Icons.favorite : Icons.favorite_border,
                  color: isFavorite
                      ? DrippyColors.danger
                      : DrippyColors.deepSlateGray,
                  size: 18,
                ),
              ),
            ),
            const SizedBox(width: 10),
            const Icon(
              Icons.arrow_forward_ios,
              color: DrippyColors.textOnDark,
              size: 20,
            ),
          ],
        ),
      ),
    );
  }
}

class _BrandItem {
  final int id;
  final String name;
  final String image;
  final List<Product> products;
  final int productsCount;

  _BrandItem({
    required this.id,
    required this.name,
    required this.image,
    required this.products,
    required this.productsCount,
  });
}