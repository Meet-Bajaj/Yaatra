import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/empty_state.dart';
import '../../../../core/widgets/error_state.dart';
import '../../../../core/widgets/skeleton.dart';
import '../../data/driver_repository.dart';
import '../../providers/driver_providers.dart';

class DriverRequestsPage extends ConsumerWidget {
  const DriverRequestsPage({super.key});

  Future<void> _accept(
    BuildContext context,
    WidgetRef ref,
    String tripId,
  ) async {
    try {
      await ref.read(driverRepositoryProvider).acceptTrip(tripId);
      ref.invalidate(driverRequestsProvider);
      if (context.mounted) {
        context.push('/driver/active/$tripId');
      }
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not accept trip: $e')),
        );
      }
    }
  }

  Future<void> _reject(
    BuildContext context,
    WidgetRef ref,
    String tripId,
  ) async {
    try {
      await ref.read(driverRepositoryProvider).rejectTrip(tripId);
      ref.invalidate(driverRequestsProvider);
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not reject trip: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final requestsAsync = ref.watch(driverRequestsProvider);

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Ride Requests'),
        actions: [
          IconButton(
            onPressed: () => ref.invalidate(driverRequestsProvider),
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: requestsAsync.when(
        loading: () => ListView.separated(
          padding: const EdgeInsets.all(16),
          itemCount: 3,
          separatorBuilder: (_, _) => const SizedBox(height: 12),
          itemBuilder: (_, _) => SkeletonLoader.card(),
        ),
        error: (err, _) => ErrorState(
          title: 'Could not load requests',
          subtitle: err.toString(),
          actionText: 'Retry',
          onAction: () => ref.invalidate(driverRequestsProvider),
        ),
        data: (requests) {
          if (requests.isEmpty) {
            return EmptyState(
              icon: Icons.notifications_none_outlined,
              title: 'No pending requests',
              subtitle: 'New nearby rider requests will appear here automatically.',
              actionText: 'Go Online Console',
              onAction: () => context.go('/driver/online'),
            );
          }

          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(driverRequestsProvider),
            child: ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: requests.length,
              separatorBuilder: (_, _) => const SizedBox(height: 12),
              itemBuilder: (_, index) {
                final req = requests[index];
                final tripId = (req['tripId'] ?? req['id'] ?? '').toString();
                final rider = req['rider'] as Map? ?? {};
                final fare = double.tryParse(
                      (req['fareEstimate'] ?? req['fare'] ?? '0').toString(),
                    ) ??
                    0;

                return AppCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            rider['name']?.toString() ?? 'Rider Request',
                            style: const TextStyle(
                              fontFamily: 'Poppins',
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                              color: AppColors.textPrimary,
                            ),
                          ),
                          Text(
                            Formatters.currency(fare),
                            style: AppTheme.tabularNumber.copyWith(
                              fontSize: 18,
                              fontWeight: FontWeight.w700,
                              color: AppColors.successText,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Text(
                        'Pickup: ${req['pickupAddress'] ?? 'Nearby pickup'}',
                        style: const TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 13,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Drop: ${req['dropAddress'] ?? 'Destination'}',
                        style: const TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 13,
                          color: AppColors.textSecondary,
                        ),
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: OutlinedButton(
                              onPressed: () => _reject(context, ref, tripId),
                              child: const Text('Decline'),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: ElevatedButton(
                              onPressed: () => _accept(context, ref, tripId),
                              child: const Text('Accept'),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                );
              },
            ),
          );
        },
      ),
    );
  }
}
