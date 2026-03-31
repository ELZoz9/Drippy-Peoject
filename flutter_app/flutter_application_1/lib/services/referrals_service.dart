import 'api_client.dart';

class ReferralsService {
  ReferralsService(this.api);
  final ApiClient api;

  Future<Map<String, dynamic>> inviteFriend({
    required String inviteeEmail,
  }) async {
    return await api.post(
      '/referrals/invite',
      body: {
        'invitee_email': inviteeEmail,
      },
    );
  }
}