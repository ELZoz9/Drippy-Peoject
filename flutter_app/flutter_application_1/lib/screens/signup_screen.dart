import 'package:country_picker/country_picker.dart';
import 'package:flutter/material.dart';
import 'package:intl_phone_field/countries.dart' as phone_countries;

import '../app_state.dart';
import '../app_theme.dart';
import '../utils/validators.dart';
import 'complete_vfr_screen.dart';
import 'login_screen.dart';

class SignUpScreen extends StatefulWidget {
  static const route = '/signup';

  const SignUpScreen({super.key});

  @override
  State<SignUpScreen> createState() => _SignUpScreenState();
}

class _SignUpScreenState extends State<SignUpScreen> {
  final _form = GlobalKey<FormState>();

  final _first = TextEditingController();
  final _last = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  final _pass1 = TextEditingController();
  final _pass2 = TextEditingController();

  bool _obscure1 = true;
  bool _obscure2 = true;
  bool _agree = true;

  bool _loading = false;
  String? _error;

  String _gender = 'prefer_not_to_say';
  Country _selectedCountry = Country(
    phoneCode: '20',
    countryCode: 'EG',
    e164Sc: 0,
    geographic: true,
    level: 1,
    name: 'Egypt',
    example: '1001234567',
    displayName: 'Egypt',
    displayNameNoCountryCode: 'Egypt',
    e164Key: '20-EG-0',
  );

  String _phoneCountryCode = '+20';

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
  void initState() {
    super.initState();

    final egyptPhone = phone_countries.countries.firstWhere(
      (c) => c.code == 'EG',
      orElse: () => phone_countries.countries.first,
    );

    _phoneCountryCode = '+${egyptPhone.dialCode}';
  }

  @override
  void dispose() {
    _first.dispose();
    _last.dispose();
    _email.dispose();
    _phone.dispose();
    _pass1.dispose();
    _pass2.dispose();
    super.dispose();
  }

  void _pickCountry() {
    showCountryPicker(
      context: context,
      showPhoneCode: false,
      countryListTheme: CountryListThemeData(
        borderRadius: BorderRadius.circular(12),
        inputDecoration: const InputDecoration(
          hintText: 'Search country',
          prefixIcon: Icon(Icons.search),
          border: OutlineInputBorder(),
        ),
      ),
      onSelect: (country) {
        setState(() {
          _selectedCountry = country;

          final matchedPhoneCountry = phone_countries.countries.where(
            (c) => c.code == country.countryCode,
          );

          if (matchedPhoneCountry.isNotEmpty) {
            _phoneCountryCode = '+${matchedPhoneCountry.first.dialCode}';
          }
        });
      },
    );
  }

