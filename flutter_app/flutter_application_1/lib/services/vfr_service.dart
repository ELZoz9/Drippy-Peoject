import 'dart:convert';
import 'package:http/http.dart' as http;

import 'api_client.dart';

class VfrService {
  final ApiClient api;

  VfrService(this.api);

  Uri _buildTryOnUri() {
    final cleanBase = api.baseUrl.endsWith('/')
        ? api.baseUrl.substring(0, api.baseUrl.length - 1)
        : api.baseUrl;

    final baseWithApi =
        cleanBase.endsWith('/api') ? cleanBase : '$cleanBase/api';

    return Uri.parse('$baseWithApi/vfr/try-on');
  }

  Future<Map<String, dynamic>> tryOn({
    required String bodyPhotoPath,
    String? topImageUrl,
    String? bottomImageUrl,
    String? onePieceImageUrl,
  }) async {
    final token = await api.getToken();
    final uri = _buildTryOnUri();

    print('VFR REQUEST URI => $uri');
    print('VFR BODY PHOTO => $bodyPhotoPath');
    print('VFR TOP URL => ${topImageUrl ?? ''}');
    print('VFR BOTTOM URL => ${bottomImageUrl ?? ''}');
    print('VFR ONE PIECE URL => ${onePieceImageUrl ?? ''}');

    final request = http.MultipartRequest('POST', uri);

    if (token != null && token.isNotEmpty) {
      request.headers['Authorization'] = 'Bearer $token';
    }

    if ((topImageUrl ?? '').trim().isNotEmpty) {
      request.fields['topImageUrl'] = topImageUrl!.trim();
    }

    if ((bottomImageUrl ?? '').trim().isNotEmpty) {
      request.fields['bottomImageUrl'] = bottomImageUrl!.trim();
    }

    if ((onePieceImageUrl ?? '').trim().isNotEmpty) {
      request.fields['onePieceImageUrl'] = onePieceImageUrl!.trim();
    }

    request.files.add(
      await http.MultipartFile.fromPath('bodyPhoto', bodyPhotoPath),
    );

    final streamed = await request.send();
    final response = await http.Response.fromStream(streamed);

    final text = response.body.isEmpty ? '{}' : response.body;
    final contentType = response.headers['content-type'] ?? '';
    final trimmed = text.trimLeft();
    final looksLikeJson =
        trimmed.startsWith('{') || trimmed.startsWith('[');

    print('VFR STATUS => ${response.statusCode}');
    print('VFR CONTENT-TYPE => $contentType');
    print(
      'VFR RESPONSE BODY => ${text.length > 500 ? text.substring(0, 500) : text}',
    );

    if (!contentType.contains('application/json') && !looksLikeJson) {
      return {
        'success': false,
        'message': 'VFR API returned HTML/non-JSON response',
        'statusCode': response.statusCode,
        'rawBody': text,
      };
    }

    try {
      final data = jsonDecode(text);

      if (data is Map<String, dynamic>) {
        return data;
      }

      return {
        'success': false,
        'message': 'Invalid response from VFR API',
        'statusCode': response.statusCode,
      };
    } catch (e) {
      return {
        'success': false,
        'message': 'Failed to parse VFR response',
        'statusCode': response.statusCode,
        'error': e.toString(),
        'rawBody': text,
      };
    }
  }
}