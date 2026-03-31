import 'package:flutter/material.dart';

import '../app_state.dart';
import '../app_theme.dart';
import '../models/product.dart';
import '../widgets/drippy_drawer.dart';
import '../widgets/drippy_header.dart';
import '../widgets/drippy_image.dart';
import 'product_details_screen.dart';

class ProductListingScreen extends StatefulWidget {
  static const route = '/product-listing';

  const ProductListingScreen({super.key});

  @override
  State<ProductListingScreen> createState() => _ProductListingScreenState();
}

class _ProductListingScreenState extends State<ProductListingScreen> {
  bool _loading = true;
  String _sortValue = 'default';

  List<Product> _products = [];

  List<Map<String, dynamic>> _collections = [];
  List<Map<String, dynamic>> _subcategories = [];
  List<Map<String, dynamic>> _types = [];
  List<Map<String, dynamic>> _brands = [];

  final Set<int> _selectedCollectionIds = {};
  final Set<int> _selectedSubcategoryIds = {};
  final Set<int> _selectedTypeIds = {};
  final Set<int> _selectedBrandIds = {};
  final Set<String> _selectedSizes = {};

  String _availability = 'all';
  bool _saleOnly = false;

  

  Future<void> _loadProducts(int categoryId, String department) async {
    try {
      final res = await productsService.byCategoryTree(
        categoryId,
        department: department,
      );

      if (!mounted) return;

      final products = (res['success'] == true && res['products'] is List)
          ? (res['products'] as List)
              .whereType<Map>()
              .map((e) => Product.fromJson(Map<String, dynamic>.from(e)))
              .toList()
          : <Product>[];

      final filters = (res['filters'] is Map)
          ? Map<String, dynamic>.from(res['filters'])
          : <String, dynamic>{};

      setState(() {
        _products = products;
        _collections = (filters['collections'] is List)
            ? (filters['collections'] as List)
                .whereType<Map>()
                .map((e) => Map<String, dynamic>.from(e))
                .toList()
            : [];
        _subcategories = (filters['subcategories'] is List)
            ? (filters['subcategories'] as List)
                .whereType<Map>()
                .map((e) => Map<String, dynamic>.from(e))
                .toList()
            : [];
        _types = (filters['types'] is List)
            ? (filters['types'] as List)
                .whereType<Map>()
                .map((e) => Map<String, dynamic>.from(e))
                .toList()
            : [];
        _brands = (filters['brands'] is List)
            ? (filters['brands'] as List)
                .whereType<Map>()
                .map((e) => Map<String, dynamic>.from(e))
                .toList()
            : [];
        
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _products = [];
        _collections = [];
        _subcategories = [];
        _types = [];
        _brands = [];
        _loading = false;
      });
    }
  }

