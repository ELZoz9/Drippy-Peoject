import 'package:flutter/foundation.dart' hide Category;
import 'app_config.dart';
import 'services/api_client.dart';
import 'services/auth_service.dart';
import 'services/orders_service.dart';
import 'services/products_service.dart';
import 'services/categories_service.dart';
import 'services/home_banners_service.dart';
import 'services/home_collections_service.dart';
import 'cart/cart_controller.dart';
import 'models/product.dart';
import 'models/category.dart';
import 'models/home_banner.dart';
import 'models/home_collection.dart';
import 'services/seller_service.dart';
import 'services/address_service.dart';
import 'services/referrals_service.dart';
import 'services/user_service.dart';
import 'services/vfr_service.dart';
import 'services/wishlist_service.dart';
import 'package:shared_preferences/shared_preferences.dart';

final ordersService = OrdersService();
final api = ApiClient(baseUrl: AppConfig.baseUrl);
final authService = AuthService(api);
final wishlistService = WishlistService(api);
final productsService = ProductsService(api);
final sellerService = SellerService(api);
final addressService = AddressService(api);
final categoriesService = CategoriesService(api);
final homeBannersService = HomeBannersService(api);
final homeCollectionsService = HomeCollectionsService(api);
final referralsService = ReferralsService(api);
final userService = UserService(api);
final vfrService = VfrService(api);
final cart = CartController();

final ValueNotifier<bool> isLoggedInNotifier = ValueNotifier<bool>(false);
final ValueNotifier<String> currentUserNameNotifier =
    ValueNotifier<String>('Welcome To\nDRIPPY');

final ValueNotifier<String> currentUserEmailNotifier =
    ValueNotifier<String>('');

final ValueNotifier<String> currentUserPhoneNotifier =
    ValueNotifier<String>('');

final ValueNotifier<String> currentUserFirstNameNotifier =
    ValueNotifier<String>('');

final ValueNotifier<String> currentUserLastNameNotifier =
    ValueNotifier<String>('');

final ValueNotifier<String> currentUserGenderNotifier =
    ValueNotifier<String>('prefer_not_to_say');

final ValueNotifier<List<Map<String, dynamic>>> localOrdersNotifier =
    ValueNotifier<List<Map<String, dynamic>>>([]);

final ValueNotifier<List<Product>> wishlistNotifier =
    ValueNotifier<List<Product>>([]);

/// =========================
/// MY FIT / VFR STATE
/// =========================

final ValueNotifier<String> currentUserFacePhotoNotifier =
    ValueNotifier<String>('');

final ValueNotifier<String> currentUserBodyPhotoNotifier =
    ValueNotifier<String>('');

final ValueNotifier<String> currentUserProcessedBodyPhotoNotifier =
    ValueNotifier<String>('');

final ValueNotifier<String> currentUserHeightNotifier =
    ValueNotifier<String>('');

final ValueNotifier<String> currentUserWeightNotifier =
    ValueNotifier<String>('');

final ValueNotifier<String> currentUserBodyTemplateNotifier =
    ValueNotifier<String>('average');

final ValueNotifier<String> currentUserUsualTopSizeNotifier =
    ValueNotifier<String>('');

final ValueNotifier<String> currentUserUsualBottomSizeNotifier =
    ValueNotifier<String>('');

final ValueNotifier<String> latestVfrResultImageUrlNotifier =
    ValueNotifier<String>('');

bool get hasCompletedMyFit {
  final hasBodyPhoto =
      currentUserProcessedBodyPhotoNotifier.value.trim().isNotEmpty ||
      currentUserBodyPhotoNotifier.value.trim().isNotEmpty;

  return hasBodyPhoto;
}

bool get hasBasicRecommendationProfile {
  final hasHeight = currentUserHeightNotifier.value.trim().isNotEmpty;
  final hasWeight = currentUserWeightNotifier.value.trim().isNotEmpty;
  return hasHeight && hasWeight;
}

