class Validators {
  static String? requiredField(String? v) {
    if (v == null || v.trim().isEmpty) return 'Required';
    return null;
  }

  static String? email(String? v) {
    if (v == null || v.trim().isEmpty) return 'Required';
    final s = v.trim();
    final ok = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(s);
    return ok ? null : 'Invalid email';
  }

  static String? phoneEG(String? v) {
    if (v == null || v.trim().isEmpty) return 'Required';
    final s = v.trim();
    if (!RegExp(r'^\d+$').hasMatch(s)) return 'Invalid phone number';
    if (s.length != 11) return 'Phone must be 11 digits';
    if (!s.startsWith('01')) return 'Phone must start with 01';
    return null;
  }

  static String? password(String? v) {
    if (v == null || v.isEmpty) return 'Required';
    if (v.length < 6) return 'Min 6 characters';
    return null;
  }

  static String? confirmPassword(String? v, String original) {
    if (v == null || v.isEmpty) return 'Required';
    if (v != original) return 'Passwords do not match';
    return null;
  }
}