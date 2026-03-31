import '../app_config.dart';

class Category {
  final int id;
  final String name;
  final String? slug;
  final int? parentId;
  final String? imageUrl;
  final int? isActive;
  final String audience;

  Category({
    required this.id,
    required this.name,
    this.slug,
    this.parentId,
    this.imageUrl,
    this.isActive,
    required this.audience,
  });

  static String? _normalizeImageUrl(dynamic raw) {
    final value = raw?.toString().trim() ?? '';
    if (value.isEmpty) return null;

    if (value.startsWith('http://') || value.startsWith('https://')) {
      return value;
    }

    final apiBase = AppConfig.baseUrl.trim();
    final uploadsBase = apiBase.endsWith('/api')
        ? apiBase.substring(0, apiBase.length - 4)
        : apiBase;

    if (value.startsWith('/')) {
      return '$uploadsBase$value';
    }

    return '$uploadsBase/$value';
  }

  factory Category.fromJson(Map<String, dynamic> json) {
    return Category(
      id: int.tryParse(json['id'].toString()) ?? 0,
      name: (json['name'] ?? '').toString(),
      slug: json['slug']?.toString(),
      parentId: json['parentId'] != null
          ? int.tryParse(json['parentId'].toString())
          : json['parent_id'] != null
              ? int.tryParse(json['parent_id'].toString())
              : null,
      imageUrl: _normalizeImageUrl(json['imageUrl'] ?? json['image_url']),
      isActive: json['isActive'] != null
          ? int.tryParse(json['isActive'].toString())
          : json['is_active'] != null
              ? int.tryParse(json['is_active'].toString())
              : null,
      audience: (json['audience'] ?? 'unisex').toString(),
    );
  }
}