  String? _phoneValidator(String? value) {
    if (value == null || value.trim().isEmpty) {
      return 'Required';
    }

    final clean = value.replaceAll(RegExp(r'[^0-9]'), '');
    if (clean.length < 7) {
      return 'Invalid phone number';
    }

    return null;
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
                      'SIGNUP',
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
                  'CREATE YOUR ACCOUNT',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: DrippyColors.textPrimary,
                      ),
                ),
                const SizedBox(height: 6),
                Text(
                  'Create your account to have access to a personalized experience',
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: DrippyColors.textSecondary,
                      ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Text(
                      'Already have an account? ',
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            color: DrippyColors.textPrimary,
                          ),
                    ),
                    TextButton(
                      onPressed: () => Navigator.pushReplacementNamed(
                        context,
                        LoginScreen.route,
                      ),
                      child: const Text(
                        'Log in Here',
                        style: TextStyle(color: DrippyColors.mutedAshBlue),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Form(
                  key: _form,
                  child: Column(
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: TextFormField(
                              controller: _first,
                              decoration: _underlineInput('First Name'),
                              validator: Validators.requiredField,
                            ),
                          ),
                          const SizedBox(width: 16),
                          Expanded(
                            child: TextFormField(
                              controller: _last,
                              decoration: _underlineInput('Surname'),
                              validator: Validators.requiredField,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 20),
                      TextFormField(
                        controller: _email,
                        decoration: _underlineInput('Email'),
                        validator: Validators.email,
                      ),
                      const SizedBox(height: 20),
                      InkWell(
                        onTap: _pickCountry,
                        child: InputDecorator(
                          decoration: _underlineInput('Country'),
                          child: Row(
                            children: [
                              Text(
                                '${_selectedCountry.flagEmoji} ${_selectedCountry.name}',
                                style: const TextStyle(
                                  fontSize: 16,
                                  color: DrippyColors.textPrimary,
                                ),
                              ),
                              const Spacer(),
                              const Icon(
                                Icons.keyboard_arrow_down,
                                color: DrippyColors.textPrimary,
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 20),
                      DropdownButtonFormField<String>(
                        initialValue: _gender,
                        decoration: _underlineInput('Gender'),
                        dropdownColor: DrippyColors.cardBackground,
                        items: const [
                          DropdownMenuItem(
                            value: 'male',
                            child: Text('Male'),
                          ),
                          DropdownMenuItem(
                            value: 'female',
                            child: Text('Female'),
                          ),
                          DropdownMenuItem(
                            value: 'prefer_not_to_say',
                            child: Text('Prefer not to say'),
                          ),
                        ],
                        onChanged: (value) {
                          if (value == null) return;
                          setState(() => _gender = value);
                        },
                      ),
                      const SizedBox(height: 20),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          InkWell(
                            onTap: _pickCountry,
                            child: Container(
                              padding: const EdgeInsets.only(bottom: 12),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Text(
                                    _selectedCountry.flagEmoji,
                                    style: const TextStyle(fontSize: 18),
                                  ),
                                  const SizedBox(width: 6),
                                  Text(
                                    _phoneCountryCode,
                                    style: const TextStyle(
                                      fontSize: 16,
                                      color: DrippyColors.textPrimary,
                                    ),
                                  ),
                                  const SizedBox(width: 2),
                                  const Icon(
                                    Icons.keyboard_arrow_down,
                                    size: 18,
                                    color: DrippyColors.textPrimary,
                                  ),
                                ],
                              ),
                            ),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: TextFormField(
                              controller: _phone,
                              decoration: _underlineInput('Mobile Number'),
                              keyboardType: TextInputType.phone,
                              validator: _phoneValidator,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 20),
                      TextFormField(
                        controller: _pass1,
                        decoration: _underlineInput(
                          'Password',
                          suffix: IconButton(
                            icon: Icon(
                              _obscure1
                                  ? Icons.visibility_outlined
                                  : Icons.visibility_off_outlined,
                              color: DrippyColors.deepSlateGray,
                            ),
                            onPressed: () =>
                                setState(() => _obscure1 = !_obscure1),
                          ),
                        ),
                        obscureText: _obscure1,
                        validator: Validators.password,
                      ),
                      const SizedBox(height: 20),
                      TextFormField(
                        controller: _pass2,
                        decoration: _underlineInput(
                          'Confirm Password',
                          suffix: IconButton(
                            icon: Icon(
                              _obscure2
                                  ? Icons.visibility_outlined
                                  : Icons.visibility_off_outlined,
                              color: DrippyColors.deepSlateGray,
                            ),
                            onPressed: () =>
                                setState(() => _obscure2 = !_obscure2),
                          ),
                        ),
                        obscureText: _obscure2,
                        validator: (v) =>
                            Validators.confirmPassword(v, _pass1.text),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Checkbox(
                      value: _agree,
                      onChanged: (v) => setState(() => _agree = v ?? false),
                    ),
                    const Expanded(
                      child: Text(
                        'I have read and understand The Terms and The Privacy Policy by clicking of the Sign Up button',
                        style: TextStyle(
                          color: DrippyColors.textPrimary,
                        ),
                      ),
                    ),
                  ],
                ),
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

                            if (!_agree) {
                              setState(() {
                                _error =
                                    'Please accept terms and privacy policy';
                              });
                              return;
                            }

                            if (_form.currentState!.validate()) {
                              setState(() => _loading = true);

                              final fullName =
                                  '${_first.text.trim()} ${_last.text.trim()}'
                                      .trim();

                              final backendGender = _gender == 'prefer_not_to_say'
                                  ? null
                                  : _gender;

                              final res = await authService.register(
                                name: fullName,
                                email: _email.text.trim(),
                                password: _pass1.text,
                                phone: _phone.text.trim(),
                                phoneCountryCode: _phoneCountryCode,
                                gender: backendGender,
                                countryCode: _selectedCountry.countryCode,
                                countryName: _selectedCountry.name,
                                role: 'user',
                              );

                              setState(() => _loading = false);

                             if (res['success'] == true) {
  isLoggedInNotifier.value = true;
  currentUserNameNotifier.value = fullName;
currentUserFirstNameNotifier.value = _first.text.trim();
currentUserLastNameNotifier.value = _last.text.trim();
currentUserEmailNotifier.value = _email.text.trim();
currentUserPhoneNotifier.value = _phone.text.trim();
currentUserGenderNotifier.value = _gender;
  setCurrentUserFromResponse(
    res['user'] is Map<String, dynamic>
        ? res['user'] as Map<String, dynamic>
        : {
            'full_name': fullName,
            'email': _email.text.trim(),
            'phone_number': _phone.text.trim(),
          },
  );

                                if (!mounted) return;
                                Navigator.pushReplacementNamed(
                                  context,
                                  CompleteVfrScreen.route,
                                );
                              } else {
                                setState(() {
                                  _error =
                                      (res['message'] ?? 'Signup failed')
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
                        : const Text('SIGN UP'),
                  ),
                ),
                const SizedBox(height: 16),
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