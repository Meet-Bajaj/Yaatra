import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/storage/token_storage.dart';
import '../data/auth_repository.dart';
import '../models/saved_place.dart';
import '../models/user_model.dart';

enum AuthState {
  initial,
  loading,
  authenticated,
  unauthenticated,
  otpSent,
  otpVerified,
}

class AuthNotifier extends StateNotifier<AuthState> {
  final Ref _ref;
  String? _phone;
  bool _isNewUser = false;

  AuthNotifier(this._ref) : super(AuthState.initial) {
    checkAuth();
  }

  String? get phone => _phone;
  bool get isNewUser => _isNewUser;

  Future<void> checkAuth() async {
    state = AuthState.loading;
    final hasToken = await _ref.read(tokenStorageProvider).hasToken();
    if (!hasToken) {
      state = AuthState.unauthenticated;
      return;
    }
    try {
      await _ref.read(authRepositoryProvider).getProfile();
      state = AuthState.authenticated;
    } catch (_) {
      await _ref.read(tokenStorageProvider).clearTokens();
      state = AuthState.unauthenticated;
    }
  }

  Future<void> sendOtp(String phone) async {
    _phone = phone;
    _isNewUser = false;
    await _ref.read(authRepositoryProvider).sendOtp(phone);
    state = AuthState.otpSent;
  }

  Future<bool> verifyOtp(String otp, {String? phone}) async {
    final targetPhone = phone ?? _phone;
    if (targetPhone == null) throw Exception('Phone number not set');
    _phone = targetPhone;

    final result =
        await _ref.read(authRepositoryProvider).verifyOtp(targetPhone, otp);
    final isNew = result['isNewUser'] as bool? ?? false;
    _isNewUser = isNew;

    if (isNew) {
      return true;
    }

    await _persistTokensAndAuthenticate(result);
    return false;
  }

  Future<void> resendOtp({String? phone}) async {
    final targetPhone = phone ?? _phone;
    if (targetPhone == null) throw Exception('Phone number not set');
    await _ref.read(authRepositoryProvider).resendOtp(targetPhone);
  }

  Future<void> loginWithPassword({
    required String phone,
    required String password,
  }) async {
    _phone = phone;
    _isNewUser = false;
    final result = await _ref
        .read(authRepositoryProvider)
        .loginWithPassword(phone: phone, password: password);
    await _persistTokensAndAuthenticate(result);
  }

  Future<void> register({
    required String phone,
    required String name,
    String? email,
    required String password,
    required String role,
  }) async {
    _phone = phone;
    _isNewUser = false;
    final result = await _ref.read(authRepositoryProvider).register(
          phone: phone,
          name: name,
          email: email,
          password: password,
          role: role,
        );
    await _persistTokensAndAuthenticate(result);
  }

  Future<void> _persistTokensAndAuthenticate(Map<String, dynamic> result) async {
    final accessToken = result['access_token'] as String?;
    final refreshToken = result['refresh_token'] as String?;
    if (accessToken == null || accessToken.isEmpty) {
      throw Exception('Authentication failed: missing access token');
    }
    await _ref.read(tokenStorageProvider).saveTokens(
          accessToken: accessToken,
          refreshToken: refreshToken,
        );
    state = AuthState.authenticated;
    _ref.invalidate(currentUserProvider);
    _ref.invalidate(savedPlacesProvider);
  }

  Future<void> updateProfile({
    String? name,
    String? email,
    String? city,
    String? gender,
  }) async {
    await _ref.read(authRepositoryProvider).updateProfile(
          name: name,
          email: email,
          city: city,
          gender: gender,
        );
    _ref.invalidate(currentUserProvider);
  }

  Future<void> setRole(String role) async {
    await _ref.read(authRepositoryProvider).setRole(role);
    _ref.invalidate(currentUserProvider);
  }

  Future<void> setRoles(List<String> roles) async {
    await _ref.read(authRepositoryProvider).setRoles(roles);
    _ref.invalidate(currentUserProvider);
  }

  Future<void> uploadAvatar(String filePath) async {
    await _ref.read(authRepositoryProvider).uploadAvatar(filePath);
    _ref.invalidate(currentUserProvider);
  }

  Future<void> logout() async {
    await _ref.read(tokenStorageProvider).clearTokens();
    _isNewUser = false;
    state = AuthState.unauthenticated;
    _ref.invalidate(currentUserProvider);
    _ref.invalidate(savedPlacesProvider);
  }
}

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  return AuthNotifier(ref);
});

final currentUserProvider = FutureProvider<UserModel?>((ref) async {
  final authState = ref.watch(authProvider);
  if (authState == AuthState.authenticated) {
    try {
      return await ref.read(authRepositoryProvider).getProfile();
    } catch (_) {
      return null;
    }
  }
  return null;
});

final savedPlacesProvider = FutureProvider<List<SavedPlace>>((ref) async {
  if (ref.watch(authProvider) != AuthState.authenticated) {
    return const [];
  }
  try {
    return await ref.read(authRepositoryProvider).getSavedPlaces();
  } catch (_) {
    return [];
  }
});
