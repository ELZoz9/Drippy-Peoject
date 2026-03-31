import 'package:flutter/material.dart';
import '../app_state.dart';
import '../app_theme.dart';
import '../widgets/drippy_header.dart';

class ChangeMobileNumberScreen extends StatefulWidget {
  static const route = '/change-mobile-number';

  const ChangeMobileNumberScreen({super.key});

  @override
  State<ChangeMobileNumberScreen> createState() =>
      _ChangeMobileNumberScreenState();
}

class _ChangeMobileNumberScreenState extends State<ChangeMobileNumberScreen> {
  final _formKey = GlobalKey<FormState>();
  final _phone = TextEditingController();
  final _otp = TextEditingController();

  bool _otpStep = false;

  @override
  void dispose() {
    _phone.dispose();
    _otp.dispose();
    super.dispose();
  }

  InputDecoration _input(String label) {
    return InputDecoration(
      labelText: label,
      labelStyle: const TextStyle(
        fontSize: 14,
        color: DrippyColors.textSecondary,
      ),
      border: const UnderlineInputBorder(),
      enabledBorder: const UnderlineInputBorder(
        borderSide: BorderSide(color: DrippyColors.deepSlateGray, width: 0.8),
      ),
      focusedBorder: const UnderlineInputBorder(
        borderSide: BorderSide(color: DrippyColors.midnightBlack, width: 1.2),
      ),
      contentPadding: const EdgeInsets.only(bottom: 10),
    );
  }

  String? _phoneValidator(String? v) {
    if (v == null || v.trim().isEmpty) return 'Required';
    final s = v.trim();
    if (!RegExp(r'^\d+$').hasMatch(s)) return 'Invalid phone number';
    if (s.length != 11) return 'Phone must be 11 digits';
    if (!s.startsWith('01')) return 'Phone must start with 01';
    return null;
  }

  String? _otpValidator(String? v) {
    if (v == null || v.trim().isEmpty) return 'Required';
    if (v.trim().length < 4) return 'Invalid code';
    return null;
  }

  void _continueFlow() {
    if (!_otpStep) {
      if (!_formKey.currentState!.validate()) return;

      setState(() {
        _otpStep = true;
      });

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: DrippyColors.midnightBlack,
          content: Text(
            'OTP will be sent to ${currentUserEmailNotifier.value.isEmpty ? 'your email' : currentUserEmailNotifier.value} after backend integration.',
            style: const TextStyle(color: DrippyColors.textOnDark),
          ),
        ),
      );
      return;
    }

    if (_otpValidator(_otp.text) != null) {
      setState(() {});
      return;
    }

    currentUserPhoneNotifier.value = _phone.text.trim();

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        backgroundColor: DrippyColors.midnightBlack,
        content: Text(
          'Mobile number updated',
          style: TextStyle(color: DrippyColors.textOnDark),
        ),
      ),
    );

    Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    final emailText = currentUserEmailNotifier.value.isEmpty
        ? 'your email'
        : currentUserEmailNotifier.value;

    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      body: SafeArea(
        child: Column(
          children: [
            Builder(
              builder: (context) => DrippyHeader(
                showBack: true,
                showMenu: true,
                title: 'CHANGE MOBILE NUMBER',
                onMenuTap: () => Scaffold.of(context).openDrawer(),
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(20, 24, 20, 24),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Change Mobile Number',
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w500,
                          color: DrippyColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        !_otpStep
                            ? 'Enter your new mobile number. A verification code will be sent to $emailText.'
                            : 'Enter the OTP sent to $emailText to confirm your new number.',
                        style: const TextStyle(
                          fontSize: 14,
                          color: DrippyColors.textSecondary,
                        ),
                      ),
                      const SizedBox(height: 18),
                      TextFormField(
                        controller: _phone,
                        keyboardType: TextInputType.phone,
                        validator: _phoneValidator,
                        enabled: !_otpStep,
                        decoration: _input('New Mobile Number'),
                      ),
                      if (_otpStep) ...[
                        const SizedBox(height: 24),
                        TextFormField(
                          controller: _otp,
                          keyboardType: TextInputType.number,
                          decoration: _input('OTP Code'),
                          validator: (_) => _otpStep ? _otpValidator(_otp.text) : null,
                        ),
                      ],
                      const SizedBox(height: 48),
                      SizedBox(
                        width: double.infinity,
                        height: 48,
                        child: FilledButton(
                          onPressed: _continueFlow,
                          style: FilledButton.styleFrom(
                            backgroundColor: DrippyColors.buttonPrimary,
                            foregroundColor: DrippyColors.buttonPrimaryText,
                            shape: const RoundedRectangleBorder(
                              borderRadius: BorderRadius.zero,
                            ),
                          ),
                          child: Text(
                            _otpStep ? 'CONFIRM NUMBER' : 'SEND OTP',
                            style: const TextStyle(
                              letterSpacing: 0.8,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}