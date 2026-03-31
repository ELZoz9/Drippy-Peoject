import 'package:flutter/material.dart';
import '../app_state.dart';
import '../app_theme.dart';
import '../utils/validators.dart';
import '../widgets/drippy_drawer.dart';
import '../widgets/drippy_header.dart';

class InviteAndEarnScreen extends StatefulWidget {
  static const route = '/invite';

  const InviteAndEarnScreen({super.key});

  @override
  State<InviteAndEarnScreen> createState() => _InviteAndEarnScreenState();
}

class _InviteAndEarnScreenState extends State<InviteAndEarnScreen> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();

  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  Future<void> _showInfo() async {
    await showDialog(
      context: context,
      barrierColor: Colors.black54,
      builder: (_) {
        return Dialog(
          backgroundColor: DrippyColors.cardBackground,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
          ),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 26, 20, 20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text(
                  "INVITE AND EARN",
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1,
                    color: DrippyColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 20),
                const Text(
                  "We will send your friend a download link. Once they create an account and complete their first order, you will receive your reward automatically.",
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 15,
                    height: 1.6,
                    color: DrippyColors.textSecondary,
                  ),
                ),
                const SizedBox(height: 24),
                SizedBox(
                  width: double.infinity,
                  height: 44,
                  child: FilledButton(
                    onPressed: () => Navigator.pop(context),
                    style: FilledButton.styleFrom(
                      backgroundColor: DrippyColors.buttonPrimary,
                      foregroundColor: DrippyColors.buttonPrimaryText,
                      shape: const RoundedRectangleBorder(
                        borderRadius: BorderRadius.zero,
                      ),
                    ),
                    child: const Text("OKAY"),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Future<void> _showSuccessDialog(String email) async {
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
                  'Invitation Sent',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w700,
                    color: DrippyColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  'Your invitation for $email has been submitted successfully.',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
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

  Future<void> _sendInvitation() async {
    setState(() {
      _error = null;
    });

    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _loading = true;
    });

    final email = _email.text.trim().toLowerCase();

    final res = await referralsService.inviteFriend(
      inviteeEmail: email,
    );

    if (!mounted) return;

    setState(() {
      _loading = false;
    });

    if (res['success'] == true) {
      _email.clear();
      await _showSuccessDialog(email);
    } else {
      setState(() {
        _error = (res['message'] ?? 'Failed to send invitation').toString();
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
                title: "INVITE AND EARN",
                onMenuTap: () => Scaffold.of(context).openDrawer(),
                actions: [
                  IconButton(
                    icon: const Icon(
                      Icons.info_outline,
                      color: DrippyColors.textPrimary,
                    ),
                    onPressed: _showInfo,
                  ),
                ],
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: EdgeInsets.fromLTRB(16, 26, 16, 24 + bottom),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        "Invite a Friend and Earn a Discount",
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                          color: DrippyColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 10),
                      const Text(
                        "Invite your friends to try Drippy. When they create an account and complete their first order, you will receive a discount code as a reward.",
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
                        child: TextFormField(
                          controller: _email,
                          keyboardType: TextInputType.emailAddress,
                          validator: Validators.email,
                          decoration: const InputDecoration(
                            hintText: "Friend's email address",
                            border: InputBorder.none,
                            contentPadding: EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 16,
                            ),
                          ),
                        ),
                      ),
                      if (_error != null) ...[
                        const SizedBox(height: 10),
                        Text(
                          _error!,
                          style: const TextStyle(
                            color: DrippyColors.danger,
                            fontSize: 13,
                          ),
                        ),
                      ],
                      const SizedBox(height: 420),
                      SizedBox(
                        width: double.infinity,
                        height: 48,
                        child: FilledButton(
                          onPressed: _loading ? null : _sendInvitation,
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
                                  "SEND INVITATION",
                                  style: TextStyle(
                                    letterSpacing: 0.8,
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