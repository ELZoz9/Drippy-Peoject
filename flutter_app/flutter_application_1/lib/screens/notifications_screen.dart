import 'package:flutter/material.dart';
import '../widgets/drippy_drawer.dart';
import '../widgets/drippy_header.dart';
import '../widgets/drippy_image.dart';

class NotificationsScreen extends StatelessWidget {
  static const route = '/notifications';

  const NotificationsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final notifications = [
      {
        'image': 'assets/banner1.png',
        'title': 'Shine Bright with our Picks!',
        'body': 'Elevate your style with timeless tops.',
        'date': '01 Aug - 2024',
      },
      {
        'image': 'assets/homelogo.png',
        'title': 'Half price just for you!',
        'body': 'Get 50% off your purchase',
        'date': '01 Aug - 2024',
      },
      {
        'image': 'assets/banner1.png',
        'title': 'Shine Bright with our Picks!',
        'body': 'Elevate your style with timeless tops.',
        'date': '01 Aug - 2024',
      },
      {
        'image': 'assets/homelogo.png',
        'title': 'Shine Bright with our Picks!',
        'body': 'Elevate your style with timeless tops.',
        'date': '01 Aug - 2024',
      },
      {
        'image': 'assets/banner1.png',
        'title': 'Shine Bright with our Picks!',
        'body': 'Elevate your style with timeless tops.',
        'date': '01 Aug - 2024',
      },
      {
        'image': 'assets/homelogo.png',
        'title': 'Shine Bright with our Picks!',
        'body': 'Elevate your style with timeless tops.',
        'date': '01 Aug - 2024',
      },
      {
        'image': 'assets/banner1.png',
        'title': 'Shine Bright with our Picks!',
        'body': 'Elevate your style with timeless tops.',
        'date': '01 Aug - 2024',
      },
      {
        'image': 'assets/homelogo.png',
        'title': 'Shine Bright with our Picks!',
        'body': 'Elevate your style with timeless tops.',
        'date': '01 Aug - 2024',
      },
    ];

    return Scaffold(
      backgroundColor: const Color(0xffF8F8F8),
      drawer: const DrippyDrawer(),
      body: SafeArea(
        child: Column(
          children: [
            Builder(
              builder: (context) => DrippyHeader(
                showBack: true,
                showMenu: true,
                title: 'NOTIFICATION',
                onMenuTap: () => Scaffold.of(context).openDrawer(),
              ),
            ),
            Expanded(
              child: ListView.separated(
                padding: const EdgeInsets.fromLTRB(10, 14, 10, 18),
                itemCount: notifications.length,
                separatorBuilder: (_, __) => Divider(
                  height: 1,
                  thickness: 0.8,
                  color: Colors.black.withOpacity(0.08),
                ),
                itemBuilder: (context, index) {
                  final item = notifications[index];
                  return Padding(
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          width: 56,
                          height: 56,
                          color: const Color(0xffF3F0E6),
                          child: drippyImage(
                            item['image']!,
                            fit: BoxFit.cover,
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                item['title']!,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w600,
                                  color: Colors.black,
                                ),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                item['body']!,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 13,
                                  color: Colors.black.withOpacity(0.65),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          item['date']!,
                          style: const TextStyle(
                            fontSize: 11,
                            color: Color(0xffC5A86A),
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}