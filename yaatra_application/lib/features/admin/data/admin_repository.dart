import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/api/api_endpoints.dart';
import '../../../core/api/dio_client.dart';

final adminRepositoryProvider = Provider<AdminRepository>((ref) {
  return AdminRepository(ref);
});

final adminStatsProvider = FutureProvider<Map<String, dynamic>>((ref) async {
  return ref.read(adminRepositoryProvider).getStats();
});

final adminDocsQueueProvider =
    FutureProvider<List<Map<String, dynamic>>>((ref) async {
  return ref.read(adminRepositoryProvider).getDocsQueue();
});

final adminDisputesProvider =
    FutureProvider<List<Map<String, dynamic>>>((ref) async {
  return ref.read(adminRepositoryProvider).getDisputes();
});

class AdminRepository {
  final Ref _ref;
  AdminRepository(this._ref);

  Future<Map<String, dynamic>> getStats() async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.get(ApiEndpoints.adminStats);
    return Map<String, dynamic>.from(response.data as Map);
  }

  Future<List<Map<String, dynamic>>> getUsers({
    String? search,
    String? role,
    String? status,
  }) async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.get(
      ApiEndpoints.adminUsers,
      queryParameters: {
        if (search != null && search.trim().isNotEmpty) 'search': search.trim(),
        if (role != null && role.isNotEmpty) 'role': role,
        if (status != null && status.isNotEmpty) 'status': status,
        'take': 50,
      },
    );
    final raw = response.data is List
        ? response.data as List
        : (response.data is Map
            ? (response.data['users'] as List? ?? [])
            : []);
    return raw
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();
  }

  Future<void> updateUserStatus(String userId, String status) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.patch(
      ApiEndpoints.adminUserStatus(userId),
      data: {'status': status},
    );
  }

  Future<List<Map<String, dynamic>>> getDocsQueue() async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.get(
      ApiEndpoints.adminDocsQueue,
      queryParameters: {'take': 50},
    );
    final raw = response.data is List
        ? response.data as List
        : (response.data is Map
            ? (response.data['documents'] as List? ??
                response.data['docs'] as List? ??
                [])
            : []);
    return raw
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();
  }

  Future<void> reviewDoc(
    String docId, {
    required String action, // PASSED or FAILED
    String? rejectionReason,
  }) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.patch(
      ApiEndpoints.adminDocReview(docId),
      data: {
        'action': action,
        if (rejectionReason != null && rejectionReason.trim().isNotEmpty)
          'rejectionReason': rejectionReason.trim(),
      },
    );
  }

  Future<List<Map<String, dynamic>>> getDisputes() async {
    final dio = _ref.read(dioClientProvider).dio;
    final response = await dio.get(ApiEndpoints.adminDisputes);
    final raw = response.data is List
        ? response.data as List
        : (response.data is Map
            ? (response.data['disputes'] as List? ?? [])
            : []);
    return raw
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();
  }

  Future<void> resolveDispute(String disputeId, String resolution) async {
    final dio = _ref.read(dioClientProvider).dio;
    await dio.patch(
      ApiEndpoints.adminDisputeResolve(disputeId),
      data: {'resolution': resolution},
    );
  }
}
