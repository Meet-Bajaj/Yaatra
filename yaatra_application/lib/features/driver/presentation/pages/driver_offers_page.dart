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
import '../../../../core/widgets/trust_badge.dart';
import '../../data/driver_repository.dart';
import '../../providers/driver_providers.dart';

class DriverOffersPage extends ConsumerWidget {
  const DriverOffersPage({super.key});

  Future<void> _toggleOffer(
    BuildContext context,
    WidgetRef ref,
    String id,
    String currentStatus,
  ) async {
    final nextStatus = currentStatus == 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    try {
      await ref
          .read(driverRepositoryProvider)
          .toggleOfferStatus(id, nextStatus);
      ref.invalidate(driverOffersProvider);
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not update offer: $e')),
        );
      }
    }
  }

  Future<void> _deleteOffer(
    BuildContext context,
    WidgetRef ref,
    String id,
  ) async {
    final confirmed = await showConfirmSheet(
      context,
      title: 'Delete commute offer?',
      message: 'Future instances for this offer will no longer be bookable.',
      confirmLabel: 'Delete Offer',
      isDestructive: true,
    );
    if (!confirmed) return;

    try {
      await ref.read(driverRepositoryProvider).deleteOffer(id);
      ref.invalidate(driverOffersProvider);
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Offer deleted')),
        );
      }
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not delete offer: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final offersAsync = ref.watch(driverOffersProvider);

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('My Offers'),
        actions: [
          TextButton.icon(
            onPressed: () => context.push('/driver/offer'),
            icon: const Icon(Icons.add, size: 18),
            label: const Text('Offer Seat'),
          ),
        ],
      ),
      body: offersAsync.when(
        loading: () => ListView.separated(
          padding: const EdgeInsets.all(16),
          itemCount: 3,
          separatorBuilder: (_, _) => const SizedBox(height: 12),
          itemBuilder: (_, _) => SkeletonLoader.card(),
        ),
        error: (err, _) => ErrorState(
          title: 'Could not load offers',
          subtitle: err.toString(),
          actionText: 'Retry',
          onAction: () => ref.invalidate(driverOffersProvider),
        ),
        data: (offers) {
          if (offers.isEmpty) {
            return EmptyState(
              icon: Icons.event_seat_outlined,
              title: 'No seat offers yet',
              subtitle:
                  'Share empty seats on your daily commute to cut fuel costs.',
              actionText: 'Offer a Seat',
              onAction: () => context.push('/driver/offer'),
            );
          }

          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(driverOffersProvider),
            child: ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: offers.length,
              separatorBuilder: (_, _) => const SizedBox(height: 12),
              itemBuilder: (_, index) {
                final offer = offers[index];
                final isPaused = offer.status == 'PAUSED';
                final firstSlot =
                    offer.slots.isNotEmpty ? offer.slots.first : null;
                final timeLabel = firstSlot?['time']?.toString() ?? '--:--';

                return AppCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          StatusBadge.forStatus(offer.status),
                          if (offer.womenOnly) ...[
                            const SizedBox(width: 8),
                            const TrustBadge.womenOnly(),
                          ],
                          const Spacer(),
                          Text(
                            '${Formatters.currency(offer.pricePerSeat)}/seat',
                            style: AppTheme.tabularNumber.copyWith(
                              fontSize: 16,
                              fontWeight: FontWeight.w700,
                              color: AppColors.primary,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Text(
                        '${offer.pickupAddress.isNotEmpty ? offer.pickupAddress : 'Pickup'} -> ${offer.dropAddress.isNotEmpty ? offer.dropAddress : 'Destination'}',
                        style: const TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'Departs $timeLabel • ${offer.maxPassengers} seats • ${offer.vehicle?.displayName ?? 'Vehicle'}',
                        style: const TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 12,
                          color: AppColors.textSecondary,
                        ),
                      ),
                      const Divider(height: 22),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          TextButton.icon(
                            onPressed: () => _toggleOffer(
                              context,
                              ref,
                              offer.id,
                              offer.status,
                            ),
                            icon: Icon(
                              isPaused ? Icons.play_arrow : Icons.pause,
                              size: 18,
                            ),
                            label: Text(isPaused ? 'Resume' : 'Pause'),
                          ),
                          const SizedBox(width: 8),
                          TextButton.icon(
                            onPressed: () =>
                                _deleteOffer(context, ref, offer.id),
                            style: TextButton.styleFrom(
                              foregroundColor: AppColors.errorText,
                            ),
                            icon: const Icon(Icons.delete_outline, size: 18),
                            label: const Text('Delete'),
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
