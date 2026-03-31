import 'api_client.dart';

class AddressService {
  AddressService(this.api);
  final ApiClient api;

  Future<Map<String, dynamic>> list() async {
    return await api.get('/addresses');
  }

  Future<Map<String, dynamic>> create(Map<String, dynamic> body) async {
    return await api.post('/addresses/create', body: body);
  }

  Future<Map<String, dynamic>> update(int id, Map<String, dynamic> body) async {
    return await api.put('/addresses/$id', body: body);
  }

  Future<Map<String, dynamic>> deleteAddress(int id) async {
    return await api.delete('/addresses/$id');
  }

  Future<Map<String, dynamic>> setDefault(int id) async {
    return await api.post('/addresses/$id/default', body: {});
  }
}