import 'api_client.dart';

class UserService {
  UserService(this.api);
  final ApiClient api;

  Future<Map<String, dynamic>> requestAccountDeletion({
    String? reason,
  }) async {
    return await api.post(
      '/users/delete-request',
      body: {
        'reason': reason,
      },
    );
  }
}