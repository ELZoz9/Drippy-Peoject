import 'dart:io' show Platform;
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

String _normalizeMediaPath(String path) {
  final cleaned = path.trim();

  if (cleaned.isEmpty) return '';

  if (kIsWeb) return cleaned;

  if (cleaned.startsWith('http://') || cleaned.startsWith('https://')) {
    if (Platform.isAndroid) {
      return cleaned
          .replaceAll('http://localhost:5000', 'http://10.0.2.2:5000')
          .replaceAll('http://127.0.0.1:5000', 'http://10.0.2.2:5000');
    }

    return cleaned;
  }

  return cleaned;
}

Widget drippyImage(
  String path, {
  double? width,
  double? height,
  BoxFit fit = BoxFit.cover,
  Alignment alignment = Alignment.center,
  String fallbackAsset = 'assets/banner1.png',
}) {
  final cleaned = _normalizeMediaPath(path);
  final isNetwork =
      cleaned.startsWith('http://') || cleaned.startsWith('https://');

  if (cleaned.isEmpty) {
    return Container(
      width: width,
      height: height,
      color: const Color(0xFFF1F1F1),
      alignment: Alignment.center,
      child: const Icon(
        Icons.image_outlined,
        color: Colors.grey,
        size: 28,
      ),
    );
  }

  if (isNetwork) {
    return Image.network(
      cleaned,
      width: width,
      height: height,
      fit: fit,
      alignment: alignment,
      errorBuilder: (context, error, stackTrace) {
        return Container(
          width: width,
          height: height,
          color: const Color(0xFFF1F1F1),
          alignment: Alignment.center,
          child: const Icon(
            Icons.broken_image_outlined,
            color: Colors.grey,
            size: 28,
          ),
        );
      },
      loadingBuilder: (context, child, loadingProgress) {
        if (loadingProgress == null) return child;
        return Container(
          width: width,
          height: height,
          color: const Color(0xFFF8F8F8),
          alignment: Alignment.center,
          child: const SizedBox(
            width: 22,
            height: 22,
            child: CircularProgressIndicator(strokeWidth: 2),
          ),
        );
      },
    );
  }

  return Image.asset(
    cleaned,
    width: width,
    height: height,
    fit: fit,
    alignment: alignment,
    errorBuilder: (context, error, stackTrace) {
      return Container(
        width: width,
        height: height,
        color: const Color(0xFFF1F1F1),
        alignment: Alignment.center,
        child: const Icon(
          Icons.image_not_supported_outlined,
          color: Colors.grey,
          size: 28,
        ),
      );
    },
  );
}