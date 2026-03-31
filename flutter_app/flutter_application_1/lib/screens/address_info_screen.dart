import 'package:flutter/material.dart';
import '../app_state.dart';
import '../app_theme.dart';
import '../widgets/drippy_drawer.dart';
import '../widgets/drippy_header.dart';

class AddressInfoScreen extends StatefulWidget {
  static const route = '/address-info';

  const AddressInfoScreen({super.key});

  @override
  State<AddressInfoScreen> createState() => _AddressInfoScreenState();
}

class _AddressInfoScreenState extends State<AddressInfoScreen> {
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadAddresses();
  }

  Future<void> _loadAddresses() async {
    setState(() => _loading = true);
    await loadShippingAddresses();
    if (!mounted) return;
    setState(() => _loading = false);
  }

  Future<void> _openAddressSheet({Map<String, dynamic>? existing}) async {
    final result = await showModalBottomSheet<Map<String, dynamic>>(
      context: context,
      isScrollControlled: true,
      backgroundColor: DrippyColors.pageBackground,
      builder: (context) => _AddressFormSheet(existing: existing),
    );

    if (!mounted || result == null) return;

    bool success;

    if (existing != null) {
      success = await updateShippingAddress(existing['id'] as int, result);
    } else {
      success = await createShippingAddress(result);
    }

    if (!mounted) return;

    if (success) {
      setState(() {});
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            existing != null
                ? 'Address updated successfully'
                : 'Address added successfully',
          ),
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Failed to save address'),
        ),
      );
    }
  }

  String _addressTitle(Map<String, dynamic> address) {
    final title =
        '${address['first_name'] ?? ''} ${address['last_name'] ?? ''}'.trim();
    return title.isEmpty ? 'Address' : title;
  }

  String _addressSubtitle(Map<String, dynamic> address) {
    final governorate = (address['governorate'] ?? '').toString();
    final addressLine = (address['address'] ?? '').toString();
    final street = (address['street_number'] ?? '').toString();

    final parts = <String>[
      if (street.isNotEmpty) 'Street $street',
      if (addressLine.isNotEmpty) addressLine,
      if (governorate.isNotEmpty) governorate,
    ];

    return parts.join(', ');
  }

  @override
  Widget build(BuildContext context) {
    final addresses = shippingAddressesNotifier.value;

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
                title: 'MY ADDRESS INFORMATION',
                onMenuTap: () => Scaffold.of(context).openDrawer(),
              ),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 28, 20, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'MY ADDRESS',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.6,
                        color: DrippyColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 28),
                    Expanded(
                      child: _loading
                          ? const Center(child: CircularProgressIndicator())
                          : addresses.isEmpty
                              ? const Center(
                                  child: Text(
                                    'No addresses yet',
                                    style: TextStyle(
                                      fontSize: 15,
                                      color: DrippyColors.textPrimary,
                                    ),
                                  ),
                                )
                              : RefreshIndicator(
                                  onRefresh: _loadAddresses,
                                  child: ListView.separated(
                                    itemCount: addresses.length,
                                    separatorBuilder: (_, __) =>
                                        const SizedBox(height: 28),
                                    itemBuilder: (context, index) {
                                      final item = addresses[index];
                                      final isSelected =
                                          item['is_default'] == true;

                                      return Row(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.center,
                                        children: [
                                          GestureDetector(
                                            onTap: () async {
                                              final ok =
                                                  await markShippingAddressAsDefault(
                                                item['id'] as int,
                                              );

                                              if (!mounted) return;

                                              if (ok) {
                                                setState(() {});
                                              } else {
                                                ScaffoldMessenger.of(context)
                                                    .showSnackBar(
                                                  const SnackBar(
                                                    content: Text(
                                                      'Failed to change default address',
                                                    ),
                                                  ),
                                                );
                                              }
                                            },
                                            child: Icon(
                                              isSelected
                                                  ? Icons.check_circle
                                                  : Icons.radio_button_unchecked,
                                              color: DrippyColors.textPrimary,
                                              size: 24,
                                            ),
                                          ),
                                          const SizedBox(width: 14),
                                          Expanded(
                                            child: Column(
                                              crossAxisAlignment:
                                                  CrossAxisAlignment.start,
                                              children: [
                                                Text(
                                                  _addressTitle(item),
                                                  style: const TextStyle(
                                                    fontSize: 16,
                                                    fontWeight: FontWeight.w500,
                                                    color:
                                                        DrippyColors.textPrimary,
                                                  ),
                                                ),
                                                const SizedBox(height: 4),
                                                Text(
                                                  _addressSubtitle(item),
                                                  maxLines: 2,
                                                  overflow:
                                                      TextOverflow.ellipsis,
                                                  style: const TextStyle(
                                                    fontSize: 13,
                                                    color: DrippyColors
                                                        .textSecondary,
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ),
                                          IconButton(
                                            onPressed: () =>
                                                _openAddressSheet(existing: item),
                                            icon: const Icon(
                                              Icons.edit_outlined,
                                              color:
                                                  DrippyColors.textPrimary,
                                              size: 22,
                                            ),
                                          ),
                                          IconButton(
                                            onPressed: () async {
                                              final ok =
                                                  await removeShippingAddress(
                                                item['id'] as int,
                                              );

                                              if (!mounted) return;

                                              if (ok) {
                                                setState(() {});
                                                ScaffoldMessenger.of(context)
                                                    .showSnackBar(
                                                  const SnackBar(
                                                    content: Text(
                                                      'Address deleted',
                                                    ),
                                                  ),
                                                );
                                              } else {
                                                ScaffoldMessenger.of(context)
                                                    .showSnackBar(
                                                  const SnackBar(
                                                    content: Text(
                                                      'Failed to delete address',
                                                    ),
                                                  ),
                                                );
                                              }
                                            },
                                            icon: const Icon(
                                              Icons.delete_outline,
                                              color:
                                                  DrippyColors.textPrimary,
                                              size: 22,
                                            ),
                                          ),
                                        ],
                                      );
                                    },
                                  ),
                                ),
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      width: double.infinity,
                      height: 52,
                      child: FilledButton(
                        onPressed: () => _openAddressSheet(),
                        style: FilledButton.styleFrom(
                          backgroundColor: DrippyColors.buttonPrimary,
                          foregroundColor:
                              DrippyColors.buttonPrimaryText,
                          shape: const RoundedRectangleBorder(
                            borderRadius: BorderRadius.zero,
                          ),
                        ),
                        child: const Text(
                          'ADD ADDRESS',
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

class _AddressFormSheet extends StatefulWidget {
  final Map<String, dynamic>? existing;

  const _AddressFormSheet({this.existing});

  @override
  State<_AddressFormSheet> createState() => _AddressFormSheetState();
}

class _AddressFormSheetState extends State<_AddressFormSheet> {
  late final bool isEditing;
  late final GlobalKey<FormState> formKey;

  late final TextEditingController firstName;
  late final TextEditingController lastName;
  late final TextEditingController email;
  late final TextEditingController phone;
  late final TextEditingController postalCode;
  late final TextEditingController address;
  late final TextEditingController streetNumber;
  late final TextEditingController apartmentNumber;

  late String selectedGovernorate;

  @override
  void initState() {
    super.initState();
    isEditing = widget.existing != null;
    formKey = GlobalKey<FormState>();

    firstName = TextEditingController(
      text: isEditing
          ? (widget.existing!['first_name'] ?? '').toString()
          : currentUserFirstNameNotifier.value,
    );
    lastName = TextEditingController(
      text: isEditing
          ? (widget.existing!['last_name'] ?? '').toString()
          : currentUserLastNameNotifier.value,
    );
    email = TextEditingController(
      text: isEditing
          ? (widget.existing!['email'] ?? '').toString()
          : currentUserEmailNotifier.value,
    );
    phone = TextEditingController(
      text: isEditing
          ? (widget.existing!['phone'] ?? '').toString()
          : currentUserPhoneNotifier.value,
    );
    postalCode = TextEditingController(
      text: (widget.existing?['postal_code'] ?? '').toString(),
    );
    address = TextEditingController(
      text: (widget.existing?['address'] ?? '').toString(),
    );
    streetNumber = TextEditingController(
      text: (widget.existing?['street_number'] ?? '').toString(),
    );
    apartmentNumber = TextEditingController(
      text: (widget.existing?['apartment_number'] ?? '').toString(),
    );

    selectedGovernorate =
        (widget.existing?['governorate'] ?? egyptGovernorates.first)
            .toString();
  }

  @override
  void dispose() {
    firstName.dispose();
    lastName.dispose();
    email.dispose();
    phone.dispose();
    postalCode.dispose();
    address.dispose();
    streetNumber.dispose();
    apartmentNumber.dispose();
    super.dispose();
  }

  void _submit() {
    if (!formKey.currentState!.validate()) return;

    Navigator.pop(context, {
      'first_name': firstName.text.trim(),
      'last_name': lastName.text.trim(),
      'email': email.text.trim(),
      'phone': phone.text.trim(),
      'country': 'Egypt',
      'governorate': selectedGovernorate,
      'postal_code': postalCode.text.trim(),
      'address': address.text.trim(),
      'street_number': streetNumber.text.trim(),
      'apartment_number': apartmentNumber.text.trim(),
    });
  }

  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.viewInsetsOf(context).bottom;

    return SafeArea(
      child: SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(16, 16, 16, 20 + bottom),
        child: Form(
          key: formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                isEditing ? 'EDIT ADDRESS' : 'ADD ADDRESS',
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w700,
                  color: DrippyColors.textPrimary,
                ),
              ),
              const SizedBox(height: 18),
              Row(
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: firstName,
                      decoration:
                          const InputDecoration(labelText: 'First Name'),
                      validator: (v) =>
                          v == null || v.trim().isEmpty ? 'Required' : null,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: TextFormField(
                      controller: lastName,
                      decoration:
                          const InputDecoration(labelText: 'Last Name'),
                      validator: (v) =>
                          v == null || v.trim().isEmpty ? 'Required' : null,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: email,
                keyboardType: TextInputType.emailAddress,
                decoration: const InputDecoration(labelText: 'Email'),
                validator: (v) {
                  if (v == null || v.trim().isEmpty) return 'Required';
                  if (!v.contains('@')) return 'Invalid email';
                  return null;
                },
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: phone,
                keyboardType: TextInputType.phone,
                decoration:
                    const InputDecoration(labelText: 'Mobile Number'),
                validator: (v) {
                  if (v == null || v.trim().isEmpty) return 'Required';
                  final s = v.trim();
                  if (!RegExp(r'^\d+$').hasMatch(s)) {
                    return 'Invalid phone number';
                  }
                  if (s.length != 11) return 'Phone must be 11 digits';
                  if (!s.startsWith('01')) {
                    return 'Phone must start with 01';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 14),
              TextFormField(
                initialValue: 'Egypt',
                readOnly: true,
                decoration:
                    const InputDecoration(labelText: 'Country / Region'),
              ),
              const SizedBox(height: 14),
              DropdownButtonFormField<String>(
                initialValue: selectedGovernorate,
                decoration:
                    const InputDecoration(labelText: 'Governorate'),
                items: egyptGovernorates
                    .map(
                      (g) => DropdownMenuItem(
                        value: g,
                        child: Text(g),
                      ),
                    )
                    .toList(),
                onChanged: (value) {
                  if (value == null) return;
                  setState(() => selectedGovernorate = value);
                },
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: postalCode,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(
                  labelText: 'Postal Code (optional)',
                ),
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: address,
                decoration: const InputDecoration(labelText: 'Address'),
                validator: (v) =>
                    v == null || v.trim().isEmpty ? 'Required' : null,
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: streetNumber,
                decoration:
                    const InputDecoration(labelText: 'Street Number'),
                validator: (v) =>
                    v == null || v.trim().isEmpty ? 'Required' : null,
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: apartmentNumber,
                decoration:
                    const InputDecoration(labelText: 'Apartment Number'),
              ),
              const SizedBox(height: 24),
              SizedBox(
                width: double.infinity,
                height: 48,
                child: FilledButton(
                  onPressed: _submit,
                  style: FilledButton.styleFrom(
                    backgroundColor: DrippyColors.buttonPrimary,
                    foregroundColor:
                        DrippyColors.buttonPrimaryText,
                    shape: const RoundedRectangleBorder(
                      borderRadius: BorderRadius.zero,
                    ),
                  ),
                  child: Text(
                    isEditing ? 'UPDATE ADDRESS' : 'SAVE ADDRESS',
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}