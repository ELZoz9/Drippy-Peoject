import 'package:flutter/material.dart';

import '../app_state.dart';
import '../app_theme.dart';
import '../models/category.dart';
import '../widgets/drippy_drawer.dart';
import '../widgets/drippy_header.dart';
import '../widgets/drippy_image.dart';
import 'product_listing_screen.dart';

class CategoriesScreen extends StatefulWidget {
  static const route = '/categories';

  const CategoriesScreen({super.key});

  @override
  State<CategoriesScreen> createState() => _CategoriesScreenState();
}

class _CategoriesScreenState extends State<CategoriesScreen> {
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    selectedDepartmentNotifier.addListener(_handleDepartmentChanged);
    _loadCategories();
  }

  @override
  void dispose() {
    selectedDepartmentNotifier.removeListener(_handleDepartmentChanged);
    super.dispose();
  }

  Future<void> _loadCategories() async {
    setState(() => _loading = true);

    await loadCategoriesForDepartment(selectedDepartmentNotifier.value);

    if (mounted) {
      setState(() => _loading = false);
    }
  }

  void _handleDepartmentChanged() {
    _loadCategories();
  }

  void _changeDepartment(String value) {
    if (selectedDepartmentNotifier.value == value) return;
    selectedDepartmentNotifier.value = value;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      drawer: const DrippyDrawer(),
      body: Column(
        children: [
          Builder(
            builder: (context) => DrippyHeader(
              showBack: true,
              showMenu: true,
              title: 'CATEGORIES',
              onMenuTap: () => Scaffold.of(context).openDrawer(),
            ),
          ),
          const SizedBox(height: 8),
          ValueListenableBuilder<String>(
            valueListenable: selectedDepartmentNotifier,
            builder: (context, selectedDepartment, _) {
              return ValueListenableBuilder<List<Category>>(
                valueListenable: categoryCatalogNotifier,
                builder: (context, categories, __) {
                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      child: Column(
                        children: [
                          _departmentTabs(selectedDepartment),
                          const SizedBox(height: 16),
                          Expanded(
                            child: _loading
                                ? const Center(
                                    child: CircularProgressIndicator(),
                                  )
                                : categories.isEmpty
                                    ? const Center(
                                        child: Text(
                                          'No categories found',
                                          style: TextStyle(fontSize: 16),
                                        ),
                                      )
                                    : GridView.builder(
                                        itemCount: categories.length,
                                        gridDelegate:
                                            const SliverGridDelegateWithFixedCrossAxisCount(
                                          crossAxisCount: 4,
                                          crossAxisSpacing: 12,
                                          mainAxisSpacing: 18,
                                          childAspectRatio: 0.62,
                                        ),
                                        itemBuilder: (context, index) {
                                          final c = categories[index];

                                          return GestureDetector(
                                            onTap: () {
                                              Navigator.pushNamed(
                                                context,
                                                ProductListingScreen.route,
                                                arguments: {
                                                  'title': c.name,
                                                  'categoryId': c.id,
                                                  'audience': selectedDepartment,
                                                },
                                              );
                                            },
                                            child: Column(
                                              children: [
                                                ClipOval(
                                                  child: SizedBox(
                                                    width: 62,
                                                    height: 62,
                                                    child: drippyImage(
                                                      c.imageUrl ??
                                                          'assets/banner1.png',
                                                      fit: BoxFit.cover,
                                                    ),
                                                  ),
                                                ),
                                                const SizedBox(height: 8),
                                                Text(
                                                  c.name,
                                                  textAlign: TextAlign.center,
                                                  style: const TextStyle(
                                                    fontSize: 12,
                                                    color: DrippyColors.textPrimary,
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
                },
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _departmentTabs(String selectedDepartment) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        _departmentTab(
          label: 'WOMEN',
          selected: selectedDepartment == 'women',
          onTap: () => _changeDepartment('women'),
        ),
        const SizedBox(width: 32),
        _departmentTab(
          label: 'MEN',
          selected: selectedDepartment == 'men',
          onTap: () => _changeDepartment('men'),
        ),
      ],
    );
  }

  Widget _departmentTab({
    required String label,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      child: Column(
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: 12,
              color: selected
                  ? DrippyColors.navyBlue
                  : DrippyColors.textPrimary,
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 3),
          Icon(
            Icons.diamond,
            size: 8,
            color: selected ? DrippyColors.accent : Colors.transparent,
          ),
        ],
      ),
    );
  }
}


