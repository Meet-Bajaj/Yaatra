import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/chip_filter.dart';
import '../../../../core/widgets/empty_state.dart';
import '../../../../core/widgets/error_state.dart';
import '../../../../core/widgets/ride_option_card.dart';
import '../../../../core/widgets/skeleton.dart';
import '../../models/ride_option.dart';
import '../../providers/ride_providers.dart';

class RideOptionsPage extends ConsumerStatefulWidget {
  const RideOptionsPage({super.key});

  @override
  ConsumerState<RideOptionsPage> createState() => _RideOptionsPageState();
}

class _RideOptionsPageState extends ConsumerState<RideOptionsPage> {
  String _filter = 'all';

  List<RideOption> _applyFilter(List<RideOption> input) {
    final list = List<RideOption>.from(input);
    switch (_filter) {
      case 'lowest':
        list.sort((a, b) {
          final fa = a.estimatedFare ?? a.pricePerSeat ?? 0;
          final fb = b.estimatedFare ?? b.pricePerSeat ?? 0;
          return fa.compareTo(fb);
        });
        return list;
      case 'womenOnly':
        return list.where((r) => r.womenOnly).toList();
      case 'scheduled':
        return list.where((r) => r.type == 'SCHEDULED').toList();
      default:
        return list;
    }
  }

  @override
  Widget build(BuildContext context) {
    final params = ref.watch(rideSearchParamsProvider);
    if (params.isEmpty) {
      return Scaffold(
        backgroundColor: AppColors.background,
        appBar: AppBar(title: const Text('Available Rides')),
        body: EmptyState(
          icon: Icons.search_off_rounded,
          title: 'No route selected',
          subtitle: 'Enter pickup and drop locations first.',
          actionText: 'Set Route',
          onAction: () => context.go('/ride-now'),
        ),
      );
    }

    final resultAsync = ref.watch(rideSearchResultProvider(params));

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Choose a Ride'),
        actions: [
          IconButton(
            onPressed: () => ref.invalidate(rideSearchResultProvider(params)),
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
            child: AppCard(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              child: Row(
                children: [
                  const Icon(
                    Icons.route_outlined,
                    size: 18,
                    color: AppColors.textSecondary,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      '${params['pickupAddress'] ?? 'Pickup'} -> ${params['dropAddress'] ?? 'Drop'}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontFamily: 'Poppins',
                        fontSize: 13,
                        color: AppColors.textPrimary,
                      ),
                    ),
                  ),
                  TextButton(
                    onPressed: () => context.pop(),
                    style: TextButton.styleFrom(
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                      minimumSize: const Size(0, 32),
                    ),
                    child: const Text('Edit'),
                  ),
                ],
              ),
            ),
          ),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            child: Row(
              children: [
                ChipFilter(
                  label: 'All',
                  isSelected: _filter == 'all',
                  onTap: () => setState(() => _filter = 'all'),
                ),
                const SizedBox(width: 8),
                ChipFilter(
                  label: 'Lowest Fare',
                  isSelected: _filter == 'lowest',
                  onTap: () => setState(() => _filter = 'lowest'),
                ),
                const SizedBox(width: 8),
                ChipFilter(
                  label: 'Carpool',
                  isSelected: _filter == 'scheduled',
                  onTap: () => setState(() => _filter = 'scheduled'),
                ),
                const SizedBox(width: 8),
                ChipFilter(
                  label: 'Women Only',
                  isSelected: _filter == 'womenOnly',
                  onTap: () => setState(() => _filter = 'womenOnly'),
                ),
              ],
            ),
          ),
          Expanded(
            child: resultAsync.when(
              loading: () => ListView.separated(
                padding: const EdgeInsets.all(16),
                itemCount: 3,
                separatorBuilder: (_, _) => const SizedBox(height: 12),
                itemBuilder: (_, _) => SkeletonLoader.card(),
              ),
              error: (err, _) => ErrorState(
                title: 'Could not load rides',
                subtitle: err.toString(),
                actionText: 'Retry',
                onAction: () =>
                    ref.invalidate(rideSearchResultProvider(params)),
              ),
              data: (data) {
                final options = _applyFilter(data.results);
                if (options.isEmpty) {
                  return EmptyState(
                    icon: Icons.directions_car_outlined,
                    title: 'No matching drivers right now',
                    subtitle:
                        'Try changing filters or schedule a recurring commute instead.',
                    actionText: 'Plan Commute',
                    onAction: () => context.push('/plan-commute'),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () async =>
                      ref.invalidate(rideSearchResultProvider(params)),
                  child: ListView.separated(
                    padding: const EdgeInsets.fromLTRB(16, 4, 16, 20),
                    itemCount: options.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 12),
                    itemBuilder: (_, idx) {
                      final option = options[idx];
                      final fare =
                          option.estimatedFare ?? option.pricePerSeat ?? 120.0;
                      return RideOptionCard(
                        driverName: option.driver?.name ?? 'Yaatra Driver',
                        driverPhoto: option.driver?.avatarUrl,
                        rating: option.driver?.rating ?? 4.8,
                        badgeType: option.womenOnly
                            ? 'womenOnly'
                            : (option.type == 'SCHEDULED'
                                ? 'carpool'
                                : 'professional'),
                        pickupAddress:
                            params['pickupAddress']?.toString() ?? 'Pickup',
                        dropAddress:
                            params['dropAddress']?.toString() ?? 'Drop',
                        fare: fare,
                        seatsAvailable: option.availableSeats ?? 3,
                        vehicleInfo: option.vehicle?.displayName,
                        isRecommended: idx == 0 && _filter == 'all',
                        onTap: () {
                          ref.read(selectedRideOptionProvider.notifier).state =
                              option;
                          context.push('/ride-now/confirm');
                        },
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
