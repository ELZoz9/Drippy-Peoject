import 'package:flutter/material.dart';
import '../app_state.dart';
import '../app_theme.dart';
import '../widgets/drippy_image.dart';
import '../widgets/drippy_header.dart';
import 'orders_screen.dart';
import 'personal_info_screen.dart';
import 'address_info_screen.dart';
import 'change_password_screen.dart';
import 'contact_us_screen.dart';
import 'invite_and_earn_screen.dart';
import 'delete_account_screen.dart';
import 'my_fit_screen.dart';
import 'virtual_fitting_room_screen.dart';

class ProfileScreen extends StatelessWidget {
  static const route = "/profile";

  const ProfileScreen({super.key});

  Future<void> _showLanguageDialog(BuildContext context) async {
    String selectedLanguage = currentLanguageNotifier.value;

    await showDialog(
      context: context,
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setDialogState) {
            return Dialog(
              backgroundColor: DrippyColors.cardBackground,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(18),
              ),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 22, 20, 18),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text(
                      'Choose Language',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w700,
                        color: DrippyColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 18),
                    _languageOption(
                      label: 'English',
                      value: 'en',
                      selectedValue: selectedLanguage,
                      onTap: () {
                        setDialogState(() {
                          selectedLanguage = 'en';
                        });
                      },
                    ),
                    const SizedBox(height: 10),
                    _languageOption(
                      label: 'العربية',
                      value: 'ar',
                      selectedValue: selectedLanguage,
                      onTap: () {
                        setDialogState(() {
                          selectedLanguage = 'ar';
                        });
                      },
                    ),
                    const SizedBox(height: 20),
                    SizedBox(
                      width: double.infinity,
                      height: 46,
                      child: FilledButton(
                        onPressed: () {
                          currentLanguageNotifier.value = selectedLanguage;
                          Navigator.pop(context);

                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              backgroundColor: DrippyColors.midnightBlack,
                              content: Text(
                                selectedLanguage == 'ar'
                                    ? 'تم اختيار اللغة العربية'
                                    : 'English selected',
                                style: const TextStyle(
                                  color: DrippyColors.textOnDark,
                                ),
                              ),
                            ),
                          );
                        },
                        style: FilledButton.styleFrom(
                          backgroundColor: DrippyColors.buttonPrimary,
                          foregroundColor: DrippyColors.buttonPrimaryText,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(10),
                          ),
                        ),
                        child: const Text('CONFIRM'),
                      ),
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

  static Widget _languageOption({
    required String label,
    required String value,
    required String selectedValue,
    required VoidCallback onTap,
  }) {
    final selected = value == selectedValue;

    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
        decoration: BoxDecoration(
          color: selected
              ? DrippyColors.accentSoft
              : DrippyColors.pageBackground,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: selected
                ? DrippyColors.champagneGold
                : DrippyColors.borderSoft,
            width: selected ? 1.5 : 1,
          ),
        ),
        child: Row(
          children: [
            Expanded(
              child: Text(
                label,
                textAlign: value == 'ar' ? TextAlign.right : TextAlign.left,
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w500,
                  color: DrippyColors.textPrimary,
                ),
              ),
            ),
            const SizedBox(width: 10),
            Icon(
              selected ? Icons.radio_button_checked : Icons.radio_button_off,
              color: selected
                  ? DrippyColors.midnightBlack
                  : DrippyColors.deepSlateGray,
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      drawer: const _ProfileDrawer(),
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Builder(
              builder: (context) => DrippyHeader(
                showBack: true,
                showMenu: true,
                title: "PROFILE",
                onMenuTap: () => Scaffold.of(context).openDrawer(),
              ),
            ),
            const SizedBox(height: 20),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                child: ValueListenableBuilder<bool>(
                  valueListenable: isLoggedInNotifier,
                  builder: (context, isLoggedIn, _) {
                    return isLoggedIn ? _userView(context) : _guestView(context);
                  },
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _guestView(BuildContext context) {
    return ListView(
      children: [
        const SizedBox(height: 10),
        const Text(
          "Welcome To\nDRIPPY",
          style: TextStyle(
            fontSize: 22,
            fontWeight: FontWeight.w500,
            color: DrippyColors.navyBlue,
            height: 1.4,
          ),
        ),
        const SizedBox(height: 35),
        _item(
          context,
          "Login",
          onTap: () => Navigator.pushNamed(context, '/login'),
        ),
        _item(
          context,
          "My orders",
          onTap: () => Navigator.pushNamed(context, OrdersScreen.route),
        ),
        _item(
          context,
          "Change Language",
          onTap: () => _showLanguageDialog(context),
        ),
        _item(
          context,
          "Terms & Conditions",
          onTap: () => _comingSoon(context, "Terms & Conditions"),
        ),
        _item(
          context,
          "Privacy Policy",
          onTap: () => _comingSoon(context, "Privacy Policy"),
        ),
        _item(
          context,
          "Contact Us",
          onTap: () => Navigator.pushNamed(context, ContactUsScreen.route),
        ),
      ],
    );
  }

  Widget _userView(BuildContext context) {
    return ValueListenableBuilder<String>(
      valueListenable: currentUserNameNotifier,
      builder: (context, currentUserName, _) {
        return ListView(
          children: [
            const SizedBox(height: 10),
            Text(
              "Welcome,\n$currentUserName",
              style: const TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.w500,
                color: DrippyColors.navyBlue,
                height: 1.4,
              ),
            ),
            const SizedBox(height: 32),
            _item(
              context,
              "My orders",
              onTap: () => Navigator.pushNamed(context, OrdersScreen.route),
            ),
            _item(
              context,
              "My Personal Information",
              onTap: () =>
                  Navigator.pushNamed(context, PersonalInfoScreen.route),
            ),
            _item(
              context,
              "My Fit",
              onTap: () => Navigator.pushNamed(context, MyFitScreen.route),
            ),
            _item(
              context,
              "My Address Information",
              onTap: () =>
                  Navigator.pushNamed(context, AddressInfoScreen.route),
            ),
            _item(
              context,
              "Change Password",
              onTap: () =>
                  Navigator.pushNamed(context, ChangePasswordScreen.route),
            ),
            _item(
              context,
              "Change Language",
              onTap: () => _showLanguageDialog(context),
            ),
            _item(
              context,
              "Terms & Conditions",
              onTap: () => _comingSoon(context, "Terms & Conditions"),
            ),
            _item(
              context,
              "Privacy Policy",
              onTap: () => _comingSoon(context, "Privacy Policy"),
            ),
            _item(
              context,
              "Contact Us",
              onTap: () => Navigator.pushNamed(context, ContactUsScreen.route),
            ),
            _item(
              context,
              "Invite and Earn",
              onTap: () =>
                  Navigator.pushNamed(context, InviteAndEarnScreen.route),
            ),
            _item(
              context,
              "Sign out",
              onTap: () async {
                await authService.logout();
                clearCurrentUserState();
                if (context.mounted) {
                  Navigator.pop(context);
                }
              },
            ),
            _item(
              context,
              "Delete Account",
              onTap: () =>
                  Navigator.pushNamed(context, DeleteAccountScreen.route),
            ),
            const SizedBox(height: 20),
          ],
        );
      },
    );
  }

  Widget _item(BuildContext context, String text, {required VoidCallback onTap}) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 16),
        child: Row(
          children: [
            Text(
              text,
              style: const TextStyle(
                fontSize: 15,
                color: DrippyColors.textPrimary,
              ),
            ),
            const Spacer(),
            const Icon(
              Icons.arrow_forward_ios,
              size: 16,
              color: DrippyColors.textPrimary,
            ),
          ],
        ),
      ),
    );
  }

  void _comingSoon(BuildContext context, String title) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: DrippyColors.midnightBlack,
        content: Text(
          '$title coming soon',
          style: const TextStyle(color: DrippyColors.textOnDark),
        ),
      ),
    );
  }
}

