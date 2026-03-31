class HomeCollection {
  final int id;
  final String name;
  final String? description;
  final String collectionType;
  final String? audience;
  final int showOnHome;
  final int isActive;
  final int itemsCount;
  final int sortOrder;

  HomeCollection({
    required this.id,
    required this.name,
    this.description,
    required this.collectionType,
    this.audience,
    required this.showOnHome,
    required this.isActive,
    required this.itemsCount,
    required this.sortOrder,
  });

  factory HomeCollection.fromJson(Map<String, dynamic> json) {
    return HomeCollection(
      id: int.tryParse(json['id'].toString()) ?? 0,
      name: (json['name'] ?? '').toString(),
      description: json['description']?.toString(),
      collectionType: (json['collectionType'] ?? '').toString(),
      audience: json['audience']?.toString(),
      showOnHome: int.tryParse(json['showOnHome'].toString()) ?? 0,
      isActive: int.tryParse(json['isActive'].toString()) ?? 0,
      itemsCount: int.tryParse(json['itemsCount'].toString()) ?? 0,
      sortOrder: int.tryParse(json['sortOrder'].toString()) ?? 0,
    );
  }
}