import 'package:flutter/material.dart';
import 'package:flutter/gestures.dart';
import 'app_state.dart';

import 'screens/product_details_screen.dart';
import 'screens/orders_screen.dart';
import 'screens/order_details_screen.dart';
import 'screens/profile_screen.dart';
import 'screens/home_screen.dart';
import 'screens/wishlist_screen.dart';
import 'screens/brands_screen.dart';
import 'screens/search_screen.dart';
import 'screens/auth_screen.dart';
import 'screens/login_screen.dart';
import 'screens/signup_screen.dart';
import 'screens/forget_password_screen.dart';
import 'screens/otp_verification_screen.dart';
import 'screens/reset_password_screen.dart';
import 'screens/splash_screen.dart';
import 'screens/onboarding_screen.dart';
import 'screens/personal_info_screen.dart';
import 'screens/change_mobile_number_screen.dart';
import 'screens/address_info_screen.dart';
import 'screens/change_password_screen.dart';
import 'screens/contact_us_screen.dart';
import 'screens/invite_and_earn_screen.dart';
import 'screens/delete_account_screen.dart';
import 'screens/product_listing_screen.dart';
import 'screens/notifications_screen.dart';
import 'screens/categories_screen.dart';
import 'screens/complete_vfr_screen.dart';
import 'screens/my_fit_screen.dart';
import 'screens/virtual_fitting_room_screen.dart';
import 'app_theme.dart';

import 'cart/cart_screen.dart';
import 'checkout/checkout_screen.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await loadSavedMyFitProfile();
  runApp(const DrippyApp());
}

class DrippyApp extends StatelessWidget {
  const DrippyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Drippy',
      debugShowCheckedModeBanner: false,
      scrollBehavior: const MaterialScrollBehavior().copyWith(
        dragDevices: {
          PointerDeviceKind.touch,
          PointerDeviceKind.mouse,
          PointerDeviceKind.trackpad,
          PointerDeviceKind.stylus,
          PointerDeviceKind.unknown,
        },
      ),
      themeMode: ThemeMode.system,
      theme: DrippyTheme.light,
      initialRoute: SplashScreen.route,
      routes: {
        SplashScreen.route: (_) => const SplashScreen(),
        OnboardingScreen.route: (_) => const OnboardingScreen(),
        AuthScreen.route: (_) => const AuthScreen(),
        LoginScreen.route: (_) => const LoginScreen(),
        SignUpScreen.route: (_) => const SignUpScreen(),
        HomeScreen.route: (_) => const HomeScreen(),
        WishlistScreen.route: (_) => const WishlistScreen(),
        ProfileScreen.route: (_) => const ProfileScreen(),
        BrandsScreen.route: (_) => const BrandsScreen(),
        ForgotPasswordScreen.route: (_) => const ForgotPasswordScreen(),
        OtpVerificationScreen.route: (_) => const OtpVerificationScreen(),
        ResetPasswordScreen.route: (_) => const ResetPasswordScreen(),
        ProductDetailsScreen.route: (_) => const ProductDetailsScreen(),
        CartScreen.route: (_) => CartScreen(cart: cart),
        CheckoutScreen.route: (_) => CheckoutScreen(cart: cart),
        OrdersScreen.route: (_) => const OrdersScreen(),
        OrderDetailsScreen.route: (_) => const OrderDetailsScreen(),
        SearchScreen.route: (_) => const SearchScreen(),
        PersonalInfoScreen.route: (_) => const PersonalInfoScreen(),
        ChangeMobileNumberScreen.route: (_) => const ChangeMobileNumberScreen(),
        AddressInfoScreen.route: (_) => const AddressInfoScreen(),
        ChangePasswordScreen.route: (_) => const ChangePasswordScreen(),
        ContactUsScreen.route: (_) => const ContactUsScreen(),
        InviteAndEarnScreen.route: (_) => const InviteAndEarnScreen(),
        DeleteAccountScreen.route: (_) => const DeleteAccountScreen(),
        ProductListingScreen.route: (_) => const ProductListingScreen(),
        NotificationsScreen.route: (_) => const NotificationsScreen(),
        CategoriesScreen.route: (_) => const CategoriesScreen(),
        CompleteVfrScreen.route: (_) => const CompleteVfrScreen(),
        MyFitScreen.route: (_) => const MyFitScreen(),
        VirtualFittingRoomScreen.route: (_) => const VirtualFittingRoomScreen(),
      },
      builder: (context, child) => PhoneFrame(child: child!),
    );
  }
}

class PhoneFrame extends StatelessWidget {
  final Widget child;
  const PhoneFrame({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.of(context).size;
    const aspect = 9 / 16;
    final screenAspect = size.width / size.height;
    if (size.width < 600) return child;

    double targetW, targetH;
    if (screenAspect > aspect) {
      targetH = size.height;
      targetW = targetH * aspect;
    } else {
      targetW = size.width;
      targetH = targetW / aspect;
    }
    return Center(
      child: ClipRRect(
        borderRadius: BorderRadius.circular(24),
        child: SizedBox(width: targetW, height: targetH, child: child),
      ),
    );
  }
}