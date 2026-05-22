import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

import '../app_state.dart';
import '../app_theme.dart';
import '../models/country_option.dart';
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
  CountryOption _selectedCountry = const CountryOption(
    name: 'Egypt',
    code: 'EG',
    flag: '\u{1F1EA}\u{1F1EC}',
    dialCode: '+20',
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
  void dispose() {
    _first.dispose();
    _last.dispose();
    _email.dispose();
    _phone.dispose();
    _pass1.dispose();
    _pass2.dispose();
    super.dispose();
  }

  Future<List<CountryOption>> _fetchCountries() async {
    final uri = Uri.https(
      'restcountries.com',
      '/v3.1/all',
      {'fields': 'name,cca2,idd,flag'},
    );
    final response = await http.get(uri);

    if (response.statusCode != 200) {
      throw Exception('Countries request failed');
    }

    final decoded = jsonDecode(response.body);
    if (decoded is! List) {
      throw Exception('Invalid countries response');
    }

    final countries = decoded
        .whereType<Map>()
        .map((e) => CountryOption.fromJson(Map<String, dynamic>.from(e)))
        .where((country) => country.name.isNotEmpty && country.code.isNotEmpty)
        .toList()
      ..sort((a, b) => a.name.compareTo(b.name));

    return countries;
  }

  void _selectCountry(CountryOption country) {
    setState(() {
      _selectedCountry = country;
      _phoneCountryCode = country.dialCode;
    });
  }

  void _pickCountry() {
    Future<List<CountryOption>> countriesFuture = _fetchCountries();

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: DrippyColors.pageBackground,
      builder: (sheetContext) {
        return StatefulBuilder(
          builder: (context, setSheetState) {
            return SafeArea(
              child: SizedBox(
                height: MediaQuery.sizeOf(context).height * 0.72,
                child: Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.fromLTRB(18, 16, 8, 8),
                      child: Row(
                        children: [
                          const Expanded(
                            child: Text(
                              'SELECT COUNTRY',
                              style: TextStyle(
                                fontWeight: FontWeight.w800,
                                letterSpacing: 0.8,
                                color: DrippyColors.textPrimary,
                              ),
                            ),
                          ),
                          IconButton(
                            onPressed: () => Navigator.pop(sheetContext),
                            icon: const Icon(Icons.close),
                          ),
                        ],
                      ),
                    ),
                    const Divider(height: 1, color: DrippyColors.borderSoft),
                    Expanded(
                      child: FutureBuilder<List<CountryOption>>(
                        future: countriesFuture,
                        builder: (context, snapshot) {
                          if (snapshot.connectionState ==
                              ConnectionState.waiting) {
                            return const Center(
                              child: CircularProgressIndicator(),
                            );
                          }

                          if (snapshot.hasError) {
                            return Center(
                              child: Padding(
                                padding: const EdgeInsets.all(24),
                                child: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    const Icon(
                                      Icons.cloud_off_outlined,
                                      size: 34,
                                      color: DrippyColors.deepSlateGray,
                                    ),
                                    const SizedBox(height: 12),
                                    const Text(
                                      'Could not load countries.',
                                      style: TextStyle(
                                        fontWeight: FontWeight.w700,
                                        color: DrippyColors.textPrimary,
                                      ),
                                    ),
                                    const SizedBox(height: 6),
                                    const Text(
                                      'Check your internet connection and try again.',
                                      textAlign: TextAlign.center,
                                      style: TextStyle(
                                        color: DrippyColors.textSecondary,
                                      ),
                                    ),
                                    const SizedBox(height: 16),
                                    OutlinedButton(
                                      onPressed: () {
                                        setSheetState(() {
                                          countriesFuture = _fetchCountries();
                                        });
                                      },
                                      child: const Text('Retry'),
                                    ),
                                  ],
                                ),
                              ),
                            );
                          }

                          final countries = snapshot.data ?? [];
                          if (countries.isEmpty) {
                            return const Center(
                              child: Text(
                                'No countries found.',
                                style: TextStyle(
                                  color: DrippyColors.textPrimary,
                                ),
                              ),
                            );
                          }

                          return ListView.builder(
                            itemCount: countries.length,
                            itemBuilder: (context, index) {
                              final country = countries[index];
                              final selected =
                                  country.code == _selectedCountry.code;

                              return ListTile(
                                leading: Text(
                                  country.flag.isEmpty ? '-' : country.flag,
                                  style: const TextStyle(fontSize: 22),
                                ),
                                title: Text(
                                  country.name,
                                  style: const TextStyle(
                                    color: DrippyColors.textPrimary,
                                  ),
                                ),
                                subtitle: country.dialCode.isEmpty
                                    ? null
                                    : Text(country.dialCode),
                                trailing: selected
                                    ? const Icon(
                                        Icons.check,
                                        color: DrippyColors.textPrimary,
                                      )
                                    : null,
                                onTap: () {
                                  _selectCountry(country);
                                  Navigator.pop(sheetContext);
                                },
                              );
                            },
                          );
                        },
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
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
                                '${_selectedCountry.flag} ${_selectedCountry.name}',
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
                                    _selectedCountry.flag,
                                    style: const TextStyle(fontSize: 18),
                                  ),
                                  const SizedBox(width: 6),
                                  Text(
                                    _phoneCountryCode.isEmpty
                                        ? 'N/A'
                                        : _phoneCountryCode,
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
                                countryCode: _selectedCountry.code,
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
