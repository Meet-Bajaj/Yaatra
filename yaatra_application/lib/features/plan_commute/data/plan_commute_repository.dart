import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api/api_endpoints.dart';
import '../../../core/api/dio_client.dart';

final planCommuteRepositoryProvider = Provider<PlanCommuteRepository>((ref) {
  return PlanCommuteRepository(ref);
});

final commuteSearchParamsProvider =
    StateProvider<Map<String, dynamic>>((ref) => {});

final mySchedulesProvider = FutureProvider<Map<String, dynamic>>((ref) async {
  return ref.read(planCommuteRepositoryProvider).getMySchedules();
});

class PlanCommuteRepository {
  final Ref _ref;
  PlanCommuteRepository(this._ref);

  Future<List<Map<String, dynamic>>> findMatches({
    required double pickupLat,
    required double pickupLng,
    required double dropLat,
    required double dropLng,
    String? date,
    String? time,
  }) async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.get(
      ApiEndpoints.ridesScheduleMatches,
      queryParameters: {
        'pickupLat': pickupLat,
        'pickupLng': pickupLng,
        'dropLat': dropLat,
        'dropLng': dropLng,
        'date': ?date,
        'time': ?time,
      },
    );
    final data = response.data;
    if (data is Map) {
      final matches = data['matches'];
      if (matches is List) {
        return matches
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .toList();
      }
      return [];
    }
    if (data is List) {
      return data
          .whereType<Map>()
          .map((e) => Map<String, dynamic>.from(e))
          .toList();
    }
    return [];
  }

  Future<Map<String, dynamic>> getMySchedules() async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.get(ApiEndpoints.ridesSchedules);
    if (response.data is Map) {
      return Map<String, dynamic>.from(response.data as Map);
    }
    return {'asRider': <dynamic>[], 'asDriver': <dynamic>[]};
  }

  Future<void> cancelScheduleInstance(String instanceId) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.post(ApiEndpoints.ridesScheduleInstanceCancel(instanceId));
  }
}
