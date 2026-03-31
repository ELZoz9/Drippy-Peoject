import 'dart:io' show Platform;
import 'package:flutter/foundation.dart';

String resolveMediaUrl(String? url) {
  if (url == null || url.trim().isEmpty) return '';

  final value = url.trim().replaceAll('\\', '/');

  // asset local
  if (value.startsWith('assets/')) {
    return value;
  }

  // base host for local backend
  final String devHost;
  if (kIsWeb) {
    devHost = 'http://localhost:5000';
  } else if (Platform.isAndroid) {
    devHost = 'http://10.0.2.2:5000';
  } else {
    devHost = 'http://localhost:5000';
  }

  // full absolute URL
  if (value.startsWith('http://') || value.startsWith('https://')) {
    if (!kIsWeb && Platform.isAndroid) {
      return value
          .replaceAll('http://localhost:5000', 'http://10.0.2.2:5000')
          .replaceAll('http://127.0.0.1:5000', 'http://10.0.2.2:5000');
    }
    return value;
  }

  // relative URL starting with /
  if (value.startsWith('/')) {
    return '$devHost$value';
  }

  // relative URL without leading slash
  return '$devHost/$value';
}