class _ProfileDrawer extends StatelessWidget {
  const _ProfileDrawer();

  @override
  Widget build(BuildContext context) {
    final textStyle = const TextStyle(
      color: Colors.white,
      fontSize: 14,
      letterSpacing: 0.5,
    );

    Widget item({
      required IconData icon,
      required String label,
      required VoidCallback onTap,
    }) {
      return ListTile(
        leading: Icon(icon, color: Colors.white),
        title: Text(label, style: textStyle),
        onTap: onTap,
        horizontalTitleGap: 8,
        dense: true,
      );
    }

    return Drawer(
      child: Container(
        color: Colors.black,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: SafeArea(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const SizedBox(height: 8),
              drippyImage(
                'assets/homelogo2.png',
                height: 32,
                fit: BoxFit.contain,
              ),
              const SizedBox(height: 24),
              item(
                icon: Icons.home_outlined,
                label: 'HOME',
                onTap: () {
                  Navigator.pop(context);
                  Navigator.pushNamed(context, '/home');
                },
              ),
              item(
                icon: Icons.favorite_border_outlined,
                label: 'WISHLIST',
                onTap: () {
                  Navigator.pop(context);
                  Navigator.pushNamed(context, '/wishlist');
                },
              ),
              item(
                icon: Icons.checkroom_outlined,
                label: 'VIRTUAL FITTING ROOM',
                onTap: () {
                  Navigator.pop(context);
                  Navigator.pushNamed(
                    context,
                    VirtualFittingRoomScreen.route,
                  );
                },
              ),
              item(
                icon: Icons.person_outline,
                label: 'PROFILE',
                onTap: () {
                  Navigator.pop(context);
                },
              ),
              item(
                icon: Icons.local_offer_outlined,
                label: 'BRANDS',
                onTap: () {
                  Navigator.pop(context);
                  Navigator.pushNamed(context, '/brands');
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}