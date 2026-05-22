import 'dart:io';

import 'package:flutter/material.dart';

import '../app_state.dart';
import '../app_theme.dart';
import '../models/product.dart';
import '../utils/media_url.dart';
import '../widgets/drippy_drawer.dart';
import '../widgets/drippy_header.dart';
import '../widgets/drippy_image.dart';
import 'auth_screen.dart';
import 'home_screen.dart';
import 'my_fit_screen.dart';

class VirtualFittingRoomScreen extends StatefulWidget {
  static const route = '/virtual-fitting-room';

  const VirtualFittingRoomScreen({super.key});

  @override
  State<VirtualFittingRoomScreen> createState() =>
      _VirtualFittingRoomScreenState();
}

class _VirtualFittingRoomScreenState extends State<VirtualFittingRoomScreen> {
  bool _didInit = false;
  bool _autoStartOnOpen = false;
  bool _isTryingOn = false;
  String _tryOnMessage = '';
  String _resultImageUrl = '';
  final DraggableScrollableController _sheetController =
      DraggableScrollableController();



  Product? _selectedTop;
  Product? _selectedBottom;
  Product? _selectedOnePiece;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();

    if (_didInit) return;
    _didInit = true;

    final args =
        ModalRoute.of(context)?.settings.arguments as Map<String, dynamic>?;