Map<String, dynamic> getCurrentMyFitData() {
  return {
    'facePhoto': currentUserFacePhotoNotifier.value.trim(),
    'bodyPhoto': currentUserBodyPhotoNotifier.value.trim(),
    'processedBodyPhoto': currentUserProcessedBodyPhotoNotifier.value.trim(),
    'height': currentUserHeightNotifier.value.trim(),
    'weight': currentUserWeightNotifier.value.trim(),
    'template': currentUserBodyTemplateNotifier.value.trim(),
    'usualTopSize': currentUserUsualTopSizeNotifier.value.trim(),
    'usualBottomSize': currentUserUsualBottomSizeNotifier.value.trim(),
  };
}

Future<void> saveLatestVfrResultImageUrl(String url) async {
  latestVfrResultImageUrlNotifier.value = url.trim();

  final prefs = await SharedPreferences.getInstance();
  await prefs.setString(
    'latest_vfr_result_image_url',
    latestVfrResultImageUrlNotifier.value,
  );
}

Future<void> clearLatestVfrResultImageUrl() async {
  latestVfrResultImageUrlNotifier.value = '';

  final prefs = await SharedPreferences.getInstance();
  await prefs.remove('latest_vfr_result_image_url');
}

Future<void> saveCurrentMyFitData({
  String? facePhoto,
  String? bodyPhoto,
  String? processedBodyPhoto,
  String? height,
  String? weight,
  String? template,
  String? usualTopSize,
  String? usualBottomSize,
}) async {
  if (facePhoto != null) {
    currentUserFacePhotoNotifier.value = facePhoto.trim();
  }

  if (bodyPhoto != null) {
    currentUserBodyPhotoNotifier.value = bodyPhoto.trim();
  }

  if (processedBodyPhoto != null) {
    currentUserProcessedBodyPhotoNotifier.value = processedBodyPhoto.trim();
  }

  if (height != null) {
    currentUserHeightNotifier.value = height.trim();
  }

  if (weight != null) {
    currentUserWeightNotifier.value = weight.trim();
  }

  if (template != null && template.trim().isNotEmpty) {
    currentUserBodyTemplateNotifier.value = template.trim();
  }

  if (usualTopSize != null) {
    currentUserUsualTopSizeNotifier.value = usualTopSize.trim();
  }

  if (usualBottomSize != null) {
    currentUserUsualBottomSizeNotifier.value = usualBottomSize.trim();
  }

  final prefs = await SharedPreferences.getInstance();
  await prefs.setString(
    'myfit_face_photo',
    currentUserFacePhotoNotifier.value,
  );
  await prefs.setString(
    'myfit_body_photo',
    currentUserBodyPhotoNotifier.value,
  );
  await prefs.setString(
    'myfit_processed_body_photo',
    currentUserProcessedBodyPhotoNotifier.value,
  );
  await prefs.setString(
    'myfit_height',
    currentUserHeightNotifier.value,
  );
  await prefs.setString(
    'myfit_weight',
    currentUserWeightNotifier.value,
  );
  await prefs.setString(
    'myfit_template',
    currentUserBodyTemplateNotifier.value,
  );
  await prefs.setString(
    'myfit_usual_top_size',
    currentUserUsualTopSizeNotifier.value,
  );
  await prefs.setString(
    'myfit_usual_bottom_size',
    currentUserUsualBottomSizeNotifier.value,
  );
}

Future<void> loadSavedMyFitProfile() async {
  final prefs = await SharedPreferences.getInstance();

  currentUserFacePhotoNotifier.value =
      prefs.getString('myfit_face_photo') ?? '';

  currentUserBodyPhotoNotifier.value =
      prefs.getString('myfit_body_photo') ?? '';

  currentUserProcessedBodyPhotoNotifier.value =
      prefs.getString('myfit_processed_body_photo') ?? '';

  currentUserHeightNotifier.value =
      prefs.getString('myfit_height') ?? '';

  currentUserWeightNotifier.value =
      prefs.getString('myfit_weight') ?? '';

  currentUserBodyTemplateNotifier.value =
      prefs.getString('myfit_template') ?? 'average';

  currentUserUsualTopSizeNotifier.value =
      prefs.getString('myfit_usual_top_size') ?? '';

  currentUserUsualBottomSizeNotifier.value =
      prefs.getString('myfit_usual_bottom_size') ?? '';

  latestVfrResultImageUrlNotifier.value =
      prefs.getString('latest_vfr_result_image_url') ?? '';
}

