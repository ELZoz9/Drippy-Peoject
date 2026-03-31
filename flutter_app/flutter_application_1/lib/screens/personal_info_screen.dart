import 'package:flutter/material.dart';
import '../app_state.dart';
import '../app_theme.dart';
import '../widgets/drippy_header.dart';
import 'change_mobile_number_screen.dart';

class PersonalInfoScreen extends StatefulWidget {
  static const route = '/personal-info';

  const PersonalInfoScreen({super.key});

  @override
  State<PersonalInfoScreen> createState() => _PersonalInfoScreenState();
}

class _PersonalInfoScreenState extends State<PersonalInfoScreen> {
  final _formKey = GlobalKey<FormState>();

  final _firstName = TextEditingController();
  final _surname = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();

  @override
  void initState() {
    super.initState();
    _syncFromUserState();
  }

  void _syncFromUserState() {
    _firstName.text = currentUserFirstNameNotifier.value;
    _surname.text = currentUserLastNameNotifier.value;
    _email.text = currentUserEmailNotifier.value;
    _phone.text = currentUserPhoneNotifier.value;
  }

  @override
  void dispose() {
    _firstName.dispose();
    _surname.dispose();
    _email.dispose();
    _phone.dispose();
    super.dispose();
  }

  InputDecoration _input(String label, {Widget? suffix}) {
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
      suffixIcon: suffix,
      contentPadding: const EdgeInsets.only(bottom: 10),
    );
  }

  String? _required(String? v) {
    if (v == null || v.trim().isEmpty) return 'Required';
    return null;
  }

  String? _emailValidator(String? v) {
    if (v == null || v.trim().isEmpty) return 'Required';
    if (!v.contains('@')) return 'Invalid email';
    return null;
  }

  void _save() {
    if (!_formKey.currentState!.validate()) return;

    final fullName =
        '${_firstName.text.trim()} ${_surname.text.trim()}'.trim();

    currentUserFirstNameNotifier.value = _firstName.text.trim();
    currentUserLastNameNotifier.value = _surname.text.trim();
    currentUserEmailNotifier.value = _email.text.trim();
    currentUserNameNotifier.value =
        fullName.isEmpty ? 'Welcome To\nDRIPPY' : fullName;

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        backgroundColor: DrippyColors.midnightBlack,
        content: Text(
          'Account details updated',
          style: TextStyle(color: DrippyColors.textOnDark),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    _syncFromUserState();

    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      body: SafeArea(
        child: Column(
          children: [
            Builder(
              builder: (context) => DrippyHeader(
                showBack: true,
                showMenu: true,
                title: 'ACCOUNT DETAILS',
                onMenuTap: () => Scaffold.of(context).openDrawer(),
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(10, 22, 10, 24),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'MY PERSONAL INFORMATION',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          letterSpacing: 0.5,
                          color: DrippyColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 28),
                      Row(
                        children: [
                          Expanded(
                            child: TextFormField(
                              controller: _firstName,
                              decoration: _input('First Name'),
                              validator: _required,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: TextFormField(
                              controller: _surname,
                              decoration: _input('Surname'),
                              validator: _required,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 24),
                      TextFormField(
                        controller: _email,
                        decoration: _input('Email'),
                        validator: _emailValidator,
                        keyboardType: TextInputType.emailAddress,
                      ),
                      const SizedBox(height: 24),
                      TextFormField(
                        controller: _phone,
                        readOnly: true,
                        decoration: _input(
                          'Mobile Number',
                          suffix: IconButton(
                            icon: const Icon(
                              Icons.sync,
                              color: DrippyColors.textPrimary,
                            ),
                            onPressed: () {
                              Navigator.pushNamed(
                                context,
                                ChangeMobileNumberScreen.route,
                              );
                            },
                          ),
                        ),
                      ),
                      const SizedBox(height: 48),
                      SizedBox(
                        width: double.infinity,
                        height: 48,
                        child: FilledButton(
                          onPressed: _save,
                          style: FilledButton.styleFrom(
                            backgroundColor: DrippyColors.buttonPrimary,
                            foregroundColor: DrippyColors.buttonPrimaryText,
                            shape: const RoundedRectangleBorder(
                              borderRadius: BorderRadius.zero,
                            ),
                          ),
                          child: const Text(
                            'SAVE',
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