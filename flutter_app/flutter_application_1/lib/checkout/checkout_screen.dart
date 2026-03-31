import 'package:flutter/material.dart';
import '../app_state.dart';
import '../app_theme.dart';
import '../cart/cart_controller.dart';
import '../screens/address_info_screen.dart';
import '../screens/orders_screen.dart';
import '../widgets/drippy_image.dart';

class CheckoutScreen extends StatefulWidget {
  static const route = '/checkout';
  final CartController cart;

  const CheckoutScreen({super.key, required this.cart});

  @override
  State<CheckoutScreen> createState() => _CheckoutScreenState();
}

enum PaymentMethod { cod, visa }

class _CheckoutScreenState extends State<CheckoutScreen> {
  final _form = GlobalKey<FormState>();

  final _firstName = TextEditingController();
  final _lastName = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  final _postalCode = TextEditingController();
  final _address = TextEditingController();
  final _streetNumber = TextEditingController();
  final _apartmentNumber = TextEditingController();
  final _notes = TextEditingController();
  final _promo = TextEditingController();

  PaymentMethod _method = PaymentMethod.cod;
  String _selectedGovernorate = egyptGovernorates.first;
  bool _saveAsMain = true;
  bool _loadingAddresses = true;

  @override
  void initState() {
    super.initState();
    _initializeCheckout();
  }

  Future<void> _initializeCheckout() async {
    await loadShippingAddresses();
    if (!mounted) return;
    _syncFromSelectedAddress();
    setState(() {
      _loadingAddresses = false;
    });
  }

  void _syncFromSelectedAddress() {
    final selected = getSelectedShippingAddress();
    if (selected == null) return;

    _firstName.text = (selected['first_name'] ?? '').toString();
    _lastName.text = (selected['last_name'] ?? '').toString();
    _email.text = (selected['email'] ?? '').toString();
    _phone.text = (selected['phone'] ?? '').toString();
    _postalCode.text = (selected['postal_code'] ?? '').toString();
    _address.text = (selected['address'] ?? '').toString();
    _streetNumber.text = (selected['street_number'] ?? '').toString();
    _apartmentNumber.text = (selected['apartment_number'] ?? '').toString();

    final gov = (selected['governorate'] ?? '').toString();
    if (egyptGovernorates.contains(gov)) {
      _selectedGovernorate = gov;
    }
  }

  InputDecoration _input(String label) {
    return InputDecoration(
      labelText: label,
      border: const UnderlineInputBorder(),
      focusedBorder: const UnderlineInputBorder(
        borderSide: BorderSide(
          color: DrippyColors.midnightBlack,
          width: 1.2,
        ),
      ),
    );
  }

  String? _required(String? v) {
    if (v == null || v.trim().isEmpty) return 'Required';
    return null;
  }

  String? _phoneEG(String? v) {
    if (v == null || v.trim().isEmpty) return 'Required';
    final s = v.trim();
    if (!RegExp(r'^\d+$').hasMatch(s)) return 'Invalid phone number';
    if (s.length != 11) return 'Phone must be 11 digits';
    if (!s.startsWith('01')) return 'Phone must start with 01';
    return null;
  }

  String _buildFullName() {
    return '${_firstName.text.trim()} ${_lastName.text.trim()}'.trim();
  }

  String _buildDeliveryAddress() {
    final parts = <String>[
      if (_streetNumber.text.trim().isNotEmpty)
        'Street ${_streetNumber.text.trim()}',
      if (_address.text.trim().isNotEmpty) _address.text.trim(),
      if (_apartmentNumber.text.trim().isNotEmpty)
        'Apt ${_apartmentNumber.text.trim()}',
      _selectedGovernorate,
      'Egypt',
    ];
    return parts.join(', ');
  }