Future<void> clearMyFitState() async {
  currentUserFacePhotoNotifier.value = '';
  currentUserBodyPhotoNotifier.value = '';
  currentUserProcessedBodyPhotoNotifier.value = '';
  currentUserHeightNotifier.value = '';
  currentUserWeightNotifier.value = '';
  currentUserBodyTemplateNotifier.value = 'average';
  currentUserUsualTopSizeNotifier.value = '';
  currentUserUsualBottomSizeNotifier.value = '';
  latestVfrResultImageUrlNotifier.value = '';

  final prefs = await SharedPreferences.getInstance();
  await prefs.remove('myfit_face_photo');
  await prefs.remove('myfit_body_photo');
  await prefs.remove('myfit_processed_body_photo');
  await prefs.remove('myfit_height');
  await prefs.remove('myfit_weight');
  await prefs.remove('myfit_template');
  await prefs.remove('myfit_usual_top_size');
  await prefs.remove('myfit_usual_bottom_size');
  await prefs.remove('latest_vfr_result_image_url');
}

/// =========================
/// WISHLIST
/// =========================

Future<void> loadWishlistFromBackend() async {
  print('LOAD WISHLIST => isLoggedIn: ${isLoggedInNotifier.value}');

  if (!isLoggedInNotifier.value) {
    wishlistNotifier.value = [];
    return;
  }

  try {
    final res = await wishlistService.list();
    print('LOAD WISHLIST RES => $res');

    if (res['success'] == true && res['products'] is List) {
      wishlistNotifier.value = (res['products'] as List)
          .whereType<Map>()
          .map((e) => Product.fromJson(Map<String, dynamic>.from(e)))
          .toList();
    } else {
      wishlistNotifier.value = [];
    }
  } catch (e) {
    print('LOAD WISHLIST ERROR => $e');
    wishlistNotifier.value = [];
  }
}

Future<Map<String, dynamic>> addProductToWishlist(Product product) async {
  print('ADD PRODUCT TO WISHLIST => productId: ${product.id}');
  print('ADD PRODUCT TO WISHLIST => isLoggedIn: ${isLoggedInNotifier.value}');

  if (!isLoggedInNotifier.value) {
    return {
      'success': false,
      'message': 'Please log in first',
    };
  }

  try {
    final res = await wishlistService.add(product.id);
    print('ADD PRODUCT TO WISHLIST RES => $res');

    if (res['success'] == true) {
      await loadWishlistFromBackend();
    }

    return res;
  } catch (e) {
    print('ADD PRODUCT TO WISHLIST ERROR => $e');
    return {
      'success': false,
      'message': 'Wishlist add failed',
    };
  }
}

Future<Map<String, dynamic>> removeProductFromWishlist(int productId) async {
  print('REMOVE PRODUCT FROM WISHLIST => productId: $productId');
  print(
    'REMOVE PRODUCT FROM WISHLIST => isLoggedIn: ${isLoggedInNotifier.value}',
  );

  if (!isLoggedInNotifier.value) {
    return {
      'success': false,
      'message': 'Please log in first',
    };
  }

  try {
    final res = await wishlistService.remove(productId);
    print('REMOVE PRODUCT FROM WISHLIST RES => $res');

    if (res['success'] == true) {
      await loadWishlistFromBackend();
    }

    return res;
  } catch (e) {
    print('REMOVE PRODUCT FROM WISHLIST ERROR => $e');
    return {
      'success': false,
      'message': 'Wishlist remove failed',
    };
  }
}

