import 'package:flutter/material.dart';
import '../app_state.dart';
import '../app_theme.dart';
import '../widgets/drippy_drawer.dart';
import '../widgets/drippy_header.dart';

class DeleteAccountScreen extends StatefulWidget {
  static const route = '/delete-account';

  const DeleteAccountScreen({super.key});

  @override
  State<DeleteAccountScreen> createState() => _DeleteAccountScreenState();
}

class _DeleteAccountScreenState extends State<DeleteAccountScreen> {
  final _message = TextEditingController();
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _message.dispose();
    super.dispose();
  }

  Future<void> _showSubmittedDialog() async {
    await showDialog(
      context: context,
      builder: (_) {
        return Dialog(
          backgroundColor: DrippyColors.cardBackground,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
          ),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(22, 26, 22, 20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 62,
                  height: 62,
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
                  'Request Submitted',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w700,
                    color: DrippyColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Your account deletion request has been submitted successfully. Our team will review it.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 14,
                    height: 1.45,
                    color: DrippyColors.textSecondary,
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

  Future<void> _submitRequest() async {
    setState(() {
      _error = null;
    });

    setState(() {
      _loading = true;
    });

    final res = await userService.requestAccountDeletion(
      reason: _message.text.trim().isEmpty ? null : _message.text.trim(),
    );

    if (!mounted) return;

    setState(() {
      _loading = false;
    });

    if (res['success'] == true) {
      _message.clear();
      await _showSubmittedDialog();
    } else {
      setState(() {
        _error =
            (res['message'] ?? 'Failed to submit deletion request').toString();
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
                title: 'ACCOUNT DELETION',
                onMenuTap: () => Scaffold.of(context).openDrawer(),
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: EdgeInsets.fromLTRB(16, 24, 16, 24 + bottom),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Delete My Account',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                        color: DrippyColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 12),
                    const Text(
                      'We’re sorry to see you go. To help us improve our services, you can share a reason for deleting your account. Your request will be reviewed by our team before deletion.',
                      style: TextStyle(
                        fontSize: 14,
                        height: 1.5,
                        color: DrippyColors.textSecondary,
                      ),
                    ),
                    const SizedBox(height: 22),
                    Container(
                      decoration: BoxDecoration(
                        color: DrippyColors.cardBackground,
                        border: Border.all(color: DrippyColors.borderSoft),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: TextField(
                        controller: _message,
                        maxLines: 5,
                        style: const TextStyle(color: DrippyColors.textPrimary),
                        decoration: const InputDecoration(
                          hintText: 'Reason (optional)',
                          hintStyle: TextStyle(
                            color: DrippyColors.textSecondary,
                          ),
                          border: InputBorder.none,
                          contentPadding: EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 14,
                          ),
                        ),
                      ),
                    ),
                    if (_error != null) ...[
                      const SizedBox(height: 12),
                      Text(
                        _error!,
                        style: const TextStyle(
                          color: DrippyColors.danger,
                          fontSize: 13,
                        ),
                      ),
                    ],
                    const SizedBox(height: 30),
                    SizedBox(
                      width: double.infinity,
                      height: 48,
                      child: FilledButton(
                        onPressed: _loading ? null : _submitRequest,
                        style: FilledButton.styleFrom(
                          backgroundColor: DrippyColors.danger,
                          foregroundColor: DrippyColors.textOnDark,
                          shape: const RoundedRectangleBorder(
                            borderRadius: BorderRadius.zero,
                          ),
                        ),
                        child: _loading
                            ? const SizedBox(
                                width: 18,
                                height: 18,
                                child: CircularProgressIndicator(strokeWidth: 2),
                              )
                            : const Text(
                                'SEND REQUEST',
                                style: TextStyle(
                                  letterSpacing: 0.8,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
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