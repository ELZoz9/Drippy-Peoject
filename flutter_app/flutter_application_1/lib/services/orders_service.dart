import '../app_state.dart';

class OrdersService {
  Future<Map<String, dynamic>> list() async {
    return await api.get('/orders');
  }

  Future<Map<String, dynamic>> create(Map<String, dynamic> data) async {
    return await api.post(
      '/orders/create',
      body: data,
    );
  }

  Future<Map<String, dynamic>> details(int id) async {
    return await api.get('/orders/$id');
  }
}