Future<Map<String, dynamic>> toggleWishlistProduct(Product product) async {
  final current = List<Product>.from(wishlistNotifier.value);
  final exists = current.any((item) => item.id == product.id);

  if (exists) {
    wishlistNotifier.value = current
        .where((item) => item.id != product.id)
        .toList();

    final res = await removeProductFromWishlist(product.id);

    if (res['success'] != true) {
      wishlistNotifier.value = current;
    }

    return res;
  } else {
    final updated = List<Product>.from(current)..add(product);
    wishlistNotifier.value = updated;

    final res = await addProductToWishlist(product);

    if (res['success'] != true) {
      wishlistNotifier.value = current;
    }

    return res;
  }
}

/// =========================
/// GENERAL APP STATE
/// =========================

final ValueNotifier<List<Product>> productCatalogNotifier =
    ValueNotifier<List<Product>>([]);

final ValueNotifier<List<Category>> categoryCatalogNotifier =
    ValueNotifier<List<Category>>([]);

final ValueNotifier<List<HomeBanner>> homeBannersNotifier =
    ValueNotifier<List<HomeBanner>>([]);

final ValueNotifier<List<HomeCollection>> homeCollectionsNotifier =
    ValueNotifier<List<HomeCollection>>([]);

final ValueNotifier<String> selectedDepartmentNotifier =
    ValueNotifier<String>('women');

final ValueNotifier<List<Map<String, dynamic>>> shippingAddressesNotifier =
    ValueNotifier<List<Map<String, dynamic>>>([]);

final ValueNotifier<String> currentLanguageNotifier =
    ValueNotifier<String>('en');

const List<String> egyptGovernorates = [
  'Cairo',
  'Giza',
  '6th of October',
  'Alexandria',
  'Dakahlia',
  'Red Sea',
  'Beheira',
  'Fayoum',
  'Gharbia',
  'Ismailia',
  'Menofia',
  'Minya',
  'Qalyubia',
  'New Valley',
  'Suez',
  'Aswan',
  'Assiut',
  'Beni Suef',
  'Port Said',
  'Damietta',
  'Sharkia',
  'South Sinai',
  'Kafr El Sheikh',
  'Matrouh',
  'Luxor',
  'Qena',
  'North Sinai',
  'Sohag',
];

Future<void> loadShippingAddresses() async {
  try {
    final res = await addressService.list();

    if (res['success'] == true && res['addresses'] is List) {
      shippingAddressesNotifier.value = (res['addresses'] as List)
          .whereType<Map>()
          .map((e) => Map<String, dynamic>.from(e))
          .toList();
    } else {
      shippingAddressesNotifier.value = [];
    }
  } catch (_) {
    shippingAddressesNotifier.value = [];
  }
}

Future<bool> createShippingAddress(Map<String, dynamic> address) async {
  try {
    final res = await addressService.create({
      ...address,
      'is_default': true,
    });

    if (res['success'] == true) {
      await loadShippingAddresses();
      return true;
    }

    return false;
  } catch (_) {
    return false;
  }
}

Future<bool> updateShippingAddress(
  int id,
  Map<String, dynamic> address,
) async {
  try {
    final res = await addressService.update(id, {
      ...address,
      'is_default': true,
    });

    if (res['success'] == true) {
      await loadShippingAddresses();
      return true;
    }

    return false;
  } catch (_) {
    return false;
  }
}

Future<bool> removeShippingAddress(int id) async {
  try {
    final res = await addressService.deleteAddress(id);

    if (res['success'] == true) {
      await loadShippingAddresses();
      return true;
    }

    return false;
  } catch (_) {
    return false;
  }
}

Future<bool> markShippingAddressAsDefault(int id) async {
  try {
    final res = await addressService.setDefault(id);

    if (res['success'] == true) {
      await loadShippingAddresses();
      return true;
    }

    return false;
  } catch (_) {
    return false;
  }
}

Map<String, dynamic>? getSelectedShippingAddress() {
  try {
    return shippingAddressesNotifier.value.firstWhere(
      (a) => a['is_default'] == true,
    );
  } catch (_) {
    return null;
  }
}

