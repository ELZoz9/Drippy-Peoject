import 'package:flutter/material.dart';
import '../screens/virtual_fitting_room_screen.dart';
import 'drippy_image.dart';

class DrippyDrawer extends StatelessWidget {
  const DrippyDrawer({super.key});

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
                  Navigator.pushNamed(context, '/profile');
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
