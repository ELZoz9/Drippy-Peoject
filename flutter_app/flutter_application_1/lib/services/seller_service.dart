import 'api_client.dart';

class SellerService {
  SellerService(this.api);
  final ApiClient api;

  Future<Map<String, dynamic>> me() async {
    return await api.get('/seller/me');
  }

  Future<Map<String, dynamic>> dashboardStats() async {
    return await api.get('/seller/dashboard/stats');
  }

  Future<Map<String, dynamic>> products() async {
    return await api.get('/seller/products');
  }

  Future<Map<String, dynamic>> orders() async {
    return await api.get('/seller/orders');
  }

  Future<Map<String, dynamic>> orderDetails(int id) async {
    return await api.get('/seller/orders/$id');
  }

  Future<Map<String, dynamic>> variants() async {
    return await api.get('/seller/variants');
  }

  Future<Map<String, dynamic>> createProduct(Map<String, dynamic> data) async {
    return await api.post('/seller/products', body: data);
  }

  Future<Map<String, dynamic>> updateProduct(
    int id,
    Map<String, dynamic> data,
  ) async {
    return await api.put('/seller/products/$id', body: data);
  }

  Future<Map<String, dynamic>> deleteProduct(int id) async {
    return await api.delete('/seller/products/$id');
  }

  Future<Map<String, dynamic>> addProductImage(
    int productId,
    Map<String, dynamic> data,
  ) async {
    return await api.post('/seller/products/$productId/images', body: data);
  }

  Future<Map<String, dynamic>> addProductVariant(
    int productId,
    Map<String, dynamic> data,
  ) async {
    return await api.post('/seller/products/$productId/variants', body: data);
  }
}