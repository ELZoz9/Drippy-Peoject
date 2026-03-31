class HomeBanner {
  final int id;
  final String title;
  final String? internalName;
  final String mediaType;
  final String mediaUrl;
  final String placement;
  final String audience;
  final int? collectionId;
  final String? collectionName;
  final int sortOrder;
  final int isActive;
  final String? startsAt;
  final String? endsAt;

  HomeBanner({
    required this.id,
    required this.title,
    this.internalName,
    required this.mediaType,
    required this.mediaUrl,
    required this.placement,
    required this.audience,
    this.collectionId,
    this.collectionName,
    required this.sortOrder,
    required this.isActive,
    this.startsAt,
    this.endsAt,
  });

  static String? _normalizeMediaUrl(dynamic raw) {
    final value = raw?.toString().trim() ?? '';
    if (value.isEmpty) return null;

    if (value.startsWith('http://') || value.startsWith('https://')) {
      return value;
    }

    if (value.startsWith('/')) {
      return 'http://localhost:5000$value';
    }

    return 'http://localhost:5000/$value';
  }

  factory HomeBanner.fromJson(Map<String, dynamic> json) {
    return HomeBanner(
      id: int.tryParse(json['id'].toString()) ?? 0,
      title: (json['title'] ?? '').toString(),
      internalName: json['internalName']?.toString(),
      mediaType: (json['mediaType'] ?? '').toString(),
      mediaUrl: _normalizeMediaUrl(json['mediaUrl']) ?? '',
      placement: (json['placement'] ?? '').toString(),
      audience: (json['audience'] ?? '').toString(),
      collectionId: json['collectionId'] != null
          ? int.tryParse(json['collectionId'].toString())
          : null,
      collectionName: json['collectionName']?.toString(),
      sortOrder: int.tryParse(json['sortOrder'].toString()) ?? 0,
      isActive: int.tryParse(json['isActive'].toString()) ?? 0,
      startsAt: json['startsAt']?.toString(),
      endsAt: json['endsAt']?.toString(),
    );
  }
}