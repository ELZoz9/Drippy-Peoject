import 'package:flutter/material.dart';

import '../app_state.dart';
import '../app_theme.dart';
import '../utils/validators.dart';
import 'forget_password_screen.dart';
import 'home_screen.dart';
import 'signup_screen.dart';

class LoginScreen extends StatefulWidget {
  static const route = '/login';

  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _form = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();

  bool _obscure = true;
  bool _loading = false;
  String? _error;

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
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.viewInsetsOf(context).bottom;

    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: EdgeInsets.fromLTRB(16, 8, 16, 12 + bottom),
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
                    IconButton(
                      visualDensity: VisualDensity.compact,
                      icon: const Icon(
                        Icons.arrow_back_ios_new,
                        size: 18,
                        color: DrippyColors.textPrimary,
                      ),
                      onPressed: () => Navigator.pop(context),
                    ),
                    const Spacer(),
                    const Text(
                      'LOGIN',
                      style: TextStyle(
                        letterSpacing: 1,
                        color: DrippyColors.textPrimary,
                      ),
                    ),
                    const Spacer(),
                    const SizedBox(width: 40),
                  ],
                ),
                const SizedBox(height: 12),
                Text(
                  'WELCOME BACK',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: DrippyColors.textPrimary,
                      ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Sign in with your email address and your password',
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: DrippyColors.textSecondary,
                      ),
                ),
                const SizedBox(height: 24),
                Form(
                  key: _form,
                  child: Column(
                    children: [
                      TextFormField(
                        controller: _email,
                        decoration: _underlineInput('Email'),
                        validator: Validators.email,
                      ),
                      const SizedBox(height: 22),
                      TextFormField(
                        controller: _password,
                        decoration: _underlineInput(
                          'Password',
                          suffix: IconButton(
                            icon: Icon(
                              _obscure
                                  ? Icons.visibility_outlined
                                  : Icons.visibility_off_outlined,
                              color: DrippyColors.deepSlateGray,
                            ),
                            onPressed: () =>
                                setState(() => _obscure = !_obscure),
                          ),
                        ),
                        obscureText: _obscure,
                        validator: Validators.password,
                      ),
                    ],
                  ),
                ),
                Align(
                  alignment: Alignment.centerRight,
                  child: TextButton(
                    onPressed: () =>
                        Navigator.pushNamed(context, ForgotPasswordScreen.route),
                    child: const Text(
                      'Forgot your password ?',
                      style: TextStyle(color: DrippyColors.mutedAshBlue),
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                if (_error != null) ...[
                  Text(
                    _error!,
                    style: const TextStyle(color: Colors.red),
                  ),
                  const SizedBox(height: 8),
                ],
                SizedBox(
                  height: 48,
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: _loading
                        ? null
                        : () async {
                            setState(() {
                              _error = null;
                            });

                            if (_form.currentState!.validate()) {
                              setState(() => _loading = true);

                              final res = await authService.login(
                                email: _email.text.trim(),
                                password: _password.text,
                              );

                              setState(() => _loading = false);

                              if (res['success'] == true) {
  isLoggedInNotifier.value = true;
  setCurrentUserFromResponse(
    res['user'] is Map<String, dynamic>
        ? res['user'] as Map<String, dynamic>
        : null,
  );
await loadWishlistFromBackend();  

                                if (!mounted) return;
                                Navigator.pushReplacementNamed(
                                  context,
                                  HomeScreen.route,
                                );
                              } else {
                                setState(() {
                                  _error =
                                      (res['message'] ?? 'Login failed')
                                          .toString();
                                });
                              }
                            }
                          },
                    style: FilledButton.styleFrom(
                      backgroundColor: DrippyColors.buttonPrimary,
                      foregroundColor: DrippyColors.buttonPrimaryText,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(4),
                      ),
                    ),
                    child: _loading
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Text('LOG IN'),
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      "Don't have an account ? ",
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            color: DrippyColors.textPrimary,
                          ),
                    ),
                    TextButton(
                      onPressed: () => Navigator.pushReplacementNamed(
                        context,
                        SignUpScreen.route,
                      ),
                      child: const Text(
                        'Create an Account',
                        style: TextStyle(color: DrippyColors.mutedAshBlue),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                const Row(
                  children: [
                    Expanded(
                      child: Divider(color: DrippyColors.borderSoft),
                    ),
                    Padding(
                      padding: EdgeInsets.symmetric(horizontal: 12.0),
                      child: Text(
                        'Or',
                        style: TextStyle(color: DrippyColors.textSecondary),
                      ),
                    ),
                    Expanded(
                      child: Divider(color: DrippyColors.borderSoft),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: const [
                    CircleAvatar(
                      radius: 18,
                      backgroundColor: DrippyColors.accentSoft,
                      child: Text(
                        'G',
                        style: TextStyle(color: DrippyColors.mutedAshBlue),
                      ),
                    ),
                    SizedBox(width: 24),
                    Icon(
                      Icons.apple,
                      size: 32,
                      color: DrippyColors.textPrimary,
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}