import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'auth_screen.dart';

class OnboardingScreen extends StatefulWidget {
  static const route = '/onboarding';

  const OnboardingScreen({super.key});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingPageData {
  final String imagePath;
  final String title;
  final String subtitle;
  final Alignment imageAlignment;

  const _OnboardingPageData({
    required this.imagePath,
    required this.title,
    required this.subtitle,
    this.imageAlignment = Alignment.center,
  });
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  final PageController _controller = PageController();
  int _index = 0;

  final _pages = const [
    _OnboardingPageData(
      imagePath: 'assets/onboarding1.png',
      title: 'START YOUR FASHION\nJOURNEY',
      subtitle:
          'Join a community of creativity and inclusivity. Express your unique style and stay updated with the latest fashion trends.',
      imageAlignment: Alignment.centerRight,
    ),
    _OnboardingPageData(
      imagePath: 'assets/onboarding2.png',
      title: 'DISCOVER YOUR PERSONAL\nSTYLE',
      subtitle:
          'Confidently explore personalized styles that reflect Egypt\'s diverse fashion culture, tailored just for you.',
      imageAlignment: Alignment.center,
    ),
    _OnboardingPageData(
      imagePath: 'assets/onboarding3.png',
      title: 'WELCOME TO THE DIGITAL\nFASHION WORLD',
      subtitle:
          'Experience innovative fashion by connecting with Egypt\'s top local brands and exploring our immersive virtual dressing room.',
      imageAlignment: Alignment.centerLeft,
    ),
  ];

  Future<void> _finishOnboarding() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('onboarding_done', true);

    if (!mounted) return;
    Navigator.of(context).pushReplacementNamed(AuthScreen.route);
  }

  void _next() {
    if (_index < _pages.length - 1) {
      _controller.nextPage(
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeOut,
      );
    } else {
      _finishOnboarding();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.sizeOf(context);
    final padding = MediaQuery.paddingOf(context);
    final bottomPad = MediaQuery.viewPaddingOf(context).bottom;

    final logoWidth = (size.width * 0.34).clamp(120.0, 190.0);
    final horizontalPadding = (size.width * 0.055).clamp(16.0, 24.0);

    return Scaffold(
      backgroundColor: Colors.black,
      body: Stack(
        children: [
          PageView.builder(
            controller: _controller,
            itemCount: _pages.length,
            onPageChanged: (i) => setState(() => _index = i),
            itemBuilder: (_, i) {
              final p = _pages[i];

              return Stack(
                children: [
                  Positioned.fill(
                    child: Image.asset(
                      p.imagePath,
                      fit: BoxFit.cover,
                      alignment: p.imageAlignment,
                    ),
                  ),
                  Positioned.fill(
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [
                            Colors.black.withOpacity(0.04),
                            Colors.black.withOpacity(0.14),
                            Colors.black.withOpacity(0.42),
                          ],
                          stops: const [0.0, 0.45, 1.0],
                        ),
                      ),
                    ),
                  ),
                ],
              );
            },
          ),
          Positioned(
            top: padding.top + 14,
            left: 24,
            right: 24,
            child: Center(
              child: SvgPicture.asset(
                'assets/logo.svg',
                width: logoWidth,
                fit: BoxFit.contain,
              ),
            ),
          ),
          Positioned(
            left: horizontalPadding,
            right: horizontalPadding,
            bottom: 108 + bottomPad,
            child: Container(
              padding: const EdgeInsets.fromLTRB(18, 18, 18, 18),
              decoration: BoxDecoration(
                color: Colors.black.withOpacity(0.26),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    _pages[_index].title,
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                          fontWeight: FontWeight.w800,
                          height: 1.08,
                          color: Colors.white,
                        ),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    _pages[_index].subtitle,
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                          height: 1.45,
                          color: Colors.white.withOpacity(0.95),
                          fontWeight: FontWeight.w500,
                        ),
                  ),
                ],
              ),
            ),
          ),
          Positioned(
            left: horizontalPadding,
            right: horizontalPadding,
            bottom: 52 + bottomPad,
            child: SizedBox(
              width: double.infinity,
              height: 56,
              child: FilledButton(
                onPressed: _next,
                style: FilledButton.styleFrom(
                  backgroundColor: Colors.black,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
                child: Text(
                  _index == _pages.length - 1 ? 'START' : 'NEXT',
                  style: const TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 16,
                    letterSpacing: 0.4,
                  ),
                ),
              ),
            ),
          ),
          Positioned(
            left: 0,
            right: 0,
            bottom: 18 + bottomPad,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(
                _pages.length,
                (i) => AnimatedContainer(
                  duration: const Duration(milliseconds: 220),
                  margin: const EdgeInsets.symmetric(horizontal: 4),
                  width: _index == i ? 22 : 7,
                  height: 7,
                  decoration: BoxDecoration(
                    color: _index == i
                        ? Colors.white
                        : Colors.white.withOpacity(0.35),
                    borderRadius: BorderRadius.circular(99),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}