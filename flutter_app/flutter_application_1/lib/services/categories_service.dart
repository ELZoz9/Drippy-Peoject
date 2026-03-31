import 'api_client.dart';

class CategoriesService {
  CategoriesService(this.api);
  final ApiClient api;

  Future<Map<String, dynamic>> list({
    required String audience,
  }) async {
    return await api.get(
      '/categories',
      auth: false,
      query: {
        'audience': audience,
      },
    );
  }

  Future<Map<String, dynamic>> subcategories(
    int parentId, {
    required String audience,
  }) async {
    return await api.get(
      '/categories/parent/$parentId',
      auth: false,
      query: {
        'audience': audience,
      },
    );
  }
}