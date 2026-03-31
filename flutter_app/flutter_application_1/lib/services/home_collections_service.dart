import '../models/home_collection.dart';
import '../models/product.dart';
import 'api_client.dart';

class HomeCollectionsService {
  HomeCollectionsService(this.api);
  final ApiClient api;

  Future<List<HomeCollection>> list({
    required String audience,
  }) async {
    final res = await api.get(
      '/home/collections',
      auth: false,
      query: {
        'audience': audience,
      },
    );

    if (res['success'] == true && res['collections'] is List) {
      final list = (res['collections'] as List)
          .whereType<Map>()
          .map((e) => HomeCollection.fromJson(Map<String, dynamic>.from(e)))
          .where((item) => item.isActive == 1 && item.showOnHome == 1)
          .toList();

      list.sort((a, b) => a.sortOrder.compareTo(b.sortOrder));
      return list;
    }

    return [];
  }

  Future<List<Product>> products(int collectionId) async {
    final res = await api.get(
      '/collections/$collectionId/products',
      auth: false,
    );

    if (res['success'] == true && res['products'] is List) {
      return (res['products'] as List)
          .whereType<Map>()
          .map((e) => Product.fromJson(Map<String, dynamic>.from(e)))
          .toList();
    }

    return [];
  }
}