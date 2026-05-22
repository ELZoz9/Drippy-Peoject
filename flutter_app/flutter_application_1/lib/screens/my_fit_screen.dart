import 'dart:io';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:image_background_remover/image_background_remover.dart';
import 'package:image_picker/image_picker.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

import '../app_state.dart';
import '../app_theme.dart';
import '../widgets/drippy_drawer.dart';
import '../widgets/drippy_header.dart';

class MyFitScreen extends StatefulWidget {
  static const route = '/my-fit';

  const MyFitScreen({super.key});

  @override
  State<MyFitScreen> createState() => _MyFitScreenState();
}

class _MyFitScreenState extends State<MyFitScreen> {
  static const List<String> _topSizeOptions = [
    '',
    'XS',
    'S',
    'M',
    'L',
    'XL',
    'XXL',
  ];

  static const List<String> _bottomSizeOptions = [
    '',
    'XS',
    'S',
    'M',
    'L',
    'XL',
    'XXL',
    '28',
    '30',
    '32',
    '34',
    '36',
    '38',
    '40',
    '42',
  ];

  final _height = TextEditingController();
  final _weight = TextEditingController();
  final ImagePicker _picker = ImagePicker();

  String _selectedTemplate = 'average';
  String _facePhotoPath = '';
  String _bodyPhotoPath = '';
  String _processedBodyPhotoPath = '';
  String _selectedUsualTopSize = '';
  String _selectedUsualBottomSize = '';

  bool _processingBody = false;

  @override
  void initState() {
    super.initState();

    _height.text = currentUserHeightNotifier.value;
    _weight.text = currentUserWeightNotifier.value;
    _facePhotoPath = currentUserFacePhotoNotifier.value;
    _bodyPhotoPath = currentUserBodyPhotoNotifier.value;
    _processedBodyPhotoPath = currentUserProcessedBodyPhotoNotifier.value;

    if (currentUserBodyTemplateNotifier.value.trim().isNotEmpty) {
      _selectedTemplate = currentUserBodyTemplateNotifier.value;
    }

    _selectedUsualTopSize = currentUserUsualTopSizeNotifier.value.trim();
    _selectedUsualBottomSize = currentUserUsualBottomSizeNotifier.value.trim();

    BackgroundRemover.instance.initializeOrt();
  }

  @override
  void dispose() {
    _height.dispose();
    _weight.dispose();
    BackgroundRemover.instance.dispose();
    super.dispose();
  }

  Future<String> _saveBytesToFile(
    Uint8List bytes,
    String fileName,
  ) async {
    final dir = await getApplicationDocumentsDirectory();
    final file = File(p.join(dir.path, fileName));
    await file.writeAsBytes(bytes, flush: true);
    return file.path;
  }

  Future<Uint8List> _imageToPngBytes(ui.Image image) async {
    final byteData = await image.toByteData(format: ui.ImageByteFormat.png);
    if (byteData == null) {
      throw Exception('Failed to convert processed image');
    }
    return byteData.buffer.asUint8List();
  }

  Future<void> _pickFacePhoto() async {
    final file = await _picker.pickImage(
      source: ImageSource.gallery,
      imageQuality: 92,
    );

    if (file == null) return;

    setState(() {
      _facePhotoPath = file.path;
    });
  }

