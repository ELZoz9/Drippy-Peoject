import 'package:flutter/material.dart';
import '../app_state.dart';
import '../app_theme.dart';
import '../widgets/drippy_drawer.dart';
import '../widgets/drippy_header.dart';
import 'forget_password_screen.dart';

class ChangePasswordScreen extends StatefulWidget {
  static const route = '/change-password';

  const ChangePasswordScreen({super.key});

  @override
  State<ChangePasswordScreen> createState() => _ChangePasswordScreenState();
}

class _ChangePasswordScreenState extends State<ChangePasswordScreen> {
  final _formKey = GlobalKey<FormState>();

  final _currentPassword = TextEditingController();
  final _newPassword = TextEditingController();
  final _confirmPassword = TextEditingController();

  bool _obscureCurrent = true;
  bool _obscureNew = true;
  bool _obscureConfirm = true;
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _currentPassword.dispose();
    _newPassword.dispose();
    _confirmPassword.dispose();
    super.dispose();
  }

  InputDecoration _input(
    String label, {
    required bool obscure,
    required VoidCallback onToggle,
  }) {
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
      suffixIcon: IconButton(
        icon: Icon(
          obscure ? Icons.visibility_outlined : Icons.visibility_off_outlined,
          color: DrippyColors.deepSlateGray,
          size: 20,
        ),
        onPressed: onToggle,
      ),
      contentPadding: const EdgeInsets.only(bottom: 10),
    );
  }

  String? _required(String? v) {
    if (v == null || v.trim().isEmpty) return 'Required';
    return null;
  }

  String? _newPasswordValidator(String? v) {
    if (v == null || v.trim().isEmpty) return 'Required';
    if (v.trim().length < 6) return 'Password must be at least 6 characters';
    if (v == _currentPassword.text) {
      return 'New password must be different';
    }
    return null;
  }

  String? _confirmValidator(String? v) {
    if (v == null || v.trim().isEmpty) return 'Required';
    if (v != _newPassword.text) return 'Passwords do not match';
    return null;
  }

  Future<void> _showSuccessDialog() async {
    await showDialog(
      context: context,
      barrierDismissible: true,
      builder: (context) {
        return Dialog(
          backgroundColor: DrippyColors.cardBackground,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
          ),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(24, 28, 24, 22),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 64,
                  height: 64,
                  decoration: const BoxDecoration(
                    color: DrippyColors.accentSoft,
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.check,
                    size: 34,
                    color: DrippyColors.midnightBlack,
                  ),
                ),
                const SizedBox(height: 18),
                const Text(
                  'Password Changed',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w700,
                    color: DrippyColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Your password has been updated successfully.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 14,
                    color: DrippyColors.textSecondary,
                    height: 1.45,
                  ),
                ),
                const SizedBox(height: 22),
                SizedBox(
                  width: double.infinity,
                  height: 46,
                  child: FilledButton(
                    onPressed: () => Navigator.pop(context),
                    style: FilledButton.styleFrom(
                      backgroundColor: DrippyColors.buttonPrimary,
                      foregroundColor: DrippyColors.buttonPrimaryText,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(8),
                      ),
                    ),
                    child: const Text('DONE'),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Future<void> _confirm() async {
    setState(() {
      _error = null;
    });

    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _loading = true;
    });

    final res = await authService.changePassword(
      currentPassword: _currentPassword.text.trim(),
      newPassword: _newPassword.text.trim(),
    );

    if (!mounted) return;

    setState(() {
      _loading = false;
    });

    if (res['success'] == true) {
      _currentPassword.clear();
      _newPassword.clear();
      _confirmPassword.clear();
      await _showSuccessDialog();
    } else {
      setState(() {
        _error = (res['message'] ?? 'Failed to change password').toString();
      });
    }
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
                title: 'CHANGE PASSWORD',
                onMenuTap: () => Scaffold.of(context).openDrawer(),
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: EdgeInsets.fromLTRB(16, 24, 16, 24 + bottom),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'CHANGE PASSWORD',
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 0.5,
                          color: DrippyColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 10),
                      const Text(
                        'Please enter your current password and your new password.',
                        style: TextStyle(
                          fontSize: 14,
                          color: DrippyColors.textSecondary,
                          height: 1.4,
                        ),
                      ),
                      const SizedBox(height: 34),
                      TextFormField(
                        controller: _currentPassword,
                        obscureText: _obscureCurrent,
                        validator: _required,
                        decoration: _input(
                          'Current Password',
                          obscure: _obscureCurrent,
                          onToggle: () {
                            setState(() {
                              _obscureCurrent = !_obscureCurrent;
                            });
                          },
                        ),
                      ),
                      const SizedBox(height: 22),
                      TextFormField(
                        controller: _newPassword,
                        obscureText: _obscureNew,
                        validator: _newPasswordValidator,
                        decoration: _input(
                          'New Password',
                          obscure: _obscureNew,
                          onToggle: () {
                            setState(() {
                              _obscureNew = !_obscureNew;
                            });
                          },
                        ),
                      ),
                      const SizedBox(height: 22),
                      TextFormField(
                        controller: _confirmPassword,
                        obscureText: _obscureConfirm,
                        validator: _confirmValidator,
                        decoration: _input(
                          'Confirm Password',
                          obscure: _obscureConfirm,
                          onToggle: () {
                            setState(() {
                              _obscureConfirm = !_obscureConfirm;
                            });
                          },
                        ),
                      ),
                      const SizedBox(height: 12),
                      Align(
                        alignment: Alignment.centerRight,
                        child: TextButton(
                          onPressed: () {
                            Navigator.pushNamed(
                              context,
                              ForgotPasswordScreen.route,
                            );
                          },
                          child: const Text(
                            'Forgot your password ?',
                            style: TextStyle(
                              color: DrippyColors.mutedAshBlue,
                              fontSize: 14,
                            ),
                          ),
                        ),
                      ),
                      if (_error != null) ...[
                        const SizedBox(height: 6),
                        Text(
                          _error!,
                          style: const TextStyle(
                            color: DrippyColors.danger,
                            fontSize: 13,
                          ),
                        ),
                      ],
                      const SizedBox(height: 280),
                      SizedBox(
                        width: double.infinity,
                        height: 48,
                        child: FilledButton(
                          onPressed: _loading ? null : _confirm,
                          style: FilledButton.styleFrom(
                            backgroundColor: DrippyColors.buttonPrimary,
                            foregroundColor: DrippyColors.buttonPrimaryText,
                            shape: const RoundedRectangleBorder(
                              borderRadius: BorderRadius.zero,
                            ),
                          ),
                          child: _loading
                              ? const SizedBox(
                                  width: 18,
                                  height: 18,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                  ),
                                )
                              : const Text(
                                  'CONFIRM',
                                  style: TextStyle(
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