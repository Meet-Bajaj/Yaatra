import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api/api_endpoints.dart';
import '../../../core/api/dio_client.dart';
import '../models/saved_place.dart';
import '../models/user_model.dart';

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(ref);
});

class AuthRepository {
  final Ref _ref;

  AuthRepository(this._ref);

  Future<void> sendOtp(String phone) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.post(ApiEndpoints.authOtp, data: {'phone': phone});
  }

  Future<Map<String, dynamic>> verifyOtp(String phone, String otp) async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.post(ApiEndpoints.authVerify, data: {
      'phone': phone,
      'code': otp,
    });
    return Map<String, dynamic>.from(response.data as Map);
  }

  Future<void> resendOtp(String phone) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.post(ApiEndpoints.authResendOtp, data: {'phone': phone});
  }

  Future<Map<String, dynamic>> loginWithPassword({
    required String phone,
    required String password,
  }) async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.post(ApiEndpoints.authLogin, data: {
      'phone': phone,
      'password': password,
    });
    return Map<String, dynamic>.from(response.data as Map);
  }

  Future<Map<String, dynamic>> register({
    required String phone,
    required String name,
    String? email,
    required String password,
    required String role,
  }) async {
    final dio = _ref.read(dioClientProvider).dio;
    final data = <String, dynamic>{
      'phone': phone,
      'name': name,
      'password': password,
      'role': role,
    };
    if (email != null && email.trim().isNotEmpty) {
      data['email'] = email.trim();
    }
    final response = await dio.post(ApiEndpoints.authRegister, data: data);
    return Map<String, dynamic>.from(response.data as Map);
  }

  Future<UserModel> getProfile() async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.get(ApiEndpoints.usersMe);
    return UserModel.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<UserModel> updateProfile({
    String? name,
    String? email,
    String? city,
    String? gender,
  }) async {
    final dio = _ref.read(dioClientProvider).dio;
    final data = <String, dynamic>{};
    if (name != null) data['name'] = name;
    if (email != null) data['email'] = email;
    if (city != null) data['city'] = city;
    if (gender != null) data['gender'] = gender;
    final response = await dio.patch(ApiEndpoints.usersMe, data: data);
    return UserModel.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<void> setRole(String role) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.post(ApiEndpoints.usersRole, data: {'role': role});
  }

  Future<void> setRoles(List<String> roles) async {
    final resolved = roles.length > 1
        ? 'BOTH'
        : (roles.isNotEmpty ? roles.first : 'RIDER');
    await setRole(resolved);
  }

  Future<UserModel> uploadAvatar(String filePath) async {
    final dio = _ref.read(dioClientProvider).dio;
    final formData = FormData.fromMap({
      'file': await MultipartFile.fromFile(filePath),
    });
    final response = await dio.post(ApiEndpoints.usersAvatar, data: formData);
    return UserModel.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<List<SavedPlace>> getSavedPlaces() async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.get(ApiEndpoints.usersPlaces);
    final data = response.data;
    if (data is List) {
      return data
          .whereType<Map<String, dynamic>>()
          .map(SavedPlace.fromJson)
          .toList();
    }
    return [];
  }

  Future<SavedPlace> savePlace({
    required String label,
    required String name,
    required String address,
    required double lat,
    required double lng,
  }) async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.post(ApiEndpoints.usersPlaces, data: {
      'label': label,
      'name': name,
      'address': address,
      'lat': lat,
      'lng': lng,
    });
    return SavedPlace.fromJson(Map<String, dynamic>.from(response.data as Map));
  }

  Future<void> deletePlace(String placeId) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.delete(ApiEndpoints.userPlaceById(placeId));
  }
}