  Future<void> _pickBodyPhoto() async {
    final file = await _picker.pickImage(
      source: ImageSource.gallery,
      imageQuality: 92,
    );

    if (file == null) return;

    setState(() {
      _processingBody = true;
    });

    try {
      final originalBytes = await File(file.path).readAsBytes();

      final resultImage = await BackgroundRemover.instance.removeBg(
        originalBytes,
      );

      final pngBytes = await _imageToPngBytes(resultImage);

      final originalPath = await _saveBytesToFile(
        originalBytes,
        'myfit_body_original.png',
      );

      final processedPath = await _saveBytesToFile(
        pngBytes,
        'myfit_body_processed.png',
      );

      if (!mounted) return;

      setState(() {
        _bodyPhotoPath = originalPath;
        _processedBodyPhotoPath = processedPath;
      });

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          backgroundColor: DrippyColors.midnightBlack,
          content: Text(
            'Body photo uploaded and background removed',
            style: TextStyle(
              color: DrippyColors.textOnDark,
            ),
          ),
        ),
      );
    } catch (_) {
      if (!mounted) return;

      setState(() {
        _bodyPhotoPath = file.path;
        _processedBodyPhotoPath = '';
      });

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          backgroundColor: DrippyColors.midnightBlack,
          content: Text(
            'Body photo uploaded, but background removal failed',
            style: TextStyle(
              color: DrippyColors.textOnDark,
            ),
          ),
        ),
      );
    } finally {
      if (!mounted) return;
      setState(() {
        _processingBody = false;
      });
    }
  }

  InputDecoration _underlineInput(String label) {
    return const InputDecoration().copyWith(
      labelText: label,
      labelStyle: const TextStyle(
        fontSize: 14,
        color: DrippyColors.textSecondary,
      ),
      border: const UnderlineInputBorder(),
      enabledBorder: const UnderlineInputBorder(
        borderSide: BorderSide(
          color: DrippyColors.deepSlateGray,
          width: 0.8,
        ),
      ),
      focusedBorder: const UnderlineInputBorder(
        borderSide: BorderSide(
          color: DrippyColors.midnightBlack,
          width: 1.2,
        ),
      ),
    );
  }

  Widget _sizeDropdown({
    required String label,
    required List<String> options,
    required String value,
    required ValueChanged<String?> onChanged,
  }) {
    return DropdownButtonFormField<String>(
      initialValue: options.contains(value) ? value : '',
      decoration: _underlineInput(label),
      dropdownColor: DrippyColors.cardBackground,
      style: const TextStyle(
        color: DrippyColors.textPrimary,
        fontSize: 15,
      ),
      items: options
          .map(
            (option) => DropdownMenuItem<String>(
              value: option,
              child: Text(option.isEmpty ? 'Skip for now' : option),
            ),
          )
          .toList(),
      onChanged: onChanged,
    );
  }

