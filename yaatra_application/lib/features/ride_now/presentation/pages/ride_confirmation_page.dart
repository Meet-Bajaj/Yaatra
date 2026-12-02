import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/chip_filter.dart';
import '../../../../core/widgets/empty_state.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../rides/providers/rides_providers.dart';
import '../../data/ride_repository.dart';
import '../../models/ride_option.dart';
import '../../providers/ride_providers.dart';

class RideConfirmationPage extends ConsumerStatefulWidget {
  const RideConfirmationPage({super.key});

  @override
  ConsumerState<RideConfirmationPage> createState() =>
      _RideConfirmationPageState();
}

class _RideConfirmationPageState extends ConsumerState<RideConfirmationPage> {
  int _seats = 1;
  String _paymentMethod = 'WALLET';
  bool _isBooking = false;
  bool _loadingEstimate = true;
  Map<String, dynamic>? _estimate;

  @override
  void initState() {
    super.initState();
    Future.microtask(_loadEstimate);
  }

  Future<void> _loadEstimate() async {
    final option = ref.read(selectedRideOptionProvider);
    if (option == null) return;
    setState(() => _loadingEstimate = true);
    try {
      final est = await ref.read(rideRepositoryProvider).getFareEstimate(
            type: option.type == 'SCHEDULED' ? 'CARPOOL' : 'PROFESSIONAL',
            distanceKm: option.distanceKm ?? 8.0,
            durationMin: ((option.distanceKm ?? 8.0) * 3).round().clamp(10, 90),
            seats: _seats,
            pricePerSeat: option.pricePerSeat,
          );
      if (mounted) {
        setState(() {
          _estimate = est;
          _loadingEstimate = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _loadingEstimate = false);
    }
  }

  Future<void> _book(RideOption option, Map<String, dynamic> params) async {
    setState(() => _isBooking = true);
    try {
      final res = await ref.read(rideRepositoryProvider).bookRide(
            type: option.type,
            instanceId: option.instanceId,
            pickupLat: (params['pickupLat'] as num?)?.toDouble(),
            pickupLng: (params['pickupLng'] as num?)?.toDouble(),
            dropLat: (params['dropLat'] as num?)?.toDouble(),
            dropLng: (params['dropLng'] as num?)?.toDouble(),
            seats: _seats,
            pickupAddress: params['pickupAddress']?.toString() ?? '',
            dropAddress: params['dropAddress']?.toString() ?? '',
            paymentMethod: _paymentMethod,
          );

      ref.invalidate(upcomingRidesProvider);
      if (!mounted) return;
      final trip = res['trip'] as Map?;
      final tripId = (trip?['id'] ?? res['tripId'] ?? res['id'])?.toString();
      if (option.type == 'ON_DEMAND' && tripId != null && tripId.isNotEmpty) {
        context.go('/active-trip/$tripId');
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Ride booked successfully')),
        );
        context.go('/rides/upcoming');
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Booking failed: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _isBooking = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final option = ref.watch(selectedRideOptionProvider);
    final params = ref.watch(rideSearchParamsProvider);

    if (option == null) {
      return Scaffold(
        backgroundColor: AppColors.background,
        appBar: AppBar(title: const Text('Confirm Ride')),
        body: EmptyState(
          icon: Icons.directions_car_outlined,
          title: 'No ride selected',
          subtitle: 'Pick a driver from available options first.',
          actionText: 'Browse Rides',
          onAction: () => context.go('/ride-now'),
        ),
      );
    }

    final maxSeats = (option.availableSeats ?? 3).clamp(1, 3);
    final unitFare = option.pricePerSeat ?? option.estimatedFare ?? 120.0;
    final totalFare = (_estimate?['totalFare'] as num?)?.toDouble() ??
        (option.type == 'SCHEDULED' ? unitFare * _seats : unitFare);
    final baseFare =
        (_estimate?['baseFare'] as num?)?.toDouble() ?? (totalFare * 0.35);
    final distanceFare =
        (_estimate?['distanceFare'] as num?)?.toDouble() ?? (totalFare * 0.55);
    final commission =
        (_estimate?['commission'] as num?)?.toDouble() ?? (totalFare * 0.10);

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(title: const Text('Confirm Ride')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            AppCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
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
                              option.driver?.name ?? 'Yaatra Driver',
                              style: const TextStyle(
                                fontFamily: 'Poppins',
                                fontSize: 16,
                                fontWeight: FontWeight.w600,
                                color: AppColors.textPrimary,
                              ),
                            ),
                            Text(
                              '${option.displayName} • ★ ${(option.driver?.rating ?? 4.8).toStringAsFixed(1)}',
                              style: const TextStyle(
                                fontFamily: 'Poppins',
                                fontSize: 12,
                                color: AppColors.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                      StatusBadge.forStatus(option.type),
                    ],
                  ),
                  const Divider(height: 24),
                  _RouteLine(
                    dotColor: AppColors.success,
                    text: params['pickupAddress']?.toString() ?? 'Pickup',
                  ),
                  const SizedBox(height: 10),
                  _RouteLine(
                    dotColor: AppColors.error,
                    text: params['dropAddress']?.toString() ?? 'Destination',
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            AppCard(
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Seats required',
                        style: TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 15,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      Text(
                        'Adjust for co-passengers',
                        style: TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 12,
                          color: AppColors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                  Row(
                    children: [
                      IconButton(
                        onPressed: _seats > 1
                            ? () {
                                setState(() => _seats--);
                                _loadEstimate();
                              }
                            : null,
                        icon: const Icon(Icons.remove_circle_outline),
                      ),
                      Text(
                        '$_seats',
                        style: AppTheme.tabularNumber.copyWith(
                          fontSize: 18,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      IconButton(
                        onPressed: _seats < maxSeats
                            ? () {
                                setState(() => _seats++);
                                _loadEstimate();
                              }
                            : null,
                        icon: const Icon(Icons.add_circle_outline),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            AppCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Payment Method',
                    style: TextStyle(
                      fontFamily: 'Poppins',
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      ChipFilter(
                        label: 'Yaatra Wallet',
                        icon: Icons.account_balance_wallet_outlined,
                        isSelected: _paymentMethod == 'WALLET',
                        onTap: () =>
                            setState(() => _paymentMethod = 'WALLET'),
                      ),
                      ChipFilter(
                        label: 'UPI',
                        icon: Icons.qr_code_2_outlined,
                        isSelected: _paymentMethod == 'UPI',
                        onTap: () => setState(() => _paymentMethod = 'UPI'),
                      ),
                      ChipFilter(
                        label: 'Cash',
                        icon: Icons.payments_outlined,
                        isSelected: _paymentMethod == 'CASH',
                        onTap: () => setState(() => _paymentMethod = 'CASH'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            AppCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Fare Breakdown',
                        style: TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 15,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      if (_loadingEstimate)
                        const SizedBox(
                          width: 14,
                          height: 14,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  _FareRow(label: 'Base fare', amount: baseFare),
                  const SizedBox(height: 8),
                  _FareRow(label: 'Distance & seat fare', amount: distanceFare),
                  const SizedBox(height: 8),
                  _FareRow(label: 'Platform fee', amount: commission),
                  const Divider(height: 22),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Total',
                        style: TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      Text(
                        Formatters.currency(totalFare),
                        style: AppTheme.tabularNumber.copyWith(
                          fontSize: 20,
                          fontWeight: FontWeight.w700,
                          color: AppColors.primary,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            PrimaryButton(
              text: 'Confirm & Book (${Formatters.currency(totalFare)})',
              isLoading: _isBooking,
              onPressed: () => _book(option, params),
            ),
          ],
        ),
      ),
    );
  }
}

class _RouteLine extends StatelessWidget {
  final Color dotColor;
  final String text;
  const _RouteLine({required this.dotColor, required this.text});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Icon(Icons.circle, size: 9, color: dotColor),
        const SizedBox(width: 10),
        Expanded(
          child: Text(
            text,
            style: const TextStyle(
              fontFamily: 'Poppins',
              fontSize: 13,
              color: AppColors.textPrimary,
            ),
          ),
        ),
      ],
    );
  }
}

class _FareRow extends StatelessWidget {
  final String label;
  final double amount;
  const _FareRow({required this.label, required this.amount});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontFamily: 'Poppins',
            fontSize: 13,
            color: AppColors.textSecondary,
          ),
        ),
        Text(
          Formatters.currency(amount),
          style: AppTheme.tabularNumber.copyWith(
            fontSize: 13,
            color: AppColors.textPrimary,
          ),
        ),
      ],
    );
  }
}
