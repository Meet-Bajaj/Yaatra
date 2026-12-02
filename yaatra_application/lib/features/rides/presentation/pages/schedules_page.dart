import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/chip_filter.dart';
import '../../../../core/widgets/empty_state.dart';
import '../../../../core/widgets/error_state.dart';
import '../../../../core/widgets/skeleton.dart';
import '../../../plan_commute/data/plan_commute_repository.dart';

class SchedulesPage extends ConsumerStatefulWidget {
  const SchedulesPage({super.key});

  @override
  ConsumerState<SchedulesPage> createState() => _SchedulesPageState();
}

class _SchedulesPageState extends ConsumerState<SchedulesPage> {
  String _tab = 'rider';

  Future<void> _cancelInstance(String instanceId) async {
    final confirmed = await showConfirmSheet(
      context,
      title: 'Cancel ride instance?',
      message: 'Are you sure you want to cancel this scheduled occurrence?',
      confirmLabel: 'Cancel Occurrence',
      isDestructive: true,
    );
    if (!confirmed) return;

    try {
      await ref
          .read(planCommuteRepositoryProvider)
          .cancelScheduleInstance(instanceId);
      ref.invalidate(mySchedulesProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Scheduled instance cancelled')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed to cancel: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final schedulesAsync = ref.watch(mySchedulesProvider);

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Schedules'),
        actions: [
          IconButton(
            onPressed: () => context.push('/plan-commute'),
            icon: const Icon(Icons.add),
            tooltip: 'Plan commute',
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
            child: Row(
              children: [
                ChipFilter(
                  label: 'As Rider',
                  isSelected: _tab == 'rider',
                  onTap: () => setState(() => _tab = 'rider'),
                ),
                const SizedBox(width: 8),
                ChipFilter(
                  label: 'As Driver',
                  isSelected: _tab == 'driver',
                  onTap: () => setState(() => _tab = 'driver'),
                ),
              ],
            ),
          ),
          Expanded(
            child: schedulesAsync.when(
              loading: () => ListView.separated(
                padding: const EdgeInsets.all(16),
                itemCount: 3,
                separatorBuilder: (_, _) => const SizedBox(height: 12),
                itemBuilder: (_, _) => SkeletonLoader.card(),
              ),
              error: (e, _) => ErrorState(
                title: 'Could not load schedules',
                subtitle: e.toString(),
                actionText: 'Retry',
                onAction: () => ref.invalidate(mySchedulesProvider),
              ),
              data: (data) {
                final items = (_tab == 'rider'
                        ? (data['asRider'] as List? ?? [])
                        : (data['asDriver'] as List? ?? []))
                    .whereType<Map>()
                    .map((e) => Map<String, dynamic>.from(e))
                    .toList();

                if (items.isEmpty) {
                  return EmptyState(
                    icon: Icons.event_repeat_outlined,
                    title: _tab == 'rider'
                        ? 'No scheduled rider bookings'
                        : 'No recurring driver offers',
                    subtitle: _tab == 'rider'
                        ? 'Book a daily commute to see recurring instances here.'
                        : 'Publish a commute offer so daily riders can join.',
                    actionText: _tab == 'rider' ? 'Plan Commute' : 'Offer Seat',
                    onAction: () => context.push(
                      _tab == 'rider' ? '/plan-commute' : '/driver/offer',
                    ),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(mySchedulesProvider),
                  child: ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: items.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 12),
                    itemBuilder: (_, idx) {
                      final item = items[idx];
                      final instance = item['instance'] as Map? ?? item;
                      final ride = instance['ride'] as Map? ?? item;
                      final instanceId = instance['id']?.toString() ?? '';
                      final status =
                          (item['bookingStatus'] ?? item['status'] ?? 'ACTIVE')
                              .toString();

                      return AppCard(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  '${ride['departureTime'] ?? '--:--'}'
                                  '${instance['date'] != null ? ' • ${instance['date'].toString().split('T').first}' : ''}',
                                  style: const TextStyle(
                                    fontFamily: 'Poppins',
                                    fontSize: 13,
                                    fontWeight: FontWeight.w600,
                                    color: AppColors.textPrimary,
                                  ),
                                ),
                                StatusBadge.forStatus(status),
                              ],
                            ),
                            const SizedBox(height: 8),
                            Text(
                              '${ride['pickupAddress'] ?? item['pickupAddress'] ?? 'Pickup'} -> ${ride['dropAddress'] ?? item['dropAddress'] ?? 'Drop'}',
                              style: const TextStyle(
                                fontFamily: 'Poppins',
                                fontSize: 13,
                                color: AppColors.textSecondary,
                              ),
                            ),
                            if (instanceId.isNotEmpty &&
                                status.toUpperCase() != 'CANCELLED') ...[
                              const SizedBox(height: 12),
                              Align(
                                alignment: Alignment.centerRight,
                                child: TextButton(
                                  onPressed: () => _cancelInstance(instanceId),
                                  style: TextButton.styleFrom(
                                    foregroundColor: AppColors.errorText,
                                  ),
                                  child: const Text('Cancel instance'),
                                ),
                              ),
                            ],
                          ],
                        ),
                      );
                    },
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