    final Product? initialProduct = args?['initialProduct'] is Product
    ? args!['initialProduct'] as Product
    : null;

_autoStartOnOpen = args?['autoStartTryOn'] == true;

_applyInitialProduct(initialProduct);

if (_autoStartOnOpen && initialProduct != null) {
  WidgetsBinding.instance.addPostFrameCallback((_) {
    if (!mounted) return;
    if (isLoggedInNotifier.value && hasCompletedMyFit) {
      _handleWearIt();
    }
  });
}
  }

  void _applyInitialProduct(Product? product) {
    if (product == null) return;

    _applyProductSelection(product, allowToggle: false);
  }

  void _selectProduct(Product product) {
    final kind = _detectProductKind(product);
    final isSelected = _isProductSelected(product);

    if (kind == _ProductKind.unknown) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          backgroundColor: DrippyColors.midnightBlack,
          content: Text(
            'This product type is not supported in VFR yet',
            style: TextStyle(color: DrippyColors.textOnDark),
          ),
        ),
      );
      return;
    }

    setState(() {
      if (isSelected) {
        _clearProductSelection(product);
        return;
      }

      _applyProductSelection(product, allowToggle: true);
    });
  }

  bool _isProductSelected(Product product) {
    return (_selectedTop?.id == product.id) ||
        (_selectedBottom?.id == product.id) ||
        (_selectedOnePiece?.id == product.id);
  }

  void _clearProductSelection(Product product) {
    if (_selectedTop?.id == product.id) {
      _selectedTop = null;
    }

    if (_selectedBottom?.id == product.id) {
      _selectedBottom = null;
    }

    if (_selectedOnePiece?.id == product.id) {
      _selectedOnePiece = null;
    }
  }

  void _applyProductSelection(
    Product product, {
    required bool allowToggle,
  }) {
    final kind = _detectProductKind(product);

    if (kind == _ProductKind.top) {
      final isSameSelected = _selectedTop?.id == product.id;
      _selectedTop = allowToggle && isSameSelected ? null : product;
      _selectedOnePiece = null;
      return;
    }

    if (kind == _ProductKind.bottom) {
      final isSameSelected = _selectedBottom?.id == product.id;
      _selectedBottom = allowToggle && isSameSelected ? null : product;
      _selectedOnePiece = null;
      return;
    }

    if (kind == _ProductKind.onePiece) {
      final isSameSelected = _selectedOnePiece?.id == product.id;

      if (allowToggle && isSameSelected) {
        _selectedOnePiece = null;
        return;
      }

      _selectedTop = null;
      _selectedBottom = null;
      _selectedOnePiece = product;
    }
  }

  bool get _hasSelectedLook {
    return _selectedOnePiece != null ||
        _selectedTop != null ||
        _selectedBottom != null;
  }

  Future<void> _handleWearIt() async {
  if (_isTryingOn) return;

  if (!_hasSelectedLook) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        backgroundColor: DrippyColors.midnightBlack,
        content: Text(
          'Please select product(s) first',
          style: TextStyle(color: DrippyColors.textOnDark),
        ),
      ),
    );
    return;
  }

  final bodyPhotoPath = currentUserBodyPhotoNotifier.value.trim();

  if (bodyPhotoPath.isEmpty) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        backgroundColor: DrippyColors.midnightBlack,
        content: Text(
          'Please complete My Fit body photo first',
          style: TextStyle(color: DrippyColors.textOnDark),
        ),
      ),
    );
    return;
  }

  final topImageUrl = _selectedOnePiece == null
      ? _selectedTop?.imageUrl?.trim() ?? ''
      : '';

  final bottomImageUrl = _selectedOnePiece == null
      ? _selectedBottom?.imageUrl?.trim() ?? ''
      : '';

  final onePieceImageUrl =
      _selectedOnePiece?.imageUrl?.trim() ?? '';

  if (topImageUrl.isEmpty &&
      bottomImageUrl.isEmpty &&
      onePieceImageUrl.isEmpty) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        backgroundColor: DrippyColors.midnightBlack,
        content: Text(
          'Selected product image is missing',
          style: TextStyle(color: DrippyColors.textOnDark),
        ),
      ),
    );
    return;
  }

  final previousResultImageUrl = _resultImageUrl.trim().isNotEmpty
      ? _resultImageUrl.trim()
      : latestVfrResultImageUrlNotifier.value.trim();

  if (_sheetController.isAttached) {
    await _sheetController.animateTo(
      0.12,
      duration: const Duration(milliseconds: 220),
      curve: Curves.easeOut,
    );
  }

  setState(() {
    _isTryingOn = true;
    _resultImageUrl = '';
    _tryOnMessage = _selectedOnePiece != null
        ? 'Preparing your look...'
        : (_selectedTop != null && _selectedBottom != null)
            ? 'Creating your full outfit...'
            : 'Trying your selected product on...';
  });

  await clearLatestVfrResultImageUrl();

  try {
    final res = await vfrService.tryOn(
      bodyPhotoPath: bodyPhotoPath,
      topImageUrl: topImageUrl.isNotEmpty ? topImageUrl : null,
      bottomImageUrl: bottomImageUrl.isNotEmpty ? bottomImageUrl : null,
      onePieceImageUrl:
          onePieceImageUrl.isNotEmpty ? onePieceImageUrl : null,
    );

    if (!mounted) return;

    if (res['success'] == true &&
        (res['resultImageUrl'] ?? '').toString().trim().isNotEmpty) {
      final nextResultImageUrl = res['resultImageUrl'].toString().trim();
      await saveLatestVfrResultImageUrl(nextResultImageUrl);

      if (!mounted) return;

      setState(() {
        _resultImageUrl = nextResultImageUrl;
        _tryOnMessage = '';
      });
    } else {
      if (previousResultImageUrl.isNotEmpty) {
        await saveLatestVfrResultImageUrl(previousResultImageUrl);

        if (!mounted) return;

        setState(() {
          _resultImageUrl = previousResultImageUrl;
        });
      }

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: DrippyColors.midnightBlack,
          content: Text(
            (res['message'] ?? 'Try-on failed').toString(),
            style: const TextStyle(color: DrippyColors.textOnDark),
          ),
        ),
      );
    }
  } catch (e) {
    if (previousResultImageUrl.isNotEmpty) {
      await saveLatestVfrResultImageUrl(previousResultImageUrl);

      if (!mounted) return;

      setState(() {
        _resultImageUrl = previousResultImageUrl;
      });
    }

    if (!mounted) return;

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: DrippyColors.midnightBlack,
        content: Text(
          'Try-on failed: $e',
          style: const TextStyle(color: DrippyColors.textOnDark),
        ),
      ),
    );
  } finally {
    if (!mounted) return;
    setState(() {
      _isTryingOn = false;
      if (_resultImageUrl.isEmpty) {
        _tryOnMessage = '';
      }
    });
  }
}


  @override
  Widget build(BuildContext context) {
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
                title: 'VIRTUAL FITTING ROOM',
                onMenuTap: () => Scaffold.of(context).openDrawer(),
              ),
            ),
            Expanded(
              child: _buildBody(context),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildBody(BuildContext context) {
    if (!isLoggedInNotifier.value) {
      return _guestState(context);
    }

    if (!hasCompletedMyFit) {
      return _incompleteMyFitState(context);
    }

    return _readyState(context);
  }

  Widget _guestState(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 20, 24, 24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const Icon(
            Icons.lock_outline_rounded,
            size: 54,
            color: DrippyColors.textPrimary,
          ),
          const SizedBox(height: 18),
          const Text(
            'SIGN IN TO USE\nVIRTUAL FITTING ROOM',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 22,
              height: 1.35,
              fontWeight: FontWeight.w700,
              color: DrippyColors.textPrimary,
            ),
          ),
          const SizedBox(height: 12),
          const Text(
            'Create an account or log in first, then complete My Fit to start trying products on your profile.',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 14,
              height: 1.6,
              color: DrippyColors.textSecondary,
            ),
          ),
          const SizedBox(height: 28),
          SizedBox(
            width: double.infinity,
            height: 48,
            child: FilledButton(
              onPressed: () {
                Navigator.pushNamed(context, AuthScreen.route);
              },
              style: FilledButton.styleFrom(
                backgroundColor: DrippyColors.buttonPrimary,
                foregroundColor: DrippyColors.buttonPrimaryText,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(4),
                ),
              ),
              child: const Text('LOG IN / SIGN UP'),
            ),
          ),
        ],
      ),
    );
  }

  Widget _incompleteMyFitState(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 20, 24, 24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 160,
            height: 220,
            decoration: BoxDecoration(
              color: DrippyColors.cardBackground,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: DrippyColors.borderSoft,
              ),
            ),
            child: const Icon(
              Icons.accessibility_new_rounded,
              size: 68,
              color: DrippyColors.textPrimary,
            ),
          ),
          const SizedBox(height: 22),
          const Text(
            'COMPLETE MY FIT FIRST',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 22,
              height: 1.35,
              fontWeight: FontWeight.w700,
              color: DrippyColors.textPrimary,
            ),
          ),
          const SizedBox(height: 12),
          const Text(
            'Add your fit details first so you can start using the Virtual Fitting Room.',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 14,
              height: 1.6,
              color: DrippyColors.textSecondary,
            ),
          ),
          const SizedBox(height: 28),
          SizedBox(
            width: double.infinity,
            height: 48,
            child: FilledButton(
              onPressed: () async {
                await Navigator.pushNamed(context, MyFitScreen.route);
                if (mounted) {
                  setState(() {});
                }
              },
              style: FilledButton.styleFrom(
                backgroundColor: DrippyColors.buttonPrimary,
                foregroundColor: DrippyColors.buttonPrimaryText,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(4),
                ),
              ),
              child: const Text('COMPLETE MY FIT'),
            ),
          ),
        ],
      ),
    );
  }

  Widget _readyState(BuildContext context) {
    final wishlist = wishlistNotifier.value;
    final bool wishlistEmpty = wishlist.isEmpty;
    final bool hasInitialSelection = _hasSelectedLook;
    final bool showEmptyState = wishlistEmpty && !hasInitialSelection;

    return Stack(
      children: [
        Positioned.fill(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 0),
            child: _fittingStageCard(),
          ),
        ),
        DraggableScrollableSheet(
          controller: _sheetController,
          initialChildSize: showEmptyState ? 0.15 : 0.12,
          minChildSize: showEmptyState ? 0.15 : 0.12,
          maxChildSize: showEmptyState ? 0.30 : 0.72,
          builder: (context, scrollController) {
            return LayoutBuilder(
              builder: (context, constraints) {
                return Container(
                  decoration: const BoxDecoration(
                    color: DrippyColors.pageBackground,
                    borderRadius: BorderRadius.vertical(
                      top: Radius.circular(28),
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: Color(0x16000000),
                        blurRadius: 16,
                        offset: Offset(0, -4),
                      ),
                    ],
                  ),
                  child: Column(
                    children: [
                      const SizedBox(height: 10),
                      Container(
                        width: 52,
                        height: 5,
                        decoration: BoxDecoration(
                          color: DrippyColors.borderSoft,
                          borderRadius: BorderRadius.circular(24),
                        ),
                      ),
                      const SizedBox(height: 14),
                      Expanded(
                        child: ListView(
                          controller: scrollController,
                          padding: const EdgeInsets.fromLTRB(16, 0, 16, 18),
                          children: [
                            const Text(
                              'WISHLIST PRODUCTS',
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w700,
                                color: DrippyColors.textPrimary,
                              ),
                            ),
                            const SizedBox(height: 12),
                            if (hasInitialSelection && wishlistEmpty) ...[
  Container(
    padding: const EdgeInsets.all(14),
    margin: const EdgeInsets.only(bottom: 12),
    decoration: BoxDecoration(
      color: DrippyColors.cardBackground,
      borderRadius: BorderRadius.circular(14),
      border: Border.all(color: DrippyColors.borderSoft),
    ),
    child: const Text(
      'Your selected product is ready for try-on. You can also add more wishlist products later.',
      style: TextStyle(
        fontSize: 13,
        height: 1.45,
        color: DrippyColors.textSecondary,
      ),
    ),
  ),
],
                            if (showEmptyState) ...[
                              Container(
                                padding: const EdgeInsets.all(18),
                                decoration: BoxDecoration(
                                  color: DrippyColors.cardBackground,
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(
                                    color: DrippyColors.borderSoft,
                                  ),
                                ),
                                child: const Text(
                                  'Your wishlist is empty. Add products first to start trying them on.',
                                  style: TextStyle(
                                    fontSize: 13,
                                    height: 1.5,
                                    color: DrippyColors.textSecondary,
                                  ),
                                ),
                              ),
                              const SizedBox(height: 14),
                              SizedBox(
                                width: double.infinity,
                                height: 46,
                                child: FilledButton(
                                  onPressed: () {
                                    Navigator.pushNamedAndRemoveUntil(
                                      context,
                                      HomeScreen.route,
                                      (route) => false,
                                    );
                                  },
                                  style: FilledButton.styleFrom(
                                    backgroundColor:
                                        DrippyColors.buttonPrimary,
                                    foregroundColor:
                                        DrippyColors.buttonPrimaryText,
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                  ),
                                  child: const Text('ADD PRODUCTS'),
                                ),
                              ),
                            ] else ...[
  if (wishlist.isNotEmpty) ...wishlist.map(_wishlistCard),
  const SizedBox(height: 10),
  SizedBox(
    width: double.infinity,
    height: 48,
    child: FilledButton(
      onPressed: _isTryingOn ? null : _handleWearIt,
                                  style: FilledButton.styleFrom(
                                    backgroundColor:
                                        DrippyColors.buttonPrimary,
                                    foregroundColor:
                                        DrippyColors.buttonPrimaryText,
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                  ),
                                  child: const Text('WEAR IT'),
                                ),
                              ),
                              const SizedBox(height: 10),
                              SizedBox(
                                width: double.infinity,
                                height: 46,
                                child: OutlinedButton(
                                  onPressed: () {
                                    Navigator.pushNamedAndRemoveUntil(
                                      context,
                                      HomeScreen.route,
                                      (route) => false,
                                    );
                                  },
                                  style: OutlinedButton.styleFrom(
                                    side: const BorderSide(
                                      color: DrippyColors.midnightBlack,
                                    ),
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                  ),
                                  child: const Text(
                                    'ADD PRODUCTS',
                                    style: TextStyle(
                                      color: DrippyColors.textPrimary,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                            SizedBox(
                              height: constraints.maxHeight * 0.18,
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                );
              },
            );
          },
        ),
      ],
    );
  }

  Widget _wishlistCard(Product product) {
    final kind = _detectProductKind(product);
    final isSelected = _isProductSelected(product);

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: isSelected
            ? DrippyColors.accentSoft
            : DrippyColors.cardBackground,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isSelected
              ? DrippyColors.midnightBlack
              : DrippyColors.borderSoft,
          width: isSelected ? 1.4 : 1,
        ),
      ),
      child: Row(
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(12),
            child: SizedBox(
              width: 64,
              height: 78,
              child: drippyImage(
                product.imageUrl ?? 'assets/banner1.png',
                fit: BoxFit.cover,
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: SizedBox(
              height: 78,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    product.name,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: DrippyColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    _kindLabel(kind),
                    style: const TextStyle(
                      fontSize: 11,
                      color: DrippyColors.textSecondary,
                    ),
                  ),
                  const Spacer(),
                  Text(
                    '${product.basePrice.toStringAsFixed(0)} EGP',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: DrippyColors.textPrimary,
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(width: 10),
          SizedBox(
            width: 86,
            height: 36,
            child: FilledButton(
              onPressed: kind == _ProductKind.unknown
                  ? null
                  : () => _selectProduct(product),
              style: FilledButton.styleFrom(
                backgroundColor: kind == _ProductKind.unknown
                    ? Colors.black26
                    : DrippyColors.midnightBlack,
                foregroundColor: DrippyColors.textOnDark,
                padding: EdgeInsets.zero,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(10),
                ),
              ),
              child: Text(
                kind == _ProductKind.unknown
                    ? 'N/A'
                    : isSelected
                        ? 'SELECTED'
                        : 'SELECT',
                style: const TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

Widget _fittingStageCard() {
  final processedPath = currentUserProcessedBodyPhotoNotifier.value.trim();
  final originalPath = currentUserBodyPhotoNotifier.value.trim();
  final bool hasProcessed = processedPath.isNotEmpty;
  final bool hasOriginal = originalPath.isNotEmpty;

  return ValueListenableBuilder<String>(
    valueListenable: latestVfrResultImageUrlNotifier,
    builder: (context, persistedResultImageUrl, _) {
      final effectiveResultImageUrl = _resultImageUrl.trim().isNotEmpty
          ? _resultImageUrl.trim()
          : persistedResultImageUrl.trim();
      final resultImageUrl = resolveMediaUrl(effectiveResultImageUrl);
      final bool hasResult = effectiveResultImageUrl.isNotEmpty;

      return Container(
        width: double.infinity,
        decoration: BoxDecoration(
          color: DrippyColors.pageBackground,
          borderRadius: BorderRadius.circular(22),
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(22),
          child: Stack(
            clipBehavior: Clip.none,
            children: [
              Positioned.fill(
                child: Container(
                  color: DrippyColors.pageBackground,
                ),
              ),
              if (hasResult)
                Positioned(
                  top: 25,
                  left: 8,
                  right: 8,
                  bottom: 110,
                  child: Align(
                    alignment: Alignment.topCenter,
                    child: Image.network(
                      resultImageUrl,
                      key: ValueKey(resultImageUrl),
                      fit: BoxFit.contain,
                      width: double.infinity,
                      errorBuilder: (context, error, stackTrace) {
                        return const Center(
                          child: Icon(
                            Icons.broken_image_outlined,
                            size: 40,
                            color: Colors.grey,
                          ),
                        );
                      },
                      loadingBuilder: (context, child, progress) {
                        if (progress == null) return child;
                        return const Center(
                          child: CircularProgressIndicator(),
                        );
                      },
                    ),
                  ),
                )
              else if (hasProcessed)
                Positioned(
                  top: 25,
                  left: 8,
                  right: 8,
                  bottom: 110,
                  child: Align(
                    alignment: Alignment.topCenter,
                    child: Image.file(
                      File(processedPath),
                      fit: BoxFit.contain,
                    ),
                  ),
                )
              else if (hasOriginal)
                Positioned(
                  top: 25,
                  left: 8,
                  right: 8,
                  bottom: 110,
                  child: Align(
                    alignment: Alignment.topCenter,
                    child: Image.file(
                      File(originalPath),
                      fit: BoxFit.contain,
                    ),
                  ),
                )
              else
                const Center(
                  child: Icon(
                    Icons.accessibility_new_rounded,
                    size: 82,
                    color: DrippyColors.textPrimary,
                  ),
                ),
              if (_isTryingOn)
                Positioned(
                  left: 20,
                  right: 20,
                  bottom: 130,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 14,
                    ),
                    decoration: BoxDecoration(
                      color: DrippyColors.cardBackground.withOpacity(0.96),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: DrippyColors.borderSoft),
                    ),
                    child: Row(
                      children: [
                        const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            _tryOnMessage.isEmpty
                                ? 'Please wait while we generate your try-on result...'
                                : _tryOnMessage,
                            style: const TextStyle(
                              fontSize: 13,
                              height: 1.45,
                              color: DrippyColors.textPrimary,
                              fontWeight: FontWeight.w500,
                            ),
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
    },
  );
}

  _ProductKind _detectProductKind(Product product) {
    final text = [
      product.typeName,
      product.subcategoryName,
      product.name,
    ].whereType<String>().join(' ').toLowerCase();

    const topKeywords = [
      't-shirt',
      'tee',
      'shirt',
      'hoodie',
      'jacket',
      'sweater',
      'zip-up',
      'zip up',
      'polo',
      'top',
      'blouse',
      'cardigan',
      'crewneck',
      'outerwear',
    ];

    const bottomKeywords = [
      'pants',
      'pant',
      'jeans',
      'cargo',
      'sweatpants',
      'shorts',
      'bottom',
      'trousers',
      'trouser',
    ];

    const onePieceKeywords = [
      'dress',
      'jumpsuit',
      'set',
      'co-ord',
      'coord',
      'co ord',
      'suit',
      'abaya',
      'one piece',
      'one-piece',
      'full look',
    ];

    if (onePieceKeywords.any(text.contains)) {
      return _ProductKind.onePiece;
    }

    if (bottomKeywords.any(text.contains)) {
      return _ProductKind.bottom;
    }

    if (topKeywords.any(text.contains)) {
      return _ProductKind.top;
    }

    return _ProductKind.unknown;
  }

  String _kindLabel(_ProductKind kind) {
    switch (kind) {
      case _ProductKind.top:
        return 'TOP';
      case _ProductKind.bottom:
        return 'BOTTOM';
      case _ProductKind.onePiece:
        return 'ONE PIECE';
      case _ProductKind.unknown:
        return 'UNSUPPORTED FOR NOW';
    }
  }
}

enum _ProductKind {
  top,
  bottom,
  onePiece,
  unknown,
}
