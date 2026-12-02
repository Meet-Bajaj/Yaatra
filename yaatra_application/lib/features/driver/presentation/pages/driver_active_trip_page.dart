import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/error_state.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../../core/widgets/skeleton.dart';
import '../../../rides/providers/rides_providers.dart';
import '../../../wallet/providers/wallet_providers.dart';
import '../../data/driver_repository.dart';
import '../../providers/driver_providers.dart';

class DriverActiveTripPage extends ConsumerStatefulWidget {
  final String tripId;
  const DriverActiveTripPage({super.key, required this.tripId});

  @override
  ConsumerState<DriverActiveTripPage> createState() =>
      _DriverActiveTripPageState();
}

class _DriverActiveTripPageState extends ConsumerState<DriverActiveTripPage> {
  Timer? _pollTimer;
  bool _actionLoading = false;

  @override
  void initState() {
    super.initState();
    _pollTimer = Timer.periodic(const Duration(seconds: 5), (_) {
      if (mounted) ref.invalidate(tripDetailProvider(widget.tripId));
    });
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    super.dispose();
  }

  Future<void> _callRider(String? phone) async {
    if (phone == null || phone.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Rider phone number unavailable')),
      );
      return;
    }
    final uri = Uri(scheme: 'tel', path: phone);
    if (await canLaunchUrl(uri)) await launchUrl(uri);
  }

  Future<void> _arrive() async {
    setState(() => _actionLoading = true);
    try {
      await ref.read(driverRepositoryProvider).arriveAtPickup(widget.tripId);
      ref.invalidate(tripDetailProvider(widget.tripId));
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not update status: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _actionLoading = false);
    }
  }

  Future<void> _complete() async {
    setState(() => _actionLoading = true);
    try {
      await ref.read(driverRepositoryProvider).completeTrip(widget.tripId);
      ref.invalidate(tripDetailProvider(widget.tripId));
      ref.invalidate(driverEarningsProvider);
      ref.invalidate(walletProvider);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Trip completed and earnings credited!')),
      );
      context.go('/driver/earnings');
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not complete trip: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _actionLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final tripAsync = ref.watch(tripDetailProvider(widget.tripId));

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(title: const Text('Active Driver Trip')),
      body: tripAsync.when(
        loading: () => Padding(
          padding: const EdgeInsets.all(16),
          child: SkeletonLoader.card(),
        ),
        error: (err, _) => ErrorState(
          title: 'Could not load trip',
          subtitle: err.toString(),
          actionText: 'Retry',
          onAction: () => ref.invalidate(tripDetailProvider(widget.tripId)),
        ),
        data: (trip) {
          if (trip.status == 'COMPLETED' || trip.status == 'CANCELLED') {
            _pollTimer?.cancel();
          }

          final riderName = trip.rider?['name']?.toString() ?? 'Rider';
          final riderPhone = trip.rider?['phone']?.toString();

          return SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                AppCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          StatusBadge.forStatus(trip.status),
                          Text(
                            Formatters.currency(
                              trip.fareFinalNum > 0
                                  ? trip.fareFinalNum
                                  : trip.fareEstimateNum,
                            ),
                            style: AppTheme.tabularNumber.copyWith(
                              fontSize: 20,
                              fontWeight: FontWeight.w700,
                              color: AppColors.successText,
                            ),
                          ),
                        ],
                      ),
                      const Divider(height: 24),
                      Text(
                        'Pickup: ${trip.pickupAddress}',
                        style: const TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 14,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Drop: ${trip.dropAddress}',
                        style: const TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 14,
                          color: AppColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                AppCard(
                  child: Row(
                    children: [
                      CircleAvatar(
                        radius: 22,
                        backgroundColor: AppColors.surfaceElevated,
                        child: const Icon(
                          Icons.person,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              riderName,
                              style: const TextStyle(
                                fontFamily: 'Poppins',
                                fontSize: 15,
                                fontWeight: FontWeight.w600,
                                color: AppColors.textPrimary,
                              ),
                            ),
                            const Text(
                              'Passenger',
                              style: TextStyle(
                                fontFamily: 'Poppins',
                                fontSize: 12,
                                color: AppColors.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                      IconButton(
                        onPressed: () => _callRider(riderPhone),
                        icon: const Icon(Icons.call_outlined),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 24),
                if (trip.status == 'DRIVER_ASSIGNED')
                  PrimaryButton(
                    text: 'Arrived at Pickup',
                    isLoading: _actionLoading,
                    onPressed: _arrive,
                  )
                else if (trip.status == 'ARRIVING' ||
                    trip.status == 'IN_PROGRESS')
                  PrimaryButton(
                    text: 'Complete Trip',
                    isLoading: _actionLoading,
                    onPressed: _complete,
                  ),
              ],
            ),
          );
        },
      ),
    );
  }
}
