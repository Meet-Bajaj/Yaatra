import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api/api_endpoints.dart';
import '../../../core/api/dio_client.dart';
import '../models/emergency_contact.dart';
import '../models/rating_model.dart';

final safetyRepositoryProvider = Provider<SafetyRepository>((ref) {
  return SafetyRepository(ref);
});

class SafetyRepository {
  final Ref _ref;
  SafetyRepository(this._ref);

  Future<void> triggerEmergency({double? lat, double? lng}) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.post(ApiEndpoints.safetyEmergency, data: {
      'lat': ?lat,
      'lng': ?lng,
    });
  }

  Future<List<EmergencyContact>> getEmergencyContacts() async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.get(ApiEndpoints.usersMe);
    final raw = response.data['emergencyContacts'];
    if (raw is List) {
      return raw
          .whereType<Map>()
          .map((e) => EmergencyContact.fromJson(Map<String, dynamic>.from(e)))
          .toList();
    }
    return [];
  }

  Future<void> updateEmergencyContacts(List<EmergencyContact> contacts) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.put(ApiEndpoints.usersEmergencyContacts, data: {
      'contacts': contacts.map((contact) => contact.toJson()).toList(),
    });
  }

  Future<void> reportIssue({
    required String description,
    String reason = 'Safety concern',
    String? tripId,
  }) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.post(ApiEndpoints.safetyReport, data: {
      'reason': reason,
      'description': description,
      'rideId': ?tripId,
    });
  }

  Future<void> shareTrip(String tripId) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.post(ApiEndpoints.safetyTripShare(tripId));
  }

  Future<RatingSummary> getUserRatings(String userId) async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.get(ApiEndpoints.ratingsForUser(userId));
    return RatingSummary.fromJson(
      Map<String, dynamic>.from(response.data as Map),
    );
  }

  Future<void> submitRating({
    required String revieweeId,
    required int score,
    String? tripId,
    String? comment,
    List<String>? tags,
  }) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.post(ApiEndpoints.rating, data: {
      'revieweeId': revieweeId,
      'score': score,
      'tripId': ?tripId,
      'comment': ?comment,
      'tags': ?tags,
    });
  }
}
