import 'package:flutter/material.dart';

class DrippyColors {
  // Primary brand colors
  static const Color midnightBlack = Color(0xFF0D0D0D);
  static const Color ivoryWhite = Color(0xFFFFFFF0);
  static const Color navyBlue = Color(0xFF1C355E);

  // Secondary brand colors
  static const Color champagneGold = Color(0xFFC9B27E);
  static const Color deepSlateGray = Color(0xFF4A4A4A);
  static const Color mutedAshBlue = Color(0xFF3C5577);

  // UI system colors
  static const Color pageBackground = ivoryWhite;
  static const Color headerBackground = ivoryWhite;

  //
  static const Color cardBackground = ivoryWhite;

  // 
  static const Color surfaceSoft = Color(0xFFFAF8EE);

  // border
  static const Color borderSoft = Color(0xFFE6DFC9);

  static const Color textPrimary = midnightBlack;
  static const Color textSecondary = deepSlateGray;
  static const Color textOnDark = ivoryWhite;

  static const Color buttonPrimary = midnightBlack;
  static const Color buttonPrimaryText = ivoryWhite;

  static const Color accent = champagneGold;
  static const Color accentSoft = Color(0xFFE8DDBE);

  static const Color danger = Color(0xFFB3261E);
  static const Color success = Color(0xFF1F7A4D);
}

class DrippyTheme {
  static ThemeData get light {
    return ThemeData(
      useMaterial3: true,
      scaffoldBackgroundColor: DrippyColors.pageBackground,
      colorScheme: const ColorScheme(
        brightness: Brightness.light,
        primary: DrippyColors.midnightBlack,
        onPrimary: DrippyColors.ivoryWhite,
        secondary: DrippyColors.champagneGold,
        onSecondary: DrippyColors.midnightBlack,
        error: DrippyColors.danger,
        onError: DrippyColors.ivoryWhite,
        surface: DrippyColors.ivoryWhite,
        onSurface: DrippyColors.midnightBlack,
      ),
      textTheme: const TextTheme(
        bodyLarge: TextStyle(color: DrippyColors.textPrimary),
        bodyMedium: TextStyle(color: DrippyColors.textPrimary),
        bodySmall: TextStyle(color: DrippyColors.textSecondary),
        titleLarge: TextStyle(
          color: DrippyColors.textPrimary,
          fontWeight: FontWeight.w700,
        ),
        titleMedium: TextStyle(
          color: DrippyColors.textPrimary,
          fontWeight: FontWeight.w600,
        ),
        titleSmall: TextStyle(
          color: DrippyColors.textPrimary,
          fontWeight: FontWeight.w600,
        ),
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: DrippyColors.headerBackground,
        foregroundColor: DrippyColors.textPrimary,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: DrippyColors.headerBackground,
        shadowColor: Colors.transparent,
        centerTitle: true,
      ),
      dividerColor: DrippyColors.borderSoft,
      cardColor: DrippyColors.cardBackground,
      canvasColor: DrippyColors.pageBackground,
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: DrippyColors.pageBackground,
        surfaceTintColor: DrippyColors.pageBackground,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: DrippyColors.buttonPrimary,
          foregroundColor: DrippyColors.buttonPrimaryText,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(8),
          ),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: DrippyColors.buttonPrimary,
          foregroundColor: DrippyColors.buttonPrimaryText,
          elevation: 0,
          shadowColor: Colors.transparent,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(8),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: DrippyColors.textPrimary,
          side: const BorderSide(
            color: DrippyColors.midnightBlack,
            width: 1,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(8),
          ),
        ),
      ),
      inputDecorationTheme: const InputDecorationTheme(
        filled: false,
        labelStyle: TextStyle(color: DrippyColors.textSecondary),
        enabledBorder: UnderlineInputBorder(
          borderSide: BorderSide(
            color: DrippyColors.deepSlateGray,
            width: 0.8,
          ),
        ),
        focusedBorder: UnderlineInputBorder(
          borderSide: BorderSide(
            color: DrippyColors.midnightBlack,
            width: 1.2,
          ),
        ),
      ),
      checkboxTheme: CheckboxThemeData(
        fillColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return DrippyColors.mutedAshBlue;
          }
          return Colors.transparent;
        }),
        checkColor: WidgetStateProperty.all(DrippyColors.ivoryWhite),
        side: const BorderSide(
          color: DrippyColors.deepSlateGray,
          width: 1,
        ),
      ),
      snackBarTheme: const SnackBarThemeData(
        backgroundColor: DrippyColors.midnightBlack,
        contentTextStyle: TextStyle(
          color: DrippyColors.textOnDark,
        ),
      ),
      progressIndicatorTheme: const ProgressIndicatorThemeData(
        color: DrippyColors.midnightBlack,
      ), dialogTheme: DialogThemeData(backgroundColor: DrippyColors.cardBackground),
    );
  }
}