void setDefaultShippingAddress(int id) {
  final updated = shippingAddressesNotifier.value.map((address) {
    final current = Map<String, dynamic>.from(address);
    current['is_default'] = current['id'] == id;
    return current;
  }).toList();

  shippingAddressesNotifier.value = updated;
}

void saveShippingAddress(
  Map<String, dynamic> address, {
  int? editId,
  bool makeDefault = true,
}) {
  final current = List<Map<String, dynamic>>.from(
    shippingAddressesNotifier.value,
  );

  if (editId != null) {
    final index = current.indexWhere((a) => a['id'] == editId);
    if (index != -1) {
      final updated = Map<String, dynamic>.from(address);
      updated['id'] = editId;
      updated['is_default'] = makeDefault
          ? true
          : (current[index]['is_default'] == true);
      current[index] = updated;
    }
  } else {
    final newAddress = Map<String, dynamic>.from(address);
    newAddress['id'] = DateTime.now().microsecondsSinceEpoch;
    newAddress['is_default'] = makeDefault || current.isEmpty;
    current.add(newAddress);
  }

  if (current.any((a) => a['is_default'] == true)) {
    final defaultId =
        current.firstWhere((a) => a['is_default'] == true)['id'] as int;
    for (final item in current) {
      item['is_default'] = item['id'] == defaultId;
    }
  } else if (current.isNotEmpty) {
    current.first['is_default'] = true;
  }

  shippingAddressesNotifier.value = current;
}

void deleteShippingAddress(int id) {
  final current = List<Map<String, dynamic>>.from(
    shippingAddressesNotifier.value,
  );
  final deletedWasDefault = current.any(
    (a) => a['id'] == id && a['is_default'] == true,
  );

  current.removeWhere((a) => a['id'] == id);

  if (deletedWasDefault && current.isNotEmpty) {
    current.first['is_default'] = true;
  }

  shippingAddressesNotifier.value = current;
}

void setCurrentUserFromResponse(Map<String, dynamic>? user) {
  if (user == null) return;

  final fullName = (user['full_name'] ?? user['name'] ?? '').toString().trim();
  final email = (user['email'] ?? '').toString().trim();
  final phone = (user['phone_number'] ?? '').toString().trim();
  final gender = (user['gender'] ?? 'prefer_not_to_say').toString().trim();

  String firstName = '';
  String lastName = '';

  if (fullName.isNotEmpty) {
    final parts = fullName.split(RegExp(r'\s+'));
    firstName = parts.isNotEmpty ? parts.first : '';
    lastName = parts.length > 1 ? parts.sublist(1).join(' ') : '';
  }

  currentUserNameNotifier.value =
      fullName.isNotEmpty ? fullName : 'Welcome To\nDRIPPY';
  currentUserEmailNotifier.value = email;
  currentUserPhoneNotifier.value = phone;
  currentUserFirstNameNotifier.value = firstName;
  currentUserLastNameNotifier.value = lastName;
  currentUserGenderNotifier.value =
      gender.isEmpty ? 'prefer_not_to_say' : gender;
}

Future<void> clearCurrentUserState() async {
  isLoggedInNotifier.value = false;
  currentUserNameNotifier.value = 'Welcome To\nDRIPPY';
  currentUserEmailNotifier.value = '';
  currentUserPhoneNotifier.value = '';
  currentUserFirstNameNotifier.value = '';
  currentUserLastNameNotifier.value = '';
  currentUserGenderNotifier.value = 'prefer_not_to_say';
  wishlistNotifier.value = [];
  await clearMyFitState();
}

Future<void> loadCategoriesForDepartment(String audience) async {
  try {
    final res = await categoriesService.list(audience: audience);
    final raw = (res['categories'] as List?) ?? [];

    categoryCatalogNotifier.value = raw
        .map((e) => Category.fromJson(Map<String, dynamic>.from(e)))
        .toList();
  } catch (_) {
    categoryCatalogNotifier.value = [];
  }
}
