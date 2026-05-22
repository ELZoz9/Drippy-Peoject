import 'dart:async';
import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';

import '../app_state.dart';
import '../models/product.dart';
import '../models/category.dart';
import '../models/home_banner.dart';
import '../models/home_collection.dart';
import '../widgets/drippy_header.dart';
import '../widgets/drippy_image.dart';
import '../widgets/drippy_drawer.dart';
import '../utils/media_url.dart';
import '../app_theme.dart';
import 'product_details_screen.dart';
import 'product_listing_screen.dart';
import 'categories_screen.dart';

class HomeScreen extends StatefulWidget {
  static const route = '/home';
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final PageController _bannerCtrl = PageController(viewportFraction: 1);
  int _bannerIndex = 0;
  Timer? _autoTimer;
  int _homeLoadRequestId = 0;

  bool _loading = true;
  List<Product> _products = [];
  List<Category> _categories = [];
  List<HomeBanner> _heroBanners = [];
  HomeBanner? _secondaryBanner;
  List<HomeCollection> _homeCollections = [];
  final Map<int, List<Product>> _collectionProducts = {};

  final ScrollController _scrollController = ScrollController();
  bool _showAppBar = true;
  double _lastOffset = 0;
  VideoPlayerController? _secondaryVideoController;

  @override
  void initState() {
    super.initState();
    _loadHome();
    selectedDepartmentNotifier.addListener(_handleDepartmentChange);

    _scrollController.addListener(() {
      final currentOffset = _scrollController.offset;

      if (currentOffset > _lastOffset + 8 && _showAppBar) {
        setState(() => _showAppBar = false);
      } else if (currentOffset < _lastOffset - 8 && !_showAppBar) {
        setState(() => _showAppBar = true);
      }

      _lastOffset = currentOffset;
    });
  }

  void _handleDepartmentChange() {
    _loadHome();
  }

  List<HomeCollection> get _visibleHomeCollections {
    final visible = _homeCollections.where((collection) {
      final items = _collectionProducts[collection.id] ?? [];
      return items.isNotEmpty;
    }).toList();

    visible.sort((a, b) => a.sortOrder.compareTo(b.sortOrder));
    return visible;
  }

  Future<void> _loadHome() async {
    final requestId = ++_homeLoadRequestId;
    setState(() {
      _loading = true;
    });

    final department = selectedDepartmentNotifier.value;

    List<Category> loadedCategories = [];
    List<Product> loadedProducts = [];
    List<HomeBanner> banners = [];
    List<HomeCollection> collections = [];
    final Map<int, List<Product>> collectionProducts = {};

    try {
      final categoriesRes = await categoriesService.list(audience: department);

      if (categoriesRes['success'] == true &&
          categoriesRes['categories'] is List) {
        loadedCategories = (categoriesRes['categories'] as List)
            .whereType<Map>()
            .map((e) => Category.fromJson(Map<String, dynamic>.from(e)))
            .where((c) => c.parentId == null)
            .toList();
      }
    } catch (e) {
      debugPrint('HOME categories error: $e');
    }

    try {
      final productsRes = await productsService.list();

      if (productsRes['success'] == true && productsRes['products'] is List) {
        loadedProducts = (productsRes['products'] as List)
            .whereType<Map>()
            .map((e) => Product.fromJson(Map<String, dynamic>.from(e)))
            .toList();
      }
    } catch (e) {
      debugPrint('HOME products error: $e');
    }

    try {
      banners = await homeBannersService.list(audience: department);
    } catch (e) {
      debugPrint('HOME banners error: $e');
    }

    try {
      collections = await homeCollectionsService.list(audience: department);
    } catch (e) {
      debugPrint('HOME collections error: $e');
    }

    final hero = banners
      .where((b) => b.placement == 'hero' && b.isActive == 1)
      .toList()
      ..sort((a, b) => a.id.compareTo(b.id));

    final secondary = banners
        .where((b) => b.placement == 'secondary' && b.isActive == 1)
        .cast<HomeBanner?>()
        .firstWhere((_) => true, orElse: () => null);

    final homeCollections = collections
      .where((c) => c.showOnHome == 1 && c.isActive == 1)
      .toList()
      ..sort((a, b) => a.id.compareTo(b.id));

    if (homeCollections.isNotEmpty) {
      for (final collection in homeCollections) {
        try {
          final items = await homeCollectionsService.products(collection.id);
          collectionProducts[collection.id] = items;
        } catch (e) {
          debugPrint('HOME collection products error [${collection.id}]: $e');
          collectionProducts[collection.id] = [];
        }
      }
    }

    if (_isStaleHomeLoad(requestId, department)) return;

    VideoPlayerController? secondaryController;
    try {
      secondaryController = await _buildSecondaryVideoController(secondary);
    } catch (e) {
      debugPrint('HOME secondary video error: $e');
    }

    if (_isStaleHomeLoad(requestId, department)) {
      await secondaryController?.dispose();
      return;
    }

    await _secondaryVideoController?.dispose();
    _secondaryVideoController = secondaryController;

    setState(() {
      _categories = loadedCategories;
      _products = loadedProducts;
      _heroBanners = hero;
      _secondaryBanner = secondary;
      _homeCollections = homeCollections;
      _bannerIndex = 0;
      _collectionProducts
        ..clear()
        ..addAll(collectionProducts);
      _loading = false;
    });

    categoryCatalogNotifier.value = loadedCategories;
    productCatalogNotifier.value = loadedProducts;
    homeBannersNotifier.value = banners;
    homeCollectionsNotifier.value = collections;

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted ||
          _homeLoadRequestId != requestId ||
          !_bannerCtrl.hasClients) {
        return;
      }

