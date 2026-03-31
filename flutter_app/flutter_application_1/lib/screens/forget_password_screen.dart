import 'package:flutter/material.dart';
import '../app_theme.dart';
import 'otp_verification_screen.dart';

class ForgotPasswordScreen extends StatefulWidget {
  static const route = '/forgot';

  const ForgotPasswordScreen({super.key});

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final _form = GlobalKey<FormState>();
  final _phone = TextEditingController();

  InputDecoration _underlineInput() {
    return const InputDecoration(
      labelText: 'Mobile Number',
      labelStyle: TextStyle(
        fontSize: 14,
        color: DrippyColors.textSecondary,
      ),
      border: UnderlineInputBorder(),
      enabledBorder: UnderlineInputBorder(
        borderSide: BorderSide(
          color: DrippyColors.deepSlateGray,
          width: 0.8,
        ),
      ),
      focusedBorder: UnderlineInputBorder(
        borderSide: BorderSide(
          color: DrippyColors.midnightBlack,
          width: 1.2,
        ),
      ),
    );
  }

  @override
  void dispose() {
    _phone.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.viewInsetsOf(context).bottom;

    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      appBar: AppBar(
        backgroundColor: DrippyColors.headerBackground,
        foregroundColor: DrippyColors.textPrimary,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: DrippyColors.headerBackground,
        shadowColor: Colors.transparent,
        leading: IconButton(
          icon: const Icon(
            Icons.arrow_back_ios_new,
            size: 18,
            color: DrippyColors.textPrimary,
          ),
          onPressed: () => Navigator.pop(context),
        ),
        centerTitle: true,
        title: const Text(
          'FORGOT PASSWORD',
          style: TextStyle(color: DrippyColors.textPrimary),
        ),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(16, 8, 16, 12 + bottom),
          child: ConstrainedBox(
            constraints: BoxConstraints(
              minHeight:
                  MediaQuery.sizeOf(context).height -
                  MediaQuery.paddingOf(context).top -
                  kToolbarHeight -
                  20,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'FORGOT PASSWORD',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: DrippyColors.textPrimary,
                      ),
                ),
                const SizedBox(height: 6),
                Text(
                  'You can reset your password using your mobile number',
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: DrippyColors.textSecondary,
                      ),
                ),
                const SizedBox(height: 48),
                Form(
                  key: _form,
                  child: TextFormField(
                    controller: _phone,
                    keyboardType: TextInputType.phone,
                    decoration: _underlineInput(),
                    validator: (v) =>
                        (v == null || v.trim().isEmpty) ? 'Required' : null,
                  ),
                ),
                const SizedBox(height: 24),
                SizedBox(
                  height: 48,
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: () {
                      if (_form.currentState!.validate()) {
                        Navigator.pushNamed(
                          context,
                          OtpVerificationScreen.route,
                          arguments: _phone.text.trim(),
                        );
                      }
                    },
                    style: FilledButton.styleFrom(
                      backgroundColor: DrippyColors.buttonPrimary,
                      foregroundColor: DrippyColors.buttonPrimaryText,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(4),
                      ),
                    ),
                    child: const Text('SEND'),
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