import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models/product.dart';
import '../widgets/drippy_header.dart';
import '../widgets/drippy_drawer.dart';
import '../widgets/drippy_image.dart';
import 'product_details_screen.dart';
import 'product_listing_screen.dart';

class SearchScreen extends StatefulWidget {
  static const route = '/search';

  const SearchScreen({super.key});

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final TextEditingController _controller = TextEditingController();
  String _query = '';

  List<Product> get _results {
    final products = productCatalogNotifier.value;

    if (_query.trim().isEmpty) return [];

    return products
        .where(
          (p) => p.name.toLowerCase().contains(_query.toLowerCase()),
        )
        .toList();
  }

  void _openFullResults() {
    Navigator.pushNamed(
      context,
      ProductListingScreen.route,
      arguments: {
        'title': 'Search',
        'products': _results,
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final results = _results;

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
                title: 'SEARCH',
                onMenuTap: () => Scaffold.of(context).openDrawer(),
              ),
            ),

            Padding(
              padding: const EdgeInsets.fromLTRB(12, 16, 12, 8),
              child: Container(
                height: 48,
                decoration: BoxDecoration(
                  color: Colors.white,
                  border: Border.all(color: Colors.black12),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: TextField(
                  controller: _controller,
                  onChanged: (value) {
                    setState(() {
                      _query = value;
                    });
                  },
                  onSubmitted: (_) => _openFullResults(),
                  decoration: const InputDecoration(
                    hintText: 'Search product',
                    border: InputBorder.none,
                    prefixIcon: Icon(Icons.search),
                  ),
                ),
              ),
            ),

            Expanded(
              child: results.isEmpty
                  ? const Center(
                      child: Text(
                        'Search for products',
                        style: TextStyle(fontSize: 16),
                      ),
                    )
                  : ListView.separated(
                      padding: const EdgeInsets.all(12),
                      itemCount: results.length,
                      separatorBuilder: (_, __) =>
                          const SizedBox(height: 10),
                      itemBuilder: (_, i) {
                        final p = results[i];
                        return _resultCard(p);
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _resultCard(Product p) {
    final price = '${p.basePrice.toStringAsFixed(0)} EGP';

    return GestureDetector(
      onTap: () {
        Navigator.pushNamed(
          context,
          ProductDetailsScreen.route,
          arguments: p,
        );
      },
      child: Container(
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(10),
        ),
        child: Row(
          children: [
            SizedBox(
              width: 60,
              height: 60,
              child: drippyImage(
                p.imageUrl ?? 'assets/banner1.png',
                fit: BoxFit.cover,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                p.name,
                style: const TextStyle(fontSize: 14),
              ),
            ),
            Text(
              price,
              style: const TextStyle(
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      ),
    );
  }
}