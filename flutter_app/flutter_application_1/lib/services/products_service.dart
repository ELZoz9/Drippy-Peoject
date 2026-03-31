import 'api_client.dart';

class ProductsService {
  ProductsService(this.api);
  final ApiClient api;

  Future<Map<String, dynamic>> list() async {
    return await api.get('/products', auth: false);
  }

  Future<Map<String, dynamic>> details(int id) async {
    return await api.get('/products/$id', auth: false);
  }

  Future<Map<String, dynamic>> byCategoryTree(
    int categoryId, {
    String? department,
  }) async {
    return await api.get(
      '/products/tree/$categoryId',
      query: department != null && department.isNotEmpty
          ? {'department': department}
          : null,
      auth: false,
    );
  }

  Future<Map<String, dynamic>> byCollection(int collectionId) async {
    return await api.get('/collections/$collectionId/products', auth: false);
  }
}