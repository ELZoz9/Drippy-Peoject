import 'package:flutter/material.dart';
import '../app_theme.dart';
import 'login_screen.dart';

class ResetPasswordScreen extends StatefulWidget {
  static const route = '/reset';

  const ResetPasswordScreen({super.key});

  @override
  State<ResetPasswordScreen> createState() => _ResetPasswordScreenState();
}

class _ResetPasswordScreenState extends State<ResetPasswordScreen> {
  final _form = GlobalKey<FormState>();
  bool _ob1 = true;
  bool _ob2 = true;

  InputDecoration _underlineInput(String label, {Widget? suffix}) {
    return InputDecoration(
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
      suffixIcon: suffix,
    );
  }

  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.viewInsetsOf(context).bottom;

    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      appBar: AppBar(
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: DrippyColors.headerBackground,
        shadowColor: Colors.transparent,
        backgroundColor: DrippyColors.headerBackground,
        foregroundColor: DrippyColors.textPrimary,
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
          'RESET PASSWORD',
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
                  'RESET PASSWORD',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: DrippyColors.textPrimary,
                      ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Please enter your new password',
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: DrippyColors.textSecondary,
                      ),
                ),
                const SizedBox(height: 36),
                Form(
                  key: _form,
                  child: Column(
                    children: [
                      TextFormField(
                        decoration: _underlineInput(
                          'Password',
                          suffix: IconButton(
                            icon: Icon(
                              _ob1
                                  ? Icons.visibility_outlined
                                  : Icons.visibility_off_outlined,
                              color: DrippyColors.deepSlateGray,
                            ),
                            onPressed: () => setState(() => _ob1 = !_ob1),
                          ),
                        ),
                        obscureText: _ob1,
                        validator: (v) =>
                            (v == null || v.isEmpty) ? 'Required' : null,
                      ),
                      const SizedBox(height: 22),
                      TextFormField(
                        decoration: _underlineInput(
                          'Confirm Password',
                          suffix: IconButton(
                            icon: Icon(
                              _ob2
                                  ? Icons.visibility_outlined
                                  : Icons.visibility_off_outlined,
                              color: DrippyColors.deepSlateGray,
                            ),
                            onPressed: () => setState(() => _ob2 = !_ob2),
                          ),
                        ),
                        obscureText: _ob2,
                        validator: (v) =>
                            (v == null || v.isEmpty) ? 'Required' : null,
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 24),
                SizedBox(
                  height: 48,
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: () {
                      if (_form.currentState!.validate()) {
                        Navigator.pushNamedAndRemoveUntil(
                          context,
                          LoginScreen.route,
                          (route) => false,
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
                    child: const Text('CONFIRM'),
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