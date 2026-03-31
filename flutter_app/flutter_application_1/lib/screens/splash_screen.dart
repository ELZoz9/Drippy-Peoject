import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../app_state.dart';
import 'auth_screen.dart';
import 'home_screen.dart';
import 'onboarding_screen.dart';

class SplashScreen extends StatefulWidget {
  static const route = '/';

  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    await Future.delayed(const Duration(seconds: 2));

    final prefs = await SharedPreferences.getInstance();
    final onboardingDone = prefs.getBool('onboarding_done') ?? false;
    final token = await api.getToken();

    if (!mounted) return;

    if (token != null && token.isNotEmpty) {
      final meRes = await authService.me();

      if (!mounted) return;

      if (meRes['success'] == true && meRes['user'] is Map<String, dynamic>) {
        isLoggedInNotifier.value = true;
        setCurrentUserFromResponse(meRes['user'] as Map<String, dynamic>);
        await loadWishlistFromBackend();
        
        Navigator.of(context).pushReplacementNamed(HomeScreen.route);
        return;
      } else {
        await authService.logout();
        clearCurrentUserState();
      }
    }

    if (onboardingDone) {
      Navigator.of(context).pushReplacementNamed(AuthScreen.route);
      return;
    }

    Navigator.of(context).pushReplacementNamed(OnboardingScreen.route);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SizedBox.expand(
        child: Image.asset(
          'assets/logo_splash.png',
          fit: BoxFit.cover,
        ),
      ),
    );
  }
}