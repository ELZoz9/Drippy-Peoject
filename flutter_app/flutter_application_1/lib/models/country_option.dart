class CountryOption {
  final String name;
  final String code;
  final String flag;
  final String dialCode;

  const CountryOption({
    required this.name,
    required this.code,
    required this.flag,
    required this.dialCode,
  });

  factory CountryOption.fromJson(Map<String, dynamic> json) {
    final nameMap = json['name'] is Map<String, dynamic>
        ? json['name'] as Map<String, dynamic>
        : const <String, dynamic>{};
    final idd = json['idd'] is Map<String, dynamic>
        ? json['idd'] as Map<String, dynamic>
        : const <String, dynamic>{};

    final root = (idd['root'] ?? '').toString();
    final suffixes = idd['suffixes'] is List ? idd['suffixes'] as List : const [];
    final suffix = suffixes.isNotEmpty ? suffixes.first.toString() : '';
    final dialCode = root.isEmpty ? '' : '$root$suffix';

    return CountryOption(
      name: (nameMap['common'] ?? '').toString(),
      code: (json['cca2'] ?? '').toString(),
      flag: (json['flag'] ?? '').toString(),
      dialCode: dialCode,
    );
  }
}