      _bannerCtrl.jumpToPage(0);
    });

    _startAutoScroll();
  }

  bool _isStaleHomeLoad(int requestId, String department) {
    return !mounted ||
        requestId != _homeLoadRequestId ||
        selectedDepartmentNotifier.value != department;
  }

  Future<VideoPlayerController?> _buildSecondaryVideoController(
    HomeBanner? banner,
  ) async {
    if (banner == null ||
        banner.mediaType != 'video' ||
        banner.mediaUrl.isEmpty) {
      return null;
    }

    final videoUrl = banner.mediaUrl
        .replaceAll('http://localhost:5000', 'http://10.0.2.2:5000')
        .replaceAll('http://127.0.0.1:5000', 'http://10.0.2.2:5000');

    final controller = VideoPlayerController.networkUrl(Uri.parse(videoUrl));
    await controller.initialize();
    await controller.setLooping(true);
    await controller.setVolume(0);
    await controller.play();
    return controller;
  }

  void _startAutoScroll() {
    _autoTimer?.cancel();

    if (_heroBanners.length <= 1) return;

    _autoTimer = Timer.periodic(const Duration(seconds: 4), (_) {
      if (!mounted || _heroBanners.isEmpty) return;

      final next = (_bannerIndex + 1) % _heroBanners.length;
      _bannerCtrl.animateToPage(
        next,
        duration: const Duration(milliseconds: 450),
        curve: Curves.easeInOut,
      );
    });
  }

  String _productImage(Product p) => resolveMediaUrl(p.imageUrl?.trim());
  String _categoryImage(Category c) => resolveMediaUrl(c.imageUrl?.trim());

  bool _matchesDepartment(Product p, String department) {
    final productDepartment = (p.department ?? 'unisex').toLowerCase();

    if (department == 'women') {
      return productDepartment == 'women' || productDepartment == 'unisex';
    }

    return productDepartment == 'men' || productDepartment == 'unisex';
  }

  List<Product> _filteredProducts(String department) {
    return _products.where((p) => _matchesDepartment(p, department)).toList();
  }

  void _openCollection(HomeBanner banner) {
    if (banner.collectionId == null) return;

    Navigator.pushNamed(
      context,
      ProductListingScreen.route,
      arguments: {
        'title': (banner.collectionName ?? banner.title).toString(),
        'collectionId': banner.collectionId,
      },
    );
  }

  void _openCollectionSection(HomeCollection collection) {
    Navigator.pushNamed(
      context,
      ProductListingScreen.route,
      arguments: {
        'title': collection.name,
        'collectionId': collection.id,
      },
    );
  }

  @override
  void dispose() {
    selectedDepartmentNotifier.removeListener(_handleDepartmentChange);
    _autoTimer?.cancel();
    _bannerCtrl.dispose();
    _scrollController.dispose();
    _secondaryVideoController?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final screenWidth = MediaQuery.sizeOf(context).width;
    final bool isCompact = screenWidth < 380;

    final double horizontalPadding = isCompact ? 10 : 12;
    final double topSpacing = isCompact ? 10 : 12;

    return Scaffold(
      drawer: const DrippyDrawer(),
      backgroundColor: DrippyColors.pageBackground,
      floatingActionButton: FloatingActionButton(
        backgroundColor: DrippyColors.buttonPrimary,
        foregroundColor: DrippyColors.buttonPrimaryText,
        tooltip: 'Cart',
        onPressed: () => Navigator.pushNamed(context, '/cart'),
        child: const Icon(Icons.shopping_bag_outlined),
      ),
      body: Column(
        children: [
          if (_showAppBar)
            Builder(
              builder: (context) => DrippyHeader(
                showBack: false,
                showMenu: true,
                onMenuTap: () => Scaffold.of(context).openDrawer(),
              ),
            ),
          Expanded(
            child: ValueListenableBuilder<String>(
              valueListenable: selectedDepartmentNotifier,
              builder: (context, selectedDepartment, _) {
                final filteredProducts = _filteredProducts(selectedDepartment);
                final visibleCollections = _visibleHomeCollections;

                return RefreshIndicator(
                  onRefresh: _loadHome,
                  child: SingleChildScrollView(
                    controller: _scrollController,
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: EdgeInsets.fromLTRB(
                      horizontalPadding,
                      4,
                      horizontalPadding,
                      18,
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        SizedBox(height: isCompact ? 2 : 4),
                        _genderTabs(selectedDepartment, isCompact: isCompact),
                        SizedBox(height: topSpacing),

                        if (_heroBanners.isNotEmpty) ...[
                          _heroBannerSlider(isCompact: isCompact),
                          const SizedBox(height: 16),
                        ],

                        _sectionHeaderCompact(
                          'CATEGORIES',
                          filteredProducts,
                          isCompact: isCompact,
                          onTap: () {
                            Navigator.pushNamed(context, CategoriesScreen.route);
                          },
                        ),
                        const SizedBox(height: 10),

                        SizedBox(
                          height: isCompact ? 92 : 96,
                          child: ListView.separated(
                            scrollDirection: Axis.horizontal,
                            itemCount: _categories.length,
                            separatorBuilder: (_, __) =>
                                SizedBox(width: isCompact ? 8 : 10),
                            itemBuilder: (_, i) {
                              final c = _categories[i];
                              final imageSize = isCompact ? 56.0 : 60.0;
                              final labelWidth = isCompact ? 62.0 : 68.0;

                              return GestureDetector(
                                onTap: () {
                                  Navigator.pushNamed(
                                    context,
                                    ProductListingScreen.route,
                                    arguments: {
                                      'title': c.name,
                                      'categoryId': c.id,
                                    },
                                  );
                                },
                                child: Column(
                                  children: [
                                    ClipOval(
                                      child: SizedBox(
                                        width: imageSize,
                                        height: imageSize,
                                        child: drippyImage(
                                          _categoryImage(c),
                                          fit: BoxFit.cover,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(height: 6),
                                    SizedBox(
                                      width: labelWidth,
                                      child: Text(
                                        c.name,
                                        textAlign: TextAlign.center,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: TextStyle(
                                          fontSize: isCompact ? 11 : 12,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              );
                            },
                          ),
                        ),

                        const SizedBox(height: 18),

                        if (_loading) ...[
                          const SizedBox(height: 20),
                          const Center(child: CircularProgressIndicator()),
                          const SizedBox(height: 20),
                        ] else ...[
                          if (visibleCollections.isNotEmpty) ...[
                            _sectionHeaderCompact(
                              visibleCollections.first.name.toUpperCase(),
                              _collectionProducts[visibleCollections.first.id] ?? [],
                              isCompact: isCompact,
                              onTap: () =>
                                  _openCollectionSection(visibleCollections.first),
                            ),
                            const SizedBox(height: 8),
                            _homeCollectionSection(
                              visibleCollections.first,
                              _collectionProducts[visibleCollections.first.id] ?? [],
                              isCompact: isCompact,
                            ),
                            const SizedBox(height: 20),
                          ],

                          if (_secondaryBanner != null) ...[
                            _secondaryBannerCard(_secondaryBanner!),
                            const SizedBox(height: 24),
                          ],

                          for (final collection in visibleCollections.skip(1)) ...[
                            _sectionHeaderCompact(
                              collection.name.toUpperCase(),
                              _collectionProducts[collection.id] ?? [],
                              isCompact: isCompact,
                              onTap: () => _openCollectionSection(collection),
                            ),
                            const SizedBox(height: 8),
                            _homeCollectionSection(
                              collection,
                              _collectionProducts[collection.id] ?? [],
                              isCompact: isCompact,
                            ),
                            const SizedBox(height: 18),
                          ],
                        ],
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _heroBannerSlider({required bool isCompact}) {
    final screenWidth = MediaQuery.sizeOf(context).width;
    final double bannerHeight = isCompact ? screenWidth * 0.90 : screenWidth * 0.82;

    return Column(
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(4),
          child: SizedBox(
            height: bannerHeight.clamp(250.0, 360.0),
            width: double.infinity,
            child: PageView.builder(
              controller: _bannerCtrl,
              itemCount: _heroBanners.length,
              onPageChanged: (i) {
                setState(() => _bannerIndex = i);
              },
              itemBuilder: (_, i) {
                final banner = _heroBanners[i];

                return GestureDetector(
                  onTap: () => _openCollection(banner),
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      drippyImage(
                        resolveMediaUrl(banner.mediaUrl),
                        fit: BoxFit.cover,
                        alignment: Alignment.topCenter,
                        width: double.infinity,
                      ),
                      Container(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topCenter,
                            end: Alignment.bottomCenter,
                            colors: [
                              Colors.black.withOpacity(0.10),
                              Colors.black.withOpacity(0.18),
                            ],
                          ),
                        ),
                      ),
                      Positioned(
                        left: 0,
                        right: 0,
                        bottom: isCompact ? 26 : 34,
                        child: Column(
                          children: [
                            Padding(
                              padding: EdgeInsets.symmetric(
                                horizontal: isCompact ? 20 : 30,
                              ),
                              child: Text(
                                banner.title,
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  color: Colors.white,
                                  fontSize: isCompact ? 16 : 18,
                                  fontWeight: FontWeight.w600,
                                  letterSpacing: 1.0,
                                ),
                              ),
                            ),
                            const SizedBox(height: 10),
                            Container(
                              padding: EdgeInsets.symmetric(
                                horizontal: isCompact ? 18 : 22,
                                vertical: 8,
                              ),
                              color: Colors.black.withOpacity(0.65),
                              child: Text(
                                'SHOP NOW',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontSize: isCompact ? 9 : 10,
                                  letterSpacing: 1,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        ),
        const SizedBox(height: 10),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: List.generate(
            _heroBanners.length,
            (index) => AnimatedContainer(
              duration: const Duration(milliseconds: 250),
              margin: const EdgeInsets.symmetric(horizontal: 3),
              width: _bannerIndex == index ? 18 : 7,
              height: 7,
              decoration: BoxDecoration(
                color: _bannerIndex == index
                    ? Colors.black
                    : DrippyColors.accent,
                borderRadius: BorderRadius.circular(20),
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _secondaryBannerCard(HomeBanner banner) {
    final controller = _secondaryVideoController;

    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => _openCollection(banner),
      child: SizedBox(
        width: double.infinity,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(0),
          child: AspectRatio(
            aspectRatio: 9 / 16,
            child: banner.mediaType == 'video' &&
                    controller != null &&
                    controller.value.isInitialized
                ? Stack(
                    fit: StackFit.expand,
                    children: [
                      FittedBox(
                        fit: BoxFit.cover,
                        child: SizedBox(
                          width: controller.value.size.width,
                          height: controller.value.size.height,
                          child: VideoPlayer(controller),
                        ),
                      ),
                      Positioned.fill(
                        child: GestureDetector(
                          behavior: HitTestBehavior.opaque,
                          onTap: () => _openCollection(banner),
                          child: Container(color: Colors.transparent),
                        ),
                      ),
                    ],
                  )
                : Stack(
                    fit: StackFit.expand,
                    children: [
                      drippyImage(
                        resolveMediaUrl(banner.mediaUrl),
                        fit: BoxFit.cover,
                        width: double.infinity,
                      ),
                      Positioned.fill(
                        child: GestureDetector(
                          behavior: HitTestBehavior.opaque,
                          onTap: () => _openCollection(banner),
                          child: Container(color: Colors.transparent),
                        ),
                      ),
                    ],
                  ),
          ),
        ),
      ),
    );
  }

  Widget _genderTabs(String selectedDepartment, {required bool isCompact}) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        _genderTab(
          label: 'WOMEN',
          selected: selectedDepartment == 'women',
          isCompact: isCompact,
          onTap: () => selectedDepartmentNotifier.value = 'women',
        ),
        SizedBox(width: isCompact ? 22 : 28),
        _genderTab(
          label: 'MEN',
          selected: selectedDepartment == 'men',
          isCompact: isCompact,
          onTap: () => selectedDepartmentNotifier.value = 'men',
        ),
      ],
    );
  }

  Widget _genderTab({
    required String label,
    required bool selected,
    required bool isCompact,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      child: Column(
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: isCompact ? 10 : 11,
              letterSpacing: 0.6,
              color: Colors.black,
              fontWeight: selected ? FontWeight.w600 : FontWeight.w400,
            ),
          ),
          const SizedBox(height: 4),
          Container(
            width: 24,
            height: 2,
            color: selected ? const Color(0xFFE6D7A8) : Colors.transparent,
          ),
        ],
      ),
    );
  }

  Widget _sectionHeaderCompact(
    String title,
    List<Product> products, {
    required bool isCompact,
    VoidCallback? onTap,
  }) {
    return Row(
      children: [
        Expanded(
          child: Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontWeight: FontWeight.w600,
              fontSize: isCompact ? 10 : 11,
              letterSpacing: 0.6,
            ),
          ),
        ),
        const SizedBox(width: 8),
        TextButton(
          onPressed: onTap ??
              () {
                Navigator.pushNamed(
                  context,
                  ProductListingScreen.route,
                  arguments: {
                    'title': title,
                    'products': products,
                  },
                );
              },
          style: TextButton.styleFrom(padding: EdgeInsets.zero),
          child: Text(
            'See All >',
            style: TextStyle(
              color: Colors.black,
              fontSize: isCompact ? 9 : 10,
            ),
          ),
        ),
      ],
    );
  }

  Widget _homeCollectionSection(
    HomeCollection collection,
    List<Product> items, {
    required bool isCompact,
  }) {
    if (items.isEmpty) {
      return const SizedBox.shrink();
    }

    final double cardWidth = isCompact ? 128 : 140;
    final double sectionHeight = isCompact ? 208 : 220;

    return SizedBox(
      height: sectionHeight,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: items.length,
        separatorBuilder: (_, __) => SizedBox(width: isCompact ? 8 : 10),
        itemBuilder: (_, i) => SizedBox(
          width: cardWidth,
          child: _homeCard(items[i], isCompact: isCompact),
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


Widget _homeCard(Product p, {required bool isCompact}) {
  final price = '${p.basePrice.toStringAsFixed(0)} EGP';
  final isLiked = wishlistNotifier.value.any((item) => item.id == p.id);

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
            if (p.compareAtPrice != null && p.compareAtPrice! > p.basePrice)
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
                  child: Text(
                    '${(((p.compareAtPrice! - p.basePrice) / p.compareAtPrice!) * 100).round()}%',
                    style: TextStyle(fontSize: isCompact ? 7 : 8),
                  ),
                ),
              ),
            Positioned(
              right: 6,
              top: 6,
              child: Material(
                color: Colors.transparent,
                child: InkWell(
                  borderRadius: BorderRadius.circular(30),
                  onTap: () => _handleWishlistTap(p),
                  child: CircleAvatar(
                    radius: isCompact ? 9 : 10,
                    backgroundColor: DrippyColors.cardBackground,
                    child: Icon(
                      isLiked ? Icons.favorite : Icons.favorite_border,
                      size: isCompact ? 11 : 12,
                      color: isLiked ? Colors.red : Colors.grey,
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
      const SizedBox(height: 6),
      Text(
        p.name,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: TextStyle(fontSize: isCompact ? 9.5 : 10),
      ),
      const SizedBox(height: 2),
      Text(
        price,
        style: TextStyle(
          fontSize: isCompact ? 9.5 : 10,
          fontWeight: FontWeight.w500,
        ),
      ),
    ],
  );
}
}

