import 'api_client.dart';

class AuthService {
  AuthService(this.api);
  final ApiClient api;

Future<Map<String, dynamic>> register({
  required String name,
  required String email,
  required String password,
  String? phone,
  String? phoneCountryCode,
  String? gender,
  String? countryCode,
  String? countryName,
  String role = 'user',
}) async {
  final res = await api.post(
    '/auth/register',
    body: {
      'full_name': name,
      'email': email,
      'password': password,
      'phone_number': phone,
      'phone_country_code': phoneCountryCode,
      'gender': gender,
      'country_code': countryCode,
      'country_name': countryName,
      'role': role,
    },
    auth: false,
  );

  if (res['success'] == true && res['token'] != null) {
    await api.setToken(res['token'].toString());
  }

  return res;
}

  Future<Map<String, dynamic>> login({
    required String email,
    required String password,
  }) async {
    final res = await api.post(
      '/auth/login',
      body: {
        'email': email,
        'password': password,
      },
      auth: false,
    );

    if (res['success'] == true && res['token'] != null) {
      await api.setToken(res['token'].toString());
    }

    return res;
  }

  Future<void> logout() async {
    await api.clearToken();
  }

Future<Map<String, dynamic>> changePassword({
  required String currentPassword,
  required String newPassword,
}) async {
  return await api.post(
    '/auth/change-password',
    body: {
      'current_password': currentPassword,
      'new_password': newPassword,
    },
  );
}

Future<Map<String, dynamic>> me() async {
  return await api.get('/auth/me');
}

}
