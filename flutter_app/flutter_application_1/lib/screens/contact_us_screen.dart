import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../app_theme.dart';
import '../widgets/drippy_drawer.dart';
import '../widgets/drippy_header.dart';

class ContactUsScreen extends StatelessWidget {
  static const route = '/contact-us';

  const ContactUsScreen({super.key});

  Future<void> _openLink(BuildContext context, String url) async {
    final uri = Uri.parse(url);

    if (!await launchUrl(uri, mode: LaunchMode.externalApplication)) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Could not open link'),
        ),
      );
    }
  }

  Future<void> _openPhone(BuildContext context, String phone) async {
    final uri = Uri.parse('tel:$phone');

    if (!await launchUrl(uri)) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Could not open phone dialer'),
        ),
      );
    }
  }

  Future<void> _openEmail(BuildContext context, String email) async {
    final uri = Uri.parse('mailto:$email');

    if (!await launchUrl(uri)) {
      if (!context.mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Could not open email app'),
        ),
      );
    }
  }

  Widget _contactTile({
    required BuildContext context,
    required IconData icon,
    required String text,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(10),
      child: Container(
        width: double.infinity,
        decoration: BoxDecoration(
          color: DrippyColors.cardBackground,
          border: Border.all(color: DrippyColors.borderSoft),
          borderRadius: BorderRadius.circular(10),
        ),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
        child: Row(
          children: [
            Icon(
              icon,
              color: DrippyColors.textPrimary,
              size: 22,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                text,
                style: const TextStyle(
                  fontSize: 15,
                  color: DrippyColors.textPrimary,
                ),
              ),
            ),
            const Icon(
              Icons.open_in_new,
              size: 18,
              color: DrippyColors.deepSlateGray,
            ),
          ],
        ),
      ),
    );
  }

  Widget _sectionTitle(String text) {
    return Text(
      text,
      style: const TextStyle(
        fontSize: 15,
        fontWeight: FontWeight.w700,
        color: DrippyColors.textPrimary,
      ),
    );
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
                title: 'CONTACT US',
                onMenuTap: () => Scaffold.of(context).openDrawer(),
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(16, 24, 16, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'If you have any inquiries, get in touch with us. We will be happy to help you.',
                      style: TextStyle(
                        fontSize: 14,
                        color: DrippyColors.textSecondary,
                        height: 1.5,
                      ),
                    ),
                    const SizedBox(height: 22),
                    _sectionTitle('Customer Support'),
                    const SizedBox(height: 12),
                    _contactTile(
                      context: context,
                      icon: Icons.phone_outlined,
                      text: '01090037666',
                      onTap: () => _openPhone(context, '01090037666'),
                    ),
                    const SizedBox(height: 10),
                    _contactTile(
                      context: context,
                      icon: Icons.mail_outline,
                      text: 'Drippy.eg@outlook.com',
                      onTap: () => _openEmail(context, 'Drippy.eg@outlook.com'),
                    ),
                    const SizedBox(height: 28),
                    _sectionTitle('Social Media'),
                    const SizedBox(height: 12),
                    _contactTile(
                      context: context,
                      icon: Icons.facebook,
                      text: 'Facebook',
                      onTap: () => _openLink(
                        context,
                        'https://www.facebook.com/',
                      ),
                    ),
                    const SizedBox(height: 10),
                    _contactTile(
                      context: context,
                      icon: Icons.camera_alt_outlined,
                      text: 'Instagram',
                      onTap: () => _openLink(
                        context,
                        'https://www.instagram.com/drippy.app?igsh=MXVqanV6aW03a2lqaw==',
                      ),
                    ),
                    const SizedBox(height: 10),
                    _contactTile(
                      context: context,
                      icon: Icons.close,
                      text: 'X',
                      onTap: () => _openLink(
                        context,
                        'https://x.com/',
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
}