import 'api_client.dart';

class WishlistService {
  WishlistService(this.api);
  final ApiClient api;

  Future<Map<String, dynamic>> list() async {
    return await api.get('/users/wishlist');
  }

  Future<Map<String, dynamic>> add(int productId) async {
    return await api.post('/users/wishlist/$productId');
  }

  Future<Map<String, dynamic>> remove(int productId) async {
    return await api.delete('/users/wishlist/$productId');
  }
}