Widget _uploadBox({
  required String title,
  required String subtitle,
  required String buttonText,
  required String imagePath,
  required VoidCallback onPick,
  bool processing = false,
  double previewHeight = 180,
  BoxFit previewFit = BoxFit.cover,
}) {
  final hasImage = imagePath.trim().isNotEmpty;

  return Container(
    width: double.infinity,
    padding: const EdgeInsets.all(16),
    decoration: BoxDecoration(
      color: DrippyColors.cardBackground,
      border: Border.all(color: DrippyColors.borderSoft),
      borderRadius: BorderRadius.circular(10),
    ),
    child: Column(
      children: [
        if (hasImage) ...[
          ClipRRect(
            borderRadius: BorderRadius.circular(10),
            child: Container(
              width: double.infinity,
              height: previewHeight,
              color: DrippyColors.pageBackground,
              child: Image.file(
                File(imagePath),
                fit: previewFit,
                alignment: Alignment.topCenter,
              ),
            ),
          ),
          const SizedBox(height: 12),
        ] else if (processing) ...[
          SizedBox(
            height: previewHeight,
            child: const Center(
              child: CircularProgressIndicator(),
            ),
          ),
          const SizedBox(height: 12),
        ] else ...[
          const Icon(
            Icons.add_a_photo_outlined,
            size: 30,
            color: DrippyColors.textPrimary,
          ),
          const SizedBox(height: 10),
        ],
        Text(
          title,
          style: const TextStyle(
            fontWeight: FontWeight.w700,
            color: DrippyColors.textPrimary,
          ),
        ),
        const SizedBox(height: 6),
        Text(
          subtitle,
          textAlign: TextAlign.center,
          style: const TextStyle(
            color: DrippyColors.textSecondary,
            fontSize: 13,
          ),
        ),
        const SizedBox(height: 12),
        OutlinedButton(
          onPressed: processing ? null : onPick,
          child: Text(
            processing
                ? 'Processing...'
                : hasImage
                    ? 'Change Photo'
                    : buttonText,
          ),
        ),
      ],
    ),
  );
}

  List<_BodyTemplateItem> _templatesForGender(String gender) {
    final normalized = gender.toLowerCase().trim();
    final useMen = normalized == 'male';

    if (useMen) {
      return const [
        _BodyTemplateItem(
          keyValue: 'slim',
          label: 'Slim',
          assetPath: 'assets/templates/men_slim.png',
        ),
        _BodyTemplateItem(
          keyValue: 'average',
          label: 'Average',
          assetPath: 'assets/templates/men_average.png',
        ),
        _BodyTemplateItem(
          keyValue: 'athletic',
          label: 'Athletic',
          assetPath: 'assets/templates/men_athletic.png',
        ),
        _BodyTemplateItem(
          keyValue: 'curvy',
          label: 'Broad',
          assetPath: 'assets/templates/men_curvy.png',
        ),
      ];
    }

    return const [
      _BodyTemplateItem(
        keyValue: 'slim',
        label: 'Slim',
        assetPath: 'assets/templates/women_slim.png',
      ),
      _BodyTemplateItem(
        keyValue: 'average',
        label: 'Average',
        assetPath: 'assets/templates/women_average.png',
      ),
      _BodyTemplateItem(
        keyValue: 'athletic',
        label: 'Athletic',
        assetPath: 'assets/templates/women_athletic.png',
      ),
      _BodyTemplateItem(
        keyValue: 'curvy',
        label: 'Curvy',
        assetPath: 'assets/templates/women_curvy.png',
      ),
    ];
  }

  Widget _templateSelector() {
    return ValueListenableBuilder<String>(
      valueListenable: currentUserGenderNotifier,
      builder: (context, gender, _) {
        final templates = _templatesForGender(gender);

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Body Template',
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w700,
                color: DrippyColors.textPrimary,
              ),
            ),
            const SizedBox(height: 12),
            GridView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: templates.length,
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                crossAxisSpacing: 12,
                mainAxisSpacing: 12,
                childAspectRatio: 0.85,
              ),
              itemBuilder: (context, index) {
                final item = templates[index];
                final selected = _selectedTemplate == item.keyValue;

                return InkWell(
                  onTap: () {
                    setState(() {
                      _selectedTemplate = item.keyValue;
                    });
                  },
                  borderRadius: BorderRadius.circular(12),
                  child: Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: DrippyColors.cardBackground,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: selected
                            ? DrippyColors.champagneGold
                            : DrippyColors.borderSoft,
                        width: selected ? 2 : 1,
                      ),
                    ),
                    child: Column(
                      children: [
                        Expanded(
                          child: Center(
                            child: Image.asset(
                              item.assetPath,
                              fit: BoxFit.contain,
                            ),
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          item.label,
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: selected
                                ? FontWeight.w700
                                : FontWeight.w500,
                            color: DrippyColors.textPrimary,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ],
        );
      },
    );
  }

  Future<void> _saveFitProfile() async {
    final height = _height.text.trim();
    final weight = _weight.text.trim();

    if (_bodyPhotoPath.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          backgroundColor: DrippyColors.midnightBlack,
          content: Text(
            'Please upload your full body photo first',
            style: TextStyle(
              color: DrippyColors.textOnDark,
            ),
          ),
        ),
      );
      return;
    }

    if (height.isNotEmpty && double.tryParse(height) == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          backgroundColor: DrippyColors.midnightBlack,
          content: Text(
            'Height must be a valid number',
            style: TextStyle(
              color: DrippyColors.textOnDark,
            ),
          ),
        ),
      );
      return;
    }

    if (weight.isNotEmpty && double.tryParse(weight) == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          backgroundColor: DrippyColors.midnightBlack,
          content: Text(
            'Weight must be a valid number',
            style: TextStyle(
              color: DrippyColors.textOnDark,
            ),
          ),
        ),
      );
      return;
    }

    await saveCurrentMyFitData(
      facePhoto: _facePhotoPath,
      bodyPhoto: _bodyPhotoPath,
      processedBodyPhoto: _processedBodyPhotoPath,
      height: height,
      weight: weight,
      template: _selectedTemplate,
      usualTopSize: _selectedUsualTopSize,
      usualBottomSize: _selectedUsualBottomSize,
    );

    if (!mounted) return;

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        backgroundColor: DrippyColors.midnightBlack,
        content: Text(
          'My Fit profile saved successfully',
          style: TextStyle(
            color: DrippyColors.textOnDark,
          ),
        ),
      ),
    );

    Navigator.pop(context, true);
  }

  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.viewInsetsOf(context).bottom;

    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      drawer: const DrippyDrawer(),
      body: SafeArea(
        child: Column(
          children: [
            Builder(
              builder: (context) => DrippyHeader(
                showBack: true,
                showMenu: true,
                title: 'MY FIT',
                onMenuTap: () => Scaffold.of(context).openDrawer(),
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: EdgeInsets.fromLTRB(16, 18, 16, 20 + bottom),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'BUILD YOUR FIT PROFILE',
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.6,
                            color: DrippyColors.textPrimary,
                          ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Add your fit details to support future virtual fitting and size recommendation features.',
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            color: DrippyColors.textSecondary,
                          ),
                    ),
                    const SizedBox(height: 24),
                    _uploadBox(
  title: 'Face Photo',
  subtitle:
      'Upload a clear photo of your face for future virtual fitting.',
  buttonText: 'Upload Face Photo',
  imagePath: _facePhotoPath,
  onPick: _pickFacePhoto,
  previewHeight: 180,
  previewFit: BoxFit.cover,
),
                    const SizedBox(height: 14),
                    _uploadBox(
  title: 'Full Body Photo',
  subtitle:
      'Upload a clear full body photo for better fitting results.',
  buttonText: 'Upload Body Photo',
  imagePath: _processedBodyPhotoPath.isNotEmpty
      ? _processedBodyPhotoPath
      : _bodyPhotoPath,
  onPick: _pickBodyPhoto,
  processing: _processingBody,
  previewHeight: 360,
  previewFit: BoxFit.contain,
),
                    const SizedBox(height: 20),
                    TextField(
                      controller: _height,
                      keyboardType: TextInputType.number,
                      decoration: _underlineInput('Height (cm)'),
                      style: const TextStyle(color: DrippyColors.textPrimary),
                    ),
                    const SizedBox(height: 18),
                    TextField(
                      controller: _weight,
                      keyboardType: TextInputType.number,
                      decoration: _underlineInput('Weight (kg)'),
                      style: const TextStyle(color: DrippyColors.textPrimary),
                    ),
                    const SizedBox(height: 22),
                    const Text(
                      'Your Usual Size',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w700,
                        color: DrippyColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 12),
                    _sizeDropdown(
                      label: 'Tops',
                      options: _topSizeOptions,
                      value: _selectedUsualTopSize,
                      onChanged: (value) {
                        setState(() {
                          _selectedUsualTopSize = (value ?? '').trim();
                        });
                      },
                    ),
                    const SizedBox(height: 18),
                    _sizeDropdown(
                      label: 'Bottoms',
                      options: _bottomSizeOptions,
                      value: _selectedUsualBottomSize,
                      onChanged: (value) {
                        setState(() {
                          _selectedUsualBottomSize = (value ?? '').trim();
                        });
                      },
                    ),
                    const SizedBox(height: 22),
                    _templateSelector(),
                    const SizedBox(height: 28),
                    SizedBox(
                      height: 48,
                      width: double.infinity,
                      child: FilledButton(
                        onPressed: _processingBody ? null : _saveFitProfile,
                        style: FilledButton.styleFrom(
                          backgroundColor: DrippyColors.buttonPrimary,
                          foregroundColor: DrippyColors.buttonPrimaryText,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(4),
                          ),
                        ),
                        child: const Text('SAVE'),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _BodyTemplateItem {
  final String keyValue;
  final String label;
  final String assetPath;

  const _BodyTemplateItem({
    required this.keyValue,
    required this.label,
    required this.assetPath,
  });
}
