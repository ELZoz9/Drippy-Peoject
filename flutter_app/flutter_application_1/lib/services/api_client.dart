import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiClient {
  ApiClient({required this.baseUrl});
  final String baseUrl;

  Uri _uri(String path, [Map<String, dynamic>? query]) {
    final cleanBase = baseUrl.endsWith('/') ? baseUrl.substring(0, baseUrl.length - 1) : baseUrl;
    final cleanPath = path.startsWith('/') ? path.substring(1) : path;
    return Uri.parse('$cleanBase/$cleanPath').replace(
      queryParameters: query?.map((k, v) => MapEntry(k, v.toString())),
    );
  }

  Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('token');
  }

  Future<void> setToken(String token) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('token', token);
  }

  Future<void> clearToken() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('token');
  }

  Future<Map<String, dynamic>> get(
    String path, {
    Map<String, dynamic>? query,
    bool auth = true,
  })
  async {
    final headers = await _headers(auth);
    final res = await http.get(_uri(path, query), headers: headers);
    return _decode(res);
  }

  Future<Map<String, dynamic>> post(
  String path, {
  Map<String, dynamic>? body,
  bool auth = true,
}) async {
  final headers = await _headers(auth);
  final res = await http.post(
    _uri(path),
    headers: headers,
    body: jsonEncode(body ?? {}),
  );
  return _decode(res);
}

  Future<Map<String, dynamic>> put(
    String path, {
    Map<String, dynamic>? body,
    bool auth = true,
  }) async {
    final headers = await _headers(auth);
    final res = await http.put(
      _uri(path),
      headers: headers,
      body: jsonEncode(body ?? {}),
    );
    return _decode(res);
  }

  Future<Map<String, dynamic>> delete(
    String path, {
    Map<String, dynamic>? body,
    bool auth = true,
  }) async {
    final headers = await _headers(auth);
    final req = http.Request('DELETE', _uri(path));
    req.headers.addAll(headers);
    req.body = jsonEncode(body ?? {});
    final streamed = await req.send();
    final res = await http.Response.fromStream(streamed);
    return _decode(res);
  }

  Future<Map<String, String>> _headers(bool auth) async {
    final h = <String, String>{
      'Content-Type': 'application/json; charset=UTF-8',
      'Accept': 'application/json',
    };
    if (auth) {
      final token = await getToken();
      if (token != null && token.isNotEmpty) {
        h['Authorization'] = 'Bearer $token';
      }
    }
    return h;
  }

  Map<String, dynamic> _decode(http.Response res) {
    final text = res.body.isEmpty ? '{}' : res.body;
    final data = jsonDecode(text);
    if (data is Map<String, dynamic>) return data;
    return {'success': false, 'message': 'Invalid response'};
  }
}
