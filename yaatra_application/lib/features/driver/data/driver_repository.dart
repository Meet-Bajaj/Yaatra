import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api/api_endpoints.dart';
import '../../../core/api/dio_client.dart';
import '../models/driver_models.dart';

final driverRepositoryProvider = Provider<DriverRepository>((ref) {
  return DriverRepository(ref);
});

class DriverRepository {
  final Ref _ref;
  DriverRepository(this._ref);

  Future<DriverProfile> getProfile() async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.get(ApiEndpoints.driverProfile);
    return DriverProfile.fromJson(
      Map<String, dynamic>.from(response.data as Map),
    );
  }

  Future<List<DriverOffer>> getOffers() async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.get(ApiEndpoints.driverOffers);
    final raw = response.data is List
        ? response.data as List
        : (response.data is Map ? (response.data['offers'] as List? ?? []) : []);
    return raw
        .whereType<Map>()
        .map((e) => DriverOffer.fromJson(Map<String, dynamic>.from(e)))
        .toList();
  }

  Future<DriverOffer> createOffer({
    required Map<String, dynamic> pickup,
    required Map<String, dynamic> drop,
    required List<Map<String, dynamic>> schedule,
    required int seats,
    required double pricePerSeat,
    bool womenOnly = false,
    required String vehicleId,
    String? notes,
  }) async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.post(ApiEndpoints.driverOffer, data: {
      'pickup': pickup,
      'drop': drop,
      'schedule': schedule,
      'seats': seats,
      'pricePerSeat': pricePerSeat,
      'womenOnly': womenOnly,
      'vehicleId': vehicleId,
      if (notes != null && notes.trim().isNotEmpty) 'notes': notes.trim(),
    });
    return DriverOffer.fromJson(
      Map<String, dynamic>.from(response.data as Map),
    );
  }

  Future<void> toggleOfferStatus(String offerId, String status) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.patch(
      ApiEndpoints.driverOfferById(offerId),
      data: {'status': status},
    );
  }

  Future<void> deleteOffer(String offerId) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.delete(ApiEndpoints.driverOfferById(offerId));
  }

  Future<void> goOnline({
    double? lat,
    double? lng,
    String? zone,
    String? vehicleId,
  }) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.post(ApiEndpoints.driverGoOnline, data: {
      'lat': ?lat,
      'lng': ?lng,
      'zone': ?zone,
      'vehicleId': ?vehicleId,
    });
  }

  Future<void> goOffline() async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.post(ApiEndpoints.driverGoOffline);
  }

  Future<DriverEarnings> getEarnings() async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.get(ApiEndpoints.driverEarnings);
    return DriverEarnings.fromJson(
      Map<String, dynamic>.from(response.data as Map),
    );
  }

  Future<List<Map<String, dynamic>>> getRequests() async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.get(ApiEndpoints.driverRequests);
    final raw = response.data is List
        ? response.data as List
        : (response.data is Map
            ? (response.data['requests'] as List? ?? [])
            : []);
    return raw
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();
  }

  Future<Map<String, dynamic>> acceptTrip(String tripId) async {
    final dio = _ref.read(dioClientProvider).dio;
    final response =
        await dio.post(ApiEndpoints.driverAccept, data: {'tripId': tripId});
    return Map<String, dynamic>.from(response.data as Map);
  }

  Future<void> rejectTrip(String tripId) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.post(ApiEndpoints.driverReject, data: {'tripId': tripId});
  }

  Future<Map<String, dynamic>> arriveAtPickup(String tripId) async {
    final dio = _ref.read(dioClientProvider).dio;
    final response =
        await dio.post(ApiEndpoints.driverArriveAtPickup(tripId));
    return Map<String, dynamic>.from(response.data as Map);
  }

  Future<Map<String, dynamic>> completeTrip(String tripId) async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.post(ApiEndpoints.driverCompleteTrip(tripId));
    return Map<String, dynamic>.from(response.data as Map);
  }
}
