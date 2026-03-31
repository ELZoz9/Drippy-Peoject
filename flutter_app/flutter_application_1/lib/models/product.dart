class Product {
  final int id;
  final int? subcategoryId;
  final String? subcategoryName;
  final int? typeId;
  final String? typeName;
  final bool inStock;
  final String name;
  final String? slug;
  final String? description;
  final double basePrice;
  final double? compareAtPrice;
  final String? department;
  final int? brandId;
  final String? brand;
  final int? categoryId;
  final double? avgRating;
  final int? reviewCount;
  final String? imageUrl;
  final List<String> availableSizes;
  final List<int> tagIds;
  



  Product({
    required this.id,
    required this.name,
    this.slug,
    this.description,
    required this.basePrice,
    this.compareAtPrice,
    this.subcategoryId,
    this.subcategoryName,
    this.typeId,
    this.typeName,
    this.inStock = true,
    this.department,
    this.brandId,
    this.brand,
    this.categoryId,
    this.avgRating,
    this.reviewCount,
    this.imageUrl,
    this.availableSizes = const [],
    this.tagIds = const [],
  });

  static String? _normalizeImageUrl(dynamic raw) {
    final value = raw?.toString().trim() ?? '';
    if (value.isEmpty) return null;

    if (value.startsWith('http://') || value.startsWith('https://')) {
      return value;
    }

    if (value.startsWith('/')) {
      return 'http://localhost:5000$value';
    }

    return 'http://localhost:5000/$value';
  }

  factory Product.fromJson(Map<String, dynamic> json) {
    return Product(
      id: int.tryParse(json['id'].toString()) ?? 0,
      name: (json['name'] ?? '').toString(),
      slug: json['slug']?.toString(),
      description: json['description']?.toString(),
      basePrice: double.tryParse(json['basePrice'].toString()) ??
          double.tryParse(json['base_price'].toString()) ??
          0.0,
      compareAtPrice: json['compareAtPrice'] != null
          ? double.tryParse(json['compareAtPrice'].toString())
          : json['compare_at_price'] != null
              ? double.tryParse(json['compare_at_price'].toString())
              : null,
      department: json['department']?.toString(),
      brandId: json['brandId'] != null
          ? int.tryParse(json['brandId'].toString())
          : json['brand_id'] != null
              ? int.tryParse(json['brand_id'].toString())
              : null,
      brand: json['brand']?.toString(),
      categoryId: json['categoryId'] != null
          ? int.tryParse(json['categoryId'].toString())
          : json['category_id'] != null
              ? int.tryParse(json['category_id'].toString())
              : null,
      avgRating: json['avgRating'] != null
          ? double.tryParse(json['avgRating'].toString())
          : json['avg_rating'] != null
              ? double.tryParse(json['avg_rating'].toString())
              : null,
      reviewCount: json['reviewCount'] != null
          ? int.tryParse(json['reviewCount'].toString())
          : json['review_count'] != null
              ? int.tryParse(json['review_count'].toString())
              : null,
      imageUrl: _normalizeImageUrl(
        json['imageUrl'] ??
            json['image_url'] ??
            json['mainImage'] ??
            json['main_image'] ??
            json['main_image_url'],
      ),
      availableSizes: (json['availableSizes'] is List)
          ? (json['availableSizes'] as List).map((e) => e.toString()).toList()
          : (json['available_sizes'] is List)
              ? (json['available_sizes'] as List)
                  .map((e) => e.toString())
                  .toList()
              : const [],
      tagIds: (json['tagIds'] is List)
          ? (json['tagIds'] as List)
              .map((e) => int.tryParse(e.toString()) ?? 0)
              .where((e) => e > 0)
              .toList()
          : (json['tag_ids'] is List)
              ? (json['tag_ids'] as List)
                  .map((e) => int.tryParse(e.toString()) ?? 0)
                  .where((e) => e > 0)
                  .toList()
              : const [],

              subcategoryId: json['subcategoryId'] != null
    ? int.tryParse(json['subcategoryId'].toString())
    : json['subcategory_id'] != null
        ? int.tryParse(json['subcategory_id'].toString())
        : null,
subcategoryName: json['subcategoryName']?.toString() ??
    json['subcategory_name']?.toString(),
typeId: json['typeId'] != null
    ? int.tryParse(json['typeId'].toString())
    : json['type_id'] != null
        ? int.tryParse(json['type_id'].toString())
        : null,
typeName: json['typeName']?.toString() ??
    json['type_name']?.toString(),
inStock: json['inStock'] == true ||
    json['in_stock'] == true ||
    json['inStock'] == 1 ||
    json['in_stock'] == 1,
    );
  }

  Map<String, dynamic> toJson() {
  return {
    'id': id,
    'name': name,
    'slug': slug,
    'description': description,
    'basePrice': basePrice,
    'compareAtPrice': compareAtPrice,
    'department': department,
    'brandId': brandId,
    'brand': brand,
    'categoryId': categoryId,
    'subcategoryId': subcategoryId,
    'subcategoryName': subcategoryName,
    'typeId': typeId,
    'typeName': typeName,
    'avgRating': avgRating,
    'reviewCount': reviewCount,
    'imageUrl': imageUrl,
    'availableSizes': availableSizes,
    'tagIds': tagIds,
    'inStock': inStock,
  };
}
}