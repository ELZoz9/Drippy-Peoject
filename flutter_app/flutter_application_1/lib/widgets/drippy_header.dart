import 'package:flutter/material.dart';
import '../cart/cart_screen.dart';
import '../screens/search_screen.dart';
import '../screens/notifications_screen.dart';
import '../app_theme.dart';
import 'drippy_image.dart';

class DrippyHeader extends StatelessWidget {
  final bool showBack;
  final bool showMenu;
  final String? title;
  final VoidCallback? onMenuTap;
  final List<Widget>? actions;

  const DrippyHeader({
    super.key,
    this.showBack = false,
    this.showMenu = true,
    this.title,
    this.onMenuTap,
    this.actions,
  });

  @override
  Widget build(BuildContext context) {
    final screenWidth = MediaQuery.sizeOf(context).width;
    final topInset = MediaQuery.paddingOf(context).top;

    final bool isCompact = screenWidth < 380;

    final double horizontalPadding = isCompact ? 10 : 12;
    final double headerHeight = isCompact ? 36 : 40;
    final double logoHeight = isCompact ? 20 : 24;
    final double leftWidth = isCompact ? 36 : 44;
    final double rightWidth = isCompact ? 92 : 108;
    final double iconSize = isCompact ? 20 : 22;
    final double actionGap = isCompact ? 2 : 4;

    final double safeTopSpacing = topInset > 0 ? topInset + 6 : 12;

    final headerActions =
        actions ??
        [
          _headerIcon(
            icon: Icons.shopping_bag_outlined,
            iconSize: iconSize,
            onTap: () => Navigator.pushNamed(context, CartScreen.route),
          ),
          SizedBox(width: actionGap),
          _headerIcon(
            icon: Icons.search_outlined,
            iconSize: iconSize,
            onTap: () => Navigator.pushNamed(context, SearchScreen.route),
          ),
          SizedBox(width: actionGap),
          _headerIcon(
            icon: Icons.notifications_none_outlined,
            iconSize: iconSize,
            onTap: () =>
                Navigator.pushNamed(context, NotificationsScreen.route),
          ),
        ];

    return Material(
      color: DrippyColors.headerBackground,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Padding(
            padding: EdgeInsets.fromLTRB(
              horizontalPadding,
              safeTopSpacing,
              horizontalPadding,
              0,
            ),
            child: SizedBox(
              height: headerHeight,
              child: Stack(
                alignment: Alignment.center,
                children: [
                  Row(
                    children: [
                      SizedBox(
                        width: leftWidth,
                        child: Align(
                          alignment: Alignment.centerLeft,
                          child: showMenu
                              ? IconButton(
                                  padding: EdgeInsets.zero,
                                  constraints: BoxConstraints(
                                    minWidth: isCompact ? 28 : 30,
                                    minHeight: isCompact ? 28 : 30,
                                  ),
                                  visualDensity: VisualDensity.compact,
                                  icon: Icon(
                                    Icons.menu,
                                    color: DrippyColors.textPrimary,
                                    size: isCompact ? 22 : 24,
                                  ),
                                  onPressed: onMenuTap,
                                )
                              : const SizedBox.shrink(),
                        ),
                      ),
                      const Spacer(),
                      SizedBox(
                        width: rightWidth,
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.end,
                          children: headerActions,
                        ),
                      ),
                    ],
                  ),
                  IgnorePointer(
                    child: Center(
                      child: ConstrainedBox(
                        constraints: BoxConstraints(
                          maxWidth: screenWidth * (isCompact ? 0.34 : 0.38),
                        ),
                        child: drippyImage(
                          'assets/homelogo.png',
                          height: logoHeight,
                          fit: BoxFit.contain,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          if (showBack || title != null) ...[
            const SizedBox(height: 12),
            Padding(
              padding: EdgeInsets.symmetric(horizontal: horizontalPadding),
              child: SizedBox(
                height: 28,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    Row(
                      children: [
                        SizedBox(
                          width: 28,
                          child: showBack
                              ? IconButton(
                                  padding: EdgeInsets.zero,
                                  constraints: const BoxConstraints(
                                    minWidth: 24,
                                    minHeight: 24,
                                  ),
                                  visualDensity: VisualDensity.compact,
                                  icon: Icon(
                                    Icons.arrow_back_ios_new,
                                    color: DrippyColors.textPrimary,
                                    size: isCompact ? 16 : 18,
                                  ),
                                  onPressed: () => Navigator.pop(context),
                                )
                              : const SizedBox.shrink(),
                        ),
                        const Spacer(),
                        const SizedBox(width: 28),
                      ],
                    ),
                    Center(
                      child: Text(
                        title ?? '',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: DrippyColors.textPrimary,
                          fontSize: isCompact ? 15 : 16,
                          fontWeight: FontWeight.w500,
                          letterSpacing: 0.4,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  static Widget _headerIcon({
    required IconData icon,
    required double iconSize,
    required VoidCallback onTap,
  }) {
    return SizedBox(
      width: 28,
      height: 28,
      child: IconButton(
        padding: EdgeInsets.zero,
        constraints: const BoxConstraints(
          minWidth: 28,
          minHeight: 28,
        ),
        visualDensity: VisualDensity.compact,
        icon: Icon(
          icon,
          color: DrippyColors.textPrimary,
          size: iconSize,
        ),
        onPressed: onTap,
      ),
    );
  }
}