  Future<bool> _saveCurrentAddressAsMainIfNeeded() async {
    if (!_saveAsMain) return true;

    final body = {
      'first_name': _firstName.text.trim(),
      'last_name': _lastName.text.trim(),
      'email': _email.text.trim(),
      'phone': _phone.text.trim(),
      'country': 'Egypt',
      'governorate': _selectedGovernorate,
      'postal_code': _postalCode.text.trim(),
      'address': _address.text.trim(),
      'street_number': _streetNumber.text.trim(),
      'apartment_number': _apartmentNumber.text.trim(),
    };

    final selected = getSelectedShippingAddress();

    bool ok;
    if (selected != null && selected['id'] != null) {
      ok = await updateShippingAddress(selected['id'] as int, body);
    } else {
      ok = await createShippingAddress(body);
    }

    if (ok) {
      _syncFromSelectedAddress();
    }

    return ok;
  }

  Future<void> _placeOrder() async {
    if (widget.cart.items.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Your cart is empty')),
      );
      return;
    }

    if (!_form.currentState!.validate()) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please complete all required fields')),
      );
      return;
    }

    if (_method == PaymentMethod.visa) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Payment gateway will be connected before launch'),
        ),
      );
      return;
    }

    final savedAddress = await _saveCurrentAddressAsMainIfNeeded();
    if (!savedAddress) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Failed to save shipping address'),
        ),
      );
      return;
    }

    final subtotal = widget.cart.subtotal;
    final delivery = widget.cart.items.isEmpty ? 0.0 : 50.0;
    const discount = 0.0;
    final total = subtotal + delivery - discount;

    final payload = {
      "user_id": null,
      "full_name": _buildFullName(),
      "email": _email.text.trim(),
      "phone": _phone.text.trim(),
      "city": _selectedGovernorate,
      "country": "Egypt",
      "postal_code": _postalCode.text.trim(),
      "street_number": _streetNumber.text.trim(),
      "apartment_number": _apartmentNumber.text.trim(),
      "delivery_address": _buildDeliveryAddress(),
      "notes": _notes.text.trim(),
      "payment_method": "Cash On Delivery",
      "subtotal": subtotal,
      "shipment": delivery,
      "discount": discount,
      "grand_total": total,
      "items": widget.cart.items
          .map((e) => {
                "product_id": e.product.id,
                "name": e.product.name,
                "price": e.product.basePrice,
                "qty": e.qty,
                "image": e.product.imageUrl ?? 'assets/banner1.png',
                "color": e.selectedColor,
                "size": e.selectedSize,
              })
          .toList(),
    };

    final res = await ordersService.create(payload);

    if (!mounted) return;

    if (res['success'] == true) {
      widget.cart.clear();

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Order placed successfully')),
      );

      Navigator.pushReplacementNamed(context, OrdersScreen.route);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text((res['message'] ?? 'Failed to place order').toString()),
        ),
      );
    }
  }

  @override
  void dispose() {
    _firstName.dispose();
    _lastName.dispose();
    _email.dispose();
    _phone.dispose();
    _postalCode.dispose();
    _address.dispose();
    _streetNumber.dispose();
    _apartmentNumber.dispose();
    _notes.dispose();
    _promo.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final items = widget.cart.items;
    final subtotal = widget.cart.subtotal;
    final delivery = items.isEmpty ? 0.0 : 50.0;
    final total = subtotal + delivery;
    final selectedAddress = getSelectedShippingAddress();

    return Scaffold(
      backgroundColor: DrippyColors.pageBackground,
      appBar: AppBar(
        title: const Text('Checkout'),
        backgroundColor: DrippyColors.headerBackground,
        foregroundColor: DrippyColors.textPrimary,
        elevation: 0,
        scrolledUnderElevation: 0,
        surfaceTintColor: DrippyColors.headerBackground,
        shadowColor: Colors.transparent,
      ),
      body: _loadingAddresses
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (selectedAddress != null) ...[
                    Row(
                      children: [
                        const Text(
                          'My Address',
                          style: TextStyle(
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.3,
                          ),
                        ),
                        const Spacer(),
                        TextButton(
                          onPressed: () async {
                            await Navigator.pushNamed(
                              context,
                              AddressInfoScreen.route,
                            );
                            if (!mounted) return;
                            await loadShippingAddresses();
                            if (!mounted) return;
                            setState(() {
                              _syncFromSelectedAddress();
                            });
                          },
                          child: const Text('Change'),
                        ),
                      ],
                    ),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        border: Border.all(color: DrippyColors.borderSoft),
                        color: DrippyColors.cardBackground,
                      ),
                      child: Text(
                        _buildDeliveryAddress(),
                        style: const TextStyle(
                          color: DrippyColors.textPrimary,
                        ),
                      ),
                    ),
                    const SizedBox(height: 20),
                  ],
                  const Text(
                    'Personal Information',
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      letterSpacing: 0.3,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Form(
                    key: _form,
                    child: Column(
                      children: [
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
                                controller: _lastName,
                                decoration: _input('Last Name'),
                                validator: _required,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),
                        TextFormField(
                          controller: _email,
                          keyboardType: TextInputType.emailAddress,
                          decoration: _input('Email'),
                          validator: _required,
                        ),
                        const SizedBox(height: 16),
                        TextFormField(
                          controller: _phone,
                          decoration: _input('Mobile Number'),
                          keyboardType: TextInputType.phone,
                          validator: _phoneEG,
                        ),
                        const SizedBox(height: 20),
                        const Align(
                          alignment: Alignment.centerLeft,
                          child: Text(
                            'Address',
                            style: TextStyle(
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.3,
                            ),
                          ),
                        ),
                        const SizedBox(height: 8),
                        TextFormField(
                          initialValue: 'Egypt',
                          readOnly: true,
                          decoration: _input('Country / Region'),
                        ),
                        const SizedBox(height: 16),
                        DropdownButtonFormField<String>(
                          initialValue: _selectedGovernorate,
                          decoration: _input('Governorate'),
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
                            setState(() => _selectedGovernorate = value);
                          },
                        ),
                        const SizedBox(height: 16),
                        TextFormField(
                          controller: _postalCode,
                          decoration: _input('Postal Code (optional)'),
                          keyboardType: TextInputType.number,
                        ),
                        const SizedBox(height: 16),
                        TextFormField(
                          controller: _address,
                          decoration: _input('Address'),
                          validator: _required,
                        ),
                        const SizedBox(height: 16),
                        TextFormField(
                          controller: _streetNumber,
                          decoration: _input('Street Number'),
                          validator: _required,
                        ),
                        const SizedBox(height: 16),
                        TextFormField(
                          controller: _apartmentNumber,
                          decoration: _input('Apartment Number'),
                        ),
                        const SizedBox(height: 16),
                        TextFormField(
                          controller: _notes,
                          decoration: _input('Notes (optional)'),
                          minLines: 1,
                          maxLines: 3,
                        ),
                        const SizedBox(height: 10),
                        CheckboxListTile(
                          value: _saveAsMain,
                          onChanged: (value) {
                            setState(() => _saveAsMain = value ?? true);
                          },
                          contentPadding: EdgeInsets.zero,
                          title: const Text('Save as default address'),
                          controlAffinity: ListTileControlAffinity.leading,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 20),
                  const Text(
                    'Payment Information',
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      letterSpacing: 0.3,
                    ),
                  ),
                  const SizedBox(height: 10),
                  _paymentTile(
                    title: 'Cash on Delivery',
                    subtitle: 'Pay when your order arrives',
                    method: PaymentMethod.cod,
                    leading: const Icon(Icons.local_shipping_outlined),
                    onTap: () => setState(() => _method = PaymentMethod.cod),
                  ),
                  const SizedBox(height: 10),
                  _paymentTile(
                    title: 'Credit Card',
                    subtitle: 'You will continue to the payment gateway',
                    method: PaymentMethod.visa,
                    leading: const Icon(Icons.credit_card_outlined),
                    onTap: () => setState(() => _method = PaymentMethod.visa),
                  ),
                  const SizedBox(height: 20),
                  const Text(
                    'Discount Code',
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      letterSpacing: 0.3,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _promo,
                          decoration: _input('Enter code'),
                        ),
                      ),
                      const SizedBox(width: 12),
                      SizedBox(
                        height: 44,
                        child: OutlinedButton(
                          onPressed: () {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text(
                                  'Discount code will be connected later',
                                ),
                              ),
                            );
                          },
                          style: OutlinedButton.styleFrom(
                            side: const BorderSide(
                              color: DrippyColors.midnightBlack,
                            ),
                          ),
                          child: const Text(
                            'Apply',
                            style: TextStyle(
                              color: DrippyColors.textPrimary,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 22),
                  const Text(
                    'Order Summary',
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      letterSpacing: 0.3,
                    ),
                  ),
                  const SizedBox(height: 10),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      border: Border.all(color: DrippyColors.borderSoft),
                      color: DrippyColors.cardBackground,
                    ),
                    child: Column(
                      children: [
                        for (final it in items) ...[
                          Row(
                            children: [
                              ClipRRect(
                                borderRadius: BorderRadius.circular(8),
                                child: SizedBox(
                                  width: 44,
                                  height: 44,
                                  child: drippyImage(
                                    it.product.imageUrl ?? 'assets/banner1.png',
                                    fit: BoxFit.cover,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Text(
                                  it.product.name,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w600,
                                    color: DrippyColors.textPrimary,
                                  ),
                                ),
                              ),
                              Text(
                                'x${it.qty}',
                                style: const TextStyle(
                                  color: DrippyColors.textPrimary,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 10),
                        ],
                        const Divider(),
                        _summaryRow(
                          'Subtotal',
                          '${subtotal.toStringAsFixed(2)} EGP',
                        ),
                        const SizedBox(height: 6),
                        _summaryRow(
                          'Delivery',
                          '${delivery.toStringAsFixed(2)} EGP',
                        ),
                        const SizedBox(height: 6),
                        _summaryRow(
                          'Total',
                          '${total.toStringAsFixed(2)} EGP',
                          isTotal: true,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    height: 48,
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: _placeOrder,
                      style: FilledButton.styleFrom(
                        backgroundColor: DrippyColors.buttonPrimary,
                        foregroundColor: DrippyColors.buttonPrimaryText,
                        shape: const RoundedRectangleBorder(
                          borderRadius: BorderRadius.zero,
                        ),
                      ),
                      child: Text(
                        _method == PaymentMethod.cod
                            ? 'PLACE ORDER'
                            : 'PAY NOW',
                      ),
                    ),
                  ),
                ],
              ),
            ),
    );
  }

  Widget _paymentTile({
    required String title,
    required String subtitle,
    required PaymentMethod method,
    required Widget leading,
    required VoidCallback onTap,
  }) {
    final selected = _method == method;

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: DrippyColors.cardBackground,
            border: Border.all(
              color: selected
                  ? DrippyColors.midnightBlack
                  : DrippyColors.borderSoft,
            ),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Row(
            children: [
              leading,
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: const TextStyle(
                        fontWeight: FontWeight.w700,
                        color: DrippyColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      subtitle,
                      style: const TextStyle(
                        color: DrippyColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              Icon(
                selected
                    ? Icons.radio_button_checked
                    : Icons.radio_button_off,
                color: selected
                    ? DrippyColors.midnightBlack
                    : DrippyColors.deepSlateGray,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _summaryRow(String label, String value, {bool isTotal = false}) {
    return Row(
      children: [
        Text(
          label,
          style: TextStyle(
            color: DrippyColors.textPrimary,
            fontWeight: isTotal ? FontWeight.w800 : FontWeight.w600,
          ),
        ),
        const Spacer(),
        Text(
          value,
          style: TextStyle(
            color: DrippyColors.textPrimary,
            fontWeight: isTotal ? FontWeight.w800 : FontWeight.w600,
          ),
        ),
      ],
    );
  }
}