  Future<void> _loadCollectionProducts(int collectionId) async {
    try {
      final res = await productsService.byCollection(collectionId);

      if (!mounted) return;

      final products = (res['success'] == true && res['products'] is List)
          ? (res['products'] as List)
              .whereType<Map>()
              .map((e) => Product.fromJson(Map<String, dynamic>.from(e)))
              .toList()
          : <Product>[];

      setState(() {
        _products = products;
        _collections = [];
        _subcategories = [];
        _types = [];
        _brands = [];
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _products = [];
        _collections = [];
        _subcategories = [];
        _types = [];
        _brands = [];
        _loading = false;
      });
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();

    final args =
        ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;

    final categoryId = args?['categoryId'] as int?;
    final collectionId = args?['collectionId'] as int?;
    final initialProducts = (args?['products'] as List<Product>?) ?? <Product>[];
    final department = selectedDepartmentNotifier.value;

    if (!_loading) return;

    if (collectionId != null) {
      _loadCollectionProducts(collectionId);
      return;
    }

    if (categoryId != null) {
      _loadProducts(categoryId, department);
      return;
    }

    setState(() {
      _products = initialProducts;
      _collections = [];
      _subcategories = [];
      _types = [];
      _brands = [];
      _loading = false;
    });
  }

  String _productImage(Product p) {
    final image = p.imageUrl?.trim() ?? '';
    if (image.isEmpty) return 'assets/banner1.png';
    return image;
  }

  bool _isOnSale(Product p) {
    return p.compareAtPrice != null && p.compareAtPrice! > p.basePrice;
  }

  List<Product> _productsAfterCategoryOnly(
    Set<int> subcategoryIds,
  ) {
    return _products.where((p) {
      if (subcategoryIds.isNotEmpty &&
          (p.subcategoryId == null || !subcategoryIds.contains(p.subcategoryId))) {
        return false;
      }
      return true;
    }).toList();
  }

  List<Product> _productsAfterCategoryAndType(
    Set<int> subcategoryIds,
    Set<int> typeIds,
  ) {
    return _products.where((p) {
      if (subcategoryIds.isNotEmpty &&
          (p.subcategoryId == null || !subcategoryIds.contains(p.subcategoryId))) {
        return false;
      }

      if (typeIds.isNotEmpty && (p.typeId == null || !typeIds.contains(p.typeId))) {
        return false;
      }

      return true;
    }).toList();
  }

  List<Product> _productsAfterCategoryTypeCollection(
    Set<int> subcategoryIds,
    Set<int> typeIds,
    Set<int> collectionIds,
  ) {
    return _products.where((p) {
      if (subcategoryIds.isNotEmpty &&
          (p.subcategoryId == null || !subcategoryIds.contains(p.subcategoryId))) {
        return false;
      }

      if (typeIds.isNotEmpty && (p.typeId == null || !typeIds.contains(p.typeId))) {
        return false;
      }

      if (collectionIds.isNotEmpty &&
          !p.tagIds.any((tagId) => collectionIds.contains(tagId))) {
        return false;
      }

      return true;
    }).toList();
  }

  List<Product> _productsAfterCategoryTypeCollectionBrand(
    Set<int> subcategoryIds,
    Set<int> typeIds,
    Set<int> collectionIds,
    Set<int> brandIds,
  ) {
    return _products.where((p) {
      if (subcategoryIds.isNotEmpty &&
          (p.subcategoryId == null || !subcategoryIds.contains(p.subcategoryId))) {
        return false;
      }

      if (typeIds.isNotEmpty && (p.typeId == null || !typeIds.contains(p.typeId))) {
        return false;
      }

      if (collectionIds.isNotEmpty &&
          !p.tagIds.any((tagId) => collectionIds.contains(tagId))) {
        return false;
      }

      if (brandIds.isNotEmpty && (p.brandId == null || !brandIds.contains(p.brandId))) {
        return false;
      }

      return true;
    }).toList();
  }

  List<Product> _productsBeforeSizeAndAvailability(
    Set<int> subcategoryIds,
    Set<int> typeIds,
    Set<int> collectionIds,
    Set<int> brandIds,
  ) {
    return _productsAfterCategoryTypeCollectionBrand(
      subcategoryIds,
      typeIds,
      collectionIds,
      brandIds,
    );
  }

  List<Map<String, dynamic>> _availableTypesForSubcategories(Set<int> subcategoryIds) {
    final baseProducts = _productsAfterCategoryOnly(subcategoryIds);
    final typeIdsInProducts = baseProducts
        .map((p) => p.typeId)
        .whereType<int>()
        .toSet();

    final list = _types.where((t) {
      final typeId = int.tryParse('${t['id'] ?? 0}') ?? 0;
      final subcategoryId = int.tryParse('${t['subcategoryId'] ?? t['subcategory_id'] ?? 0}') ?? 0;

      if (subcategoryIds.isNotEmpty && !subcategoryIds.contains(subcategoryId)) {
        return false;
      }

      return typeIdsInProducts.contains(typeId);
    }).toList();

    list.sort((a, b) => ('${a['name']}'.toLowerCase()).compareTo('${b['name']}'.toLowerCase()));
    return list;
  }

  List<Map<String, dynamic>> _availableCollections(
    Set<int> subcategoryIds,
    Set<int> typeIds,
  ) {
    final baseProducts = _productsAfterCategoryAndType(subcategoryIds, typeIds);
    final tagIds = <int>{};

    for (final p in baseProducts) {
      tagIds.addAll(p.tagIds);
    }

    final list = _collections.where((c) {
      final id = int.tryParse('${c['id'] ?? 0}') ?? 0;
      return tagIds.contains(id);
    }).toList();

    list.sort((a, b) => ('${a['name']}'.toLowerCase()).compareTo('${b['name']}'.toLowerCase()));
    return list;
  }

  List<Map<String, dynamic>> _availableBrands(
    Set<int> subcategoryIds,
    Set<int> typeIds,
    Set<int> collectionIds,
  ) {
    final baseProducts =
        _productsAfterCategoryTypeCollection(subcategoryIds, typeIds, collectionIds);
    final brandIds = baseProducts.map((p) => p.brandId).whereType<int>().toSet();

    final list = _brands.where((b) {
      final id = int.tryParse('${b['id'] ?? 0}') ?? 0;
      return brandIds.contains(id);
    }).toList();

    list.sort((a, b) => ('${a['name']}'.toLowerCase()).compareTo('${b['name']}'.toLowerCase()));
    return list;
  }

  List<String> _availableSizesDynamic(
    Set<int> subcategoryIds,
    Set<int> typeIds,
    Set<int> collectionIds,
    Set<int> brandIds,
  ) {
    final baseProducts = _productsBeforeSizeAndAvailability(
      subcategoryIds,
      typeIds,
      collectionIds,
      brandIds,
    );

    final sizes = <String>{};
    for (final p in baseProducts) {
      sizes.addAll(p.availableSizes);
    }

    final list = sizes.toList()..sort();
    return list;
  }

  List<Product> get _filteredProducts {
    final list = _products.where((p) {
      if (_selectedSubcategoryIds.isNotEmpty &&
          (p.subcategoryId == null || !_selectedSubcategoryIds.contains(p.subcategoryId))) {
        return false;
      }

      if (_selectedTypeIds.isNotEmpty &&
          (p.typeId == null || !_selectedTypeIds.contains(p.typeId))) {
        return false;
      }

      if (_selectedCollectionIds.isNotEmpty &&
          !p.tagIds.any((tagId) => _selectedCollectionIds.contains(tagId))) {
        return false;
      }

      if (_selectedBrandIds.isNotEmpty &&
          (p.brandId == null || !_selectedBrandIds.contains(p.brandId))) {
        return false;
      }

      if (_selectedSizes.isNotEmpty) {
        final hasSize = p.availableSizes.any((s) => _selectedSizes.contains(s));
        if (!hasSize) return false;
      }

      if (_availability == 'in_stock' && !p.inStock) {
        return false;
      }

      if (_availability == 'out_of_stock' && p.inStock) {
        return false;
      }

      if (_saleOnly && !_isOnSale(p)) {
        return false;
      }

      return true;
    }).toList();

    if (_sortValue == 'price_low') {
      list.sort((a, b) => a.basePrice.compareTo(b.basePrice));
    } else if (_sortValue == 'price_high') {
      list.sort((a, b) => b.basePrice.compareTo(a.basePrice));
    } else if (_sortValue == 'name_az') {
      list.sort((a, b) => a.name.toLowerCase().compareTo(b.name.toLowerCase()));
    } else if (_sortValue == 'name_za') {
      list.sort((a, b) => b.name.toLowerCase().compareTo(a.name.toLowerCase()));
    }

    return list;
  }

  @override
  Widget build(BuildContext context) {
    final args =
        ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;

    final title = (args?['title'] ?? 'PRODUCTS').toString();

    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      drawer: const DrippyDrawer(),
      body: Column(
        children: [
          Builder(
            builder: (context) => DrippyHeader(
              showBack: true,
              showMenu: true,
              title: title.toUpperCase(),
              onMenuTap: () => Scaffold.of(context).openDrawer(),
            ),
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 18, 12, 16),
              child: _loading
                  ? const Center(child: CircularProgressIndicator())
                  : Column(
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: InkWell(
                                onTap: _openSortSheet,
                                child: Container(
                                  height: 42,
                                  alignment: Alignment.center,
                                  decoration: BoxDecoration(
                                    border: Border.all(color: DrippyColors.borderSoft),
                                    color: DrippyColors.cardBackground,
                                  ),
                                  child: const Text(
                                    'SORT',
                                    style: TextStyle(
                                      fontSize: 13,
                                      letterSpacing: 0.6,
                                      color: DrippyColors.textPrimary,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: InkWell(
                                onTap: _openFilterSheet,
                                child: Container(
                                  height: 42,
                                  alignment: Alignment.center,
                                  decoration: BoxDecoration(
                                    border: Border.all(color: DrippyColors.borderSoft),
                                    color: DrippyColors.cardBackground,
                                  ),
                                  child: const Text(
                                    'FILTER',
                                    style: TextStyle(
                                      fontSize: 13,
                                      letterSpacing: 0.6,
                                      color: DrippyColors.textPrimary,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),
                        Align(
                          alignment: Alignment.centerLeft,
                          child: Text(
                            '${_filteredProducts.length} item(s)',
                            style: const TextStyle(
                              fontSize: 13,
                              color: DrippyColors.textPrimary,
                            ),
                          ),
                        ),
                        const SizedBox(height: 12),
                        Expanded(
                          child: _filteredProducts.isEmpty
                              ? const Center(
                                  child: Text(
                                    'No products found',
                                    style: TextStyle(
                                      fontSize: 16,
                                      color: DrippyColors.textPrimary,
                                    ),
                                  ),
                                )
                              : GridView.builder(
                                  itemCount: _filteredProducts.length,
                                  gridDelegate:
                                      const SliverGridDelegateWithFixedCrossAxisCount(
                                    crossAxisCount: 2,
                                    crossAxisSpacing: 12,
                                    mainAxisSpacing: 14,
                                    childAspectRatio: 0.58,
                                  ),
                                  itemBuilder: (_, i) => _productCard(_filteredProducts[i]),
                                ),
                        ),
                      ],
                    ),
            ),
          ),
        ],
      ),
    );
  }

  void _openSortSheet() {
    showModalBottomSheet(
      context: context,
      backgroundColor: DrippyColors.pageBackground,
      builder: (context) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Wrap(
              children: [
                _sortItem('Default', 'default'),
                _sortItem('Price: Low to High', 'price_low'),
                _sortItem('Price: High to Low', 'price_high'),
                _sortItem('Name: A-Z', 'name_az'),
                _sortItem('Name: Z-A', 'name_za'),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _sortItem(String label, String value) {
    return ListTile(
      title: Text(
        label,
        style: const TextStyle(color: DrippyColors.textPrimary),
      ),
      trailing: _sortValue == value
          ? const Icon(Icons.check, color: DrippyColors.textPrimary)
          : null,
      onTap: () {
        setState(() {
          _sortValue = value;
        });
        Navigator.pop(context);
      },
    );
  }

  void _openFilterSheet() {
    final tempSubcategories = Set<int>.from(_selectedSubcategoryIds);
    final tempTypes = Set<int>.from(_selectedTypeIds);
    final tempCollections = Set<int>.from(_selectedCollectionIds);
    final tempBrands = Set<int>.from(_selectedBrandIds);
    final tempSizes = Set<String>.from(_selectedSizes);
    String tempAvailability = _availability;
    bool tempSaleOnly = _saleOnly;

    final tempExpandedSections = <String, bool>{
  'category': true,
  'type': true,
  'collection': false,
  'brand': false,
  'size': false,
  'availability': false,
  'sale': true,
};

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: DrippyColors.pageBackground,
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            final availableTypes = _availableTypesForSubcategories(tempSubcategories);
            final availableCollections =
                _availableCollections(tempSubcategories, tempTypes);
            final availableBrands =
                _availableBrands(tempSubcategories, tempTypes, tempCollections);
            final availableSizes = _availableSizesDynamic(
              tempSubcategories,
              tempTypes,
              tempCollections,
              tempBrands,
            );

            tempTypes.removeWhere((id) =>
                !availableTypes.any((item) => (item['id'] as int? ?? 0) == id));
            tempCollections.removeWhere((id) =>
                !availableCollections.any((item) => (item['id'] as int? ?? 0) == id));
            tempBrands.removeWhere((id) =>
                !availableBrands.any((item) => (item['id'] as int? ?? 0) == id));
            tempSizes.removeWhere((size) => !availableSizes.contains(size));

            return SafeArea(
              child: SizedBox(
                height: MediaQuery.of(context).size.height * 0.86,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(14, 16, 14, 12),
                  child: Column(
                    children: [
                      const Text(
                        'FILTER',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                          color: DrippyColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 18),
                      Expanded(
                        child: SingleChildScrollView(
                          child: Column(
                            children: [
                              _buildFilterSection(
  title: 'CATEGORY',
  expanded: tempExpandedSections['category'] ?? false,
  onToggle: () {
    setModalState(() {
      tempExpandedSections['category'] =
          !(tempExpandedSections['category'] ?? false);
    });
  },
  children: [
                                  _allTile(
                                    label: 'All',
                                    selected: tempSubcategories.isEmpty,
                                    onTap: () {
                                      setModalState(() {
                                        tempSubcategories.clear();
                                        tempTypes.clear();
                                      });
                                    },
                                  ),
                                  ..._subcategories.map((item) {
                                    final id = int.tryParse('${item['id'] ?? 0}') ?? 0;
                                    final name = '${item['name'] ?? ''}';
                                    final selected = tempSubcategories.contains(id);

                                    return _checkTile(
                                      label: name,
                                      selected: selected,
                                      onTap: () {
                                        setModalState(() {
                                          if (selected) {
                                            tempSubcategories.remove(id);
                                          } else {
                                            tempSubcategories.add(id);
                                          }
                                          tempTypes.clear();
                                        });
                                      },
                                    );
                                  }),
                                ],
                              ),
                              _buildFilterSection(
  title: 'TYPE',
  expanded: tempExpandedSections['type'] ?? false,
  onToggle: () {
    setModalState(() {
      tempExpandedSections['type'] =
          !(tempExpandedSections['type'] ?? false);
    });
  },
  children: [
                                  _allTile(
                                    label: 'All',
                                    selected: tempTypes.isEmpty,
                                    onTap: () {
                                      setModalState(() {
                                        tempTypes.clear();
                                      });
                                    },
                                  ),
                                  if (availableTypes.isEmpty)
                                    _emptyFilterText('No types available')
                                  else
                                    ...availableTypes.map((item) {
                                      final id = int.tryParse('${item['id'] ?? 0}') ?? 0;
                                      final name = '${item['name'] ?? ''}';
                                      final selected = tempTypes.contains(id);

                                      return _checkTile(
                                        label: name,
                                        selected: selected,
                                        onTap: () {
                                          setModalState(() {
                                            if (selected) {
                                              tempTypes.remove(id);
                                            } else {
                                              tempTypes.add(id);
                                            }
                                          });
                                        },
                                      );
                                    }),
                                ],
                              ),
                              _buildFilterSection(
  title: 'COLLECTION',
  expanded: tempExpandedSections['collection'] ?? false,
  onToggle: () {
    setModalState(() {
      tempExpandedSections['collection'] =
          !(tempExpandedSections['collection'] ?? false);
    });
  },
  children: [
                                  _allTile(
                                    label: 'All',
                                    selected: tempCollections.isEmpty,
                                    onTap: () {
                                      setModalState(() {
                                        tempCollections.clear();
                                      });
                                    },
                                  ),
                                  if (availableCollections.isEmpty)
                                    _emptyFilterText('No collections available')
                                  else
                                    ...availableCollections.map((item) {
                                      final id = int.tryParse('${item['id'] ?? 0}') ?? 0;
                                      final name = '${item['name'] ?? ''}';
                                      final selected = tempCollections.contains(id);

                                      return _checkTile(
                                        label: name,
                                        selected: selected,
                                        onTap: () {
                                          setModalState(() {
                                            if (selected) {
                                              tempCollections.remove(id);
                                            } else {
                                              tempCollections.add(id);
                                            }
                                          });
                                        },
                                      );
                                    }),
                                ],
                              ),
                              _buildFilterSection(
  title: 'BRANDS',
  expanded: tempExpandedSections['brand'] ?? false,
  onToggle: () {
    setModalState(() {
      tempExpandedSections['brand'] =
          !(tempExpandedSections['brand'] ?? false);
    });
  },
  children: [
                                  if (availableBrands.isEmpty)
                                    _emptyFilterText('No brands available')
                                  else
                                    ...availableBrands.map((item) {
                                      final id = int.tryParse('${item['id'] ?? 0}') ?? 0;
                                      final name = '${item['name'] ?? ''}';
                                      final selected = tempBrands.contains(id);

                                      return _checkTile(
                                        label: name,
                                        selected: selected,
                                        onTap: () {
                                          setModalState(() {
                                            if (selected) {
                                              tempBrands.remove(id);
                                            } else {
                                              tempBrands.add(id);
                                            }
                                          });
                                        },
                                      );
                                    }),
                                ],
                              ),
                              _buildFilterSection(
  title: 'SIZE',
  expanded: tempExpandedSections['size'] ?? false,
  onToggle: () {
    setModalState(() {
      tempExpandedSections['size'] =
          !(tempExpandedSections['size'] ?? false);
    });
  },
  children: [
                                  if (availableSizes.isEmpty)
                                    _emptyFilterText('No sizes available')
                                  else
                                    ...availableSizes.map((size) {
                                      final selected = tempSizes.contains(size);

                                      return _checkTile(
                                        label: size,
                                        selected: selected,
                                        onTap: () {
                                          setModalState(() {
                                            if (selected) {
                                              tempSizes.remove(size);
                                            } else {
                                              tempSizes.add(size);
                                            }
                                          });
                                        },
                                      );
                                    }),
                                ],
                              ),
                              _buildFilterSection(
  title: 'AVAILABILITY',
  expanded: tempExpandedSections['availability'] ?? false,
  onToggle: () {
    setModalState(() {
      tempExpandedSections['availability'] =
          !(tempExpandedSections['availability'] ?? false);
    });
  },
  children: [
                                  _radioTile(
                                    label: 'All',
                                    selected: tempAvailability == 'all',
                                    onTap: () {
                                      setModalState(() {
                                        tempAvailability = 'all';
                                      });
                                    },
                                  ),
                                  _radioTile(
                                    label: 'In Stock',
                                    selected: tempAvailability == 'in_stock',
                                    onTap: () {
                                      setModalState(() {
                                        tempAvailability = 'in_stock';
                                      });
                                    },
                                  ),
                                  _radioTile(
                                    label: 'Out of Stock',
                                    selected: tempAvailability == 'out_of_stock',
                                    onTap: () {
                                      setModalState(() {
                                        tempAvailability = 'out_of_stock';
                                      });
                                    },
                                  ),
                                ],
                              ),
                                _buildFilterSection(
  title: 'SALE',
  expanded: tempExpandedSections['sale'] ?? false,
  onToggle: () {
    setModalState(() {
      tempExpandedSections['sale'] =
          !(tempExpandedSections['sale'] ?? false);
    });
  },
  children: [
                                  SwitchListTile(
                                    value: tempSaleOnly,
                                    activeThumbColor: DrippyColors.midnightBlack,
                                    contentPadding: EdgeInsets.zero,
                                    title: const Text(
                                      'Sale Only',
                                      style: TextStyle(
                                        color: DrippyColors.textPrimary,
                                      ),
                                    ),
                                    onChanged: (value) {
                                      setModalState(() {
                                        tempSaleOnly = value;
                                      });
                                    },
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Expanded(
                            child: OutlinedButton(
                              onPressed: () {
                                setState(() {
                                  _selectedSubcategoryIds.clear();
                                  _selectedTypeIds.clear();
                                  _selectedCollectionIds.clear();
                                  _selectedBrandIds.clear();
                                  _selectedSizes.clear();
                                  _availability = 'all';
                                  _saleOnly = false;
                                });
                                Navigator.pop(context);
                              },
                              style: OutlinedButton.styleFrom(
                                side: const BorderSide(color: DrippyColors.midnightBlack),
                                shape: const RoundedRectangleBorder(
                                  borderRadius: BorderRadius.zero,
                                ),
                              ),
                              child: const Text(
                                'RESET',
                                style: TextStyle(color: DrippyColors.textPrimary),
                              ),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: FilledButton(
                              onPressed: () {
                                setState(() {
                                  _selectedSubcategoryIds
                                    ..clear()
                                    ..addAll(tempSubcategories);
                                  _selectedTypeIds
                                    ..clear()
                                    ..addAll(tempTypes);
                                  _selectedCollectionIds
                                    ..clear()
                                    ..addAll(tempCollections);
                                  _selectedBrandIds
                                    ..clear()
                                    ..addAll(tempBrands);
                                  _selectedSizes
                                    ..clear()
                                    ..addAll(tempSizes);
                                  _availability = tempAvailability;
                                  _saleOnly = tempSaleOnly;
                                });
                                Navigator.pop(context);
                              },
                              style: FilledButton.styleFrom(
                                backgroundColor: DrippyColors.midnightBlack,
                                foregroundColor: DrippyColors.textOnDark,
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
              ),
            );
          },
        );
      },
    );
  }

Widget _buildFilterSection({
  required String title,
  required bool expanded,
  required VoidCallback onToggle,
  required List<Widget> children,
}) {
  return Container(
    margin: const EdgeInsets.only(bottom: 12),
    decoration: BoxDecoration(
      color: DrippyColors.cardBackground,
      border: Border.all(color: DrippyColors.borderSoft),
      borderRadius: BorderRadius.circular(10),
    ),
    child: Column(
      children: [
        InkWell(
          borderRadius: BorderRadius.circular(10),
          onTap: onToggle,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
            child: Row(
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: DrippyColors.textPrimary,
                  ),
                ),
                const Spacer(),
                AnimatedRotation(
                  turns: expanded ? 0.5 : 0,
                  duration: const Duration(milliseconds: 200),
                  child: const Icon(
                    Icons.keyboard_arrow_down,
                    color: DrippyColors.textPrimary,
                  ),
                ),
              ],
            ),
          ),
        ),
        AnimatedCrossFade(
          duration: const Duration(milliseconds: 220),
          crossFadeState:
              expanded ? CrossFadeState.showSecond : CrossFadeState.showFirst,
          firstChild: const SizedBox.shrink(),
          secondChild: Padding(
            padding: const EdgeInsets.fromLTRB(14, 0, 14, 10),
            child: Column(children: children),
          ),
        ),
      ],
    ),
  );
}


  Widget _checkTile({
    required String label,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return CheckboxListTile(
      value: selected,
      activeColor: DrippyColors.midnightBlack,
      contentPadding: EdgeInsets.zero,
      title: Text(
        label,
        style: const TextStyle(color: DrippyColors.textPrimary),
      ),
      controlAffinity: ListTileControlAffinity.trailing,
      onChanged: (_) => onTap(),
    );
  }

  Widget _radioTile({
    required String label,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return ListTile(
      contentPadding: EdgeInsets.zero,
      title: Text(
        label,
        style: const TextStyle(color: DrippyColors.textPrimary),
      ),
      trailing: Icon(
        selected ? Icons.radio_button_checked : Icons.radio_button_off,
        color: selected ? DrippyColors.midnightBlack : DrippyColors.deepSlateGray,
      ),
      onTap: onTap,
    );
  }

  Widget _allTile({
    required String label,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return ListTile(
      contentPadding: EdgeInsets.zero,
      title: Text(
        label,
        style: TextStyle(
          color: selected ? DrippyColors.midnightBlack : DrippyColors.textPrimary,
          fontWeight: selected ? FontWeight.w700 : FontWeight.w400,
        ),
      ),
      trailing: Icon(
        selected ? Icons.check_circle : Icons.circle_outlined,
        color: selected ? DrippyColors.midnightBlack : DrippyColors.deepSlateGray,
      ),
      onTap: onTap,
    );
  }

  Widget _emptyFilterText(String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Align(
        alignment: Alignment.centerLeft,
        child: Text(
          text,
          style: const TextStyle(
            color: DrippyColors.textSecondary,
            fontSize: 13,
          ),
        ),
      ),
    );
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
        duration: const Duration(seconds: 1),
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



 Widget _productCard(Product p) {
  final price = '${p.basePrice.toStringAsFixed(0)} EGP';
  final oldPrice = p.compareAtPrice != null
      ? '${p.compareAtPrice!.toStringAsFixed(0)} EGP'
      : null;
  final isLiked = wishlistNotifier.value.any((item) => item.id == p.id);
  final isOnSale = _isOnSale(p);

  return Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Expanded(
        child: Stack(
          children: [
            Positioned.fill(
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () {
                  Navigator.pushNamed(
                    context,
                    ProductDetailsScreen.route,
                    arguments: p,
                  );
                },
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(0),
                  child: drippyImage(
                    _productImage(p),
                    fit: BoxFit.cover,
                  ),
                ),
              ),
            ),
            if (isOnSale)
              Positioned(
                top: 6,
                left: 6,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: DrippyColors.accent,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Text(
                    'SALE',
                    style: TextStyle(
                      fontSize: 8,
                      color: DrippyColors.textPrimary,
                    ),
                  ),
                ),
              ),
            if (!p.inStock)
              Positioned(
                left: 6,
                bottom: 6,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: DrippyColors.midnightBlack.withOpacity(0.75),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Text(
                    'OUT OF STOCK',
                    style: TextStyle(
                      fontSize: 8,
                      color: DrippyColors.textOnDark,
                    ),
                  ),
                ),
              ),
            Positioned(
              right: 6,
              top: 6,
              child: CircleAvatar(
                radius: 11,
                backgroundColor: DrippyColors.cardBackground,
                child: const Icon(
                  Icons.shopping_bag_outlined,
                  size: 13,
                  color: DrippyColors.deepSlateGray,
                ),
              ),
            ),
            Positioned(
              right: 6,
              bottom: 6,
              child: Material(
                color: Colors.transparent,
                child: InkWell(
                  borderRadius: BorderRadius.circular(30),
                  onTap: () => _handleWishlistTap(p),
                  child: CircleAvatar(
                    radius: 11,
                    backgroundColor: DrippyColors.cardBackground,
                    child: Icon(
                      isLiked ? Icons.favorite : Icons.favorite_border,
                      size: 13,
                      color: isLiked
                          ? DrippyColors.navyBlue
                          : DrippyColors.deepSlateGray,
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
      const SizedBox(height: 8),
      Text(
        p.name,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: const TextStyle(
          fontSize: 14,
          color: DrippyColors.textPrimary,
        ),
      ),
      const SizedBox(height: 2),
      Row(
        children: [
          Text(
            price,
            style: const TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w500,
              color: DrippyColors.textPrimary,
            ),
          ),
          const SizedBox(width: 6),
          if (oldPrice != null)
            Text(
              oldPrice,
              style: const TextStyle(
                fontSize: 11,
                color: DrippyColors.deepSlateGray,
                decoration: TextDecoration.lineThrough,
              ),
            ),
        ],
      ),
    ],
  );
}
}