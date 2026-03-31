import 'package:flutter/material.dart';

import '../app_state.dart';
import '../app_theme.dart';
import 'home_screen.dart';

class CompleteVfrScreen extends StatefulWidget {
  static const route = '/complete-vfr';

  const CompleteVfrScreen({super.key});

  @override
  State<CompleteVfrScreen> createState() => _CompleteVfrScreenState();
}

class _CompleteVfrScreenState extends State<CompleteVfrScreen> {
  final _height = TextEditingController();
  final _weight = TextEditingController();

  String _selectedTemplate = 'average';

  @override
  void initState() {
    super.initState();

    _height.text = currentUserHeightNotifier.value;
    _weight.text = currentUserWeightNotifier.value;

    if (currentUserBodyTemplateNotifier.value.trim().isNotEmpty) {
      _selectedTemplate = currentUserBodyTemplateNotifier.value;
    }
  }

  @override
  void dispose() {
    _height.dispose();
    _weight.dispose();
    super.dispose();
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

  Widget _uploadBox({
    required String title,
    required String subtitle,
  }) {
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
          const Icon(
            Icons.add_a_photo_outlined,
            size: 30,
            color: DrippyColors.textPrimary,
          ),
          const SizedBox(height: 10),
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
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  backgroundColor: DrippyColors.midnightBlack,
                  content: Text(
                    '$title upload will be connected later',
                    style: const TextStyle(
                      color: DrippyColors.textOnDark,
                    ),
                  ),
                ),
              );
            },
            child: const Text('Upload'),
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

Future<void> _continue() async {
  final height = _height.text.trim();
  final weight = _weight.text.trim();

  if (height.isEmpty || weight.isEmpty) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        backgroundColor: DrippyColors.midnightBlack,
        content: Text(
          'Please enter your height and weight first',
          style: TextStyle(
            color: DrippyColors.textOnDark,
          ),
        ),
      ),
    );
    return;
  }

  final heightValue = double.tryParse(height);
  final weightValue = double.tryParse(weight);

  if (heightValue == null || weightValue == null) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        backgroundColor: DrippyColors.midnightBlack,
        content: Text(
          'Height and weight must be valid numbers',
          style: TextStyle(
            color: DrippyColors.textOnDark,
          ),
        ),
      ),
    );
    return;
  }

  await saveCurrentMyFitData(
    height: height,
    weight: weight,
    template: _selectedTemplate,
  );

  if (!mounted) return;

  Navigator.pushReplacementNamed(context, HomeScreen.route);
}


  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.viewInsetsOf(context).bottom;

    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(16, 8, 16, 16 + bottom),
          child: ConstrainedBox(
            constraints: BoxConstraints(
              minHeight:
                  MediaQuery.sizeOf(context).height -
                  MediaQuery.paddingOf(context).top -
                  20,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Spacer(),
                    TextButton(
                      onPressed: () {
                        Navigator.pushReplacementNamed(
                          context,
                          HomeScreen.route,
                        );
                      },
                      child: const Text(
                        'Skip',
                        style: TextStyle(color: DrippyColors.mutedAshBlue),
                      ),
                    ),
                  ],
                ),
                Text(
                  'COMPLETE YOUR VFR PROFILE',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: DrippyColors.textPrimary,
                      ),
                ),
                const SizedBox(height: 8),
                Text(
                  'This step is optional for now. Add your body profile to support future virtual fitting and size recommendation features.',
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: DrippyColors.textSecondary,
                      ),
                ),
                const SizedBox(height: 24),
                _uploadBox(
                  title: 'Face Photo',
                  subtitle: 'Upload a clear photo of your face.',
                ),
                const SizedBox(height: 14),
                _uploadBox(
                  title: 'Full Body Photo',
                  subtitle:
                      'Upload a clear full body photo for future fitting features.',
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
                _templateSelector(),
                const SizedBox(height: 28),
                SizedBox(
                  height: 48,
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: _continue,
                    style: FilledButton.styleFrom(
                      backgroundColor: DrippyColors.buttonPrimary,
                      foregroundColor: DrippyColors.buttonPrimaryText,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(4),
                      ),
                    ),
                    child: const Text('CONTINUE'),
                  ),
                ),
              ],
            ),
          ),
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