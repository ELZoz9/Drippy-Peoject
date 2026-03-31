import '../models/home_banner.dart';
import 'api_client.dart';

class HomeBannersService {
  HomeBannersService(this.api);
  final ApiClient api;

  Future<List<HomeBanner>> list({
    required String audience,
  }) async {
    final res = await api.get(
      '/home/banners',
      auth: false,
      query: {
        'audience': audience,
      },
    );

    if (res['success'] == true && res['banners'] is List) {
      return (res['banners'] as List)
          .whereType<Map>()
          .map((e) => HomeBanner.fromJson(Map<String, dynamic>.from(e)))
          .toList();
    }

    return [];
  }
}