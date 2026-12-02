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
import '../../../rides/models/trip.dart';
import '../../../rides/providers/rides_providers.dart';
import '../../../rides/data/rides_repository.dart';
import '../../../safety/data/safety_repository.dart';

class ActiveTripPage extends ConsumerStatefulWidget {
  final String tripId;
  const ActiveTripPage({super.key, required this.tripId});

  @override
  ConsumerState<ActiveTripPage> createState() => _ActiveTripPageState();
}

class _ActiveTripPageState extends ConsumerState<ActiveTripPage> {
  Timer? _pollTimer;
  bool _ratedPrompted = false;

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

  Future<void> _callDriver(Trip trip) async {
    final phone = trip.driver?['phone']?.toString();
    if (phone == null || phone.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Driver phone number unavailable')),
      );
      return;
    }
    final uri = Uri(scheme: 'tel', path: phone);
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri);
    }
  }

  Future<void> _shareTrip() async {
    try {
      await ref.read(safetyRepositoryProvider).shareTrip(widget.tripId);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Live trip tracking link shared with trusted contacts'),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not share trip: $e')),
        );
      }
    }
  }

  Future<void> _triggerSos() async {
    final confirm = await showConfirmSheet(
      context,
      title: 'Send Emergency SOS?',
      message:
          'This immediately alerts your emergency contacts and Yaatra safety support.',
      confirmLabel: 'Send SOS',
      isDestructive: true,
    );
    if (!confirm) return;
    try {
      await ref.read(safetyRepositoryProvider).triggerEmergency();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('SOS alert sent to safety support')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('SOS failed: $e')),
        );
      }
    }
  }

  Future<void> _cancelTrip() async {
    final confirm = await showConfirmSheet(
      context,
      title: 'Cancel trip?',
      message: 'Cancellation fees may apply if a driver is already arriving.',
      confirmLabel: 'Cancel Trip',
      isDestructive: true,
    );
    if (!confirm) return;
    try {
      await ref.read(ridesRepositoryProvider).cancelRide(widget.tripId);
      ref.invalidate(tripDetailProvider(widget.tripId));
      ref.invalidate(upcomingRidesProvider);
      if (mounted) context.go('/rides/upcoming');
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not cancel trip: $e')),
        );
      }
    }
  }

  Future<void> _showRatingSheet(Trip trip) async {
    if (trip.driverId == null) return;
    int score = 5;
    final commentCtrl = TextEditingController();
    bool submitting = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => SafeArea(
          child: Padding(
            padding: EdgeInsets.fromLTRB(
              20,
              14,
              20,
              20 + MediaQuery.of(ctx).viewInsets.bottom,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Rate your ride with ${trip.driverName}',
                  style: const TextStyle(
                    fontFamily: 'Poppins',
                    fontSize: 18,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: List.generate(5, (i) {
                    final star = i + 1;
                    return IconButton(
                      onPressed: () => setModalState(() => score = star),
                      icon: Icon(
                        star <= score ? Icons.star : Icons.star_border,
                        size: 34,
                        color: star <= score
                            ? AppColors.warning
                            : AppColors.textMuted,
                      ),
                    );
                  }),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: commentCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    hintText: 'Add a quick note (optional)',
                  ),
                ),
                const SizedBox(height: 16),
                PrimaryButton(
                  text: 'Submit Rating',
                  isLoading: submitting,
                  onPressed: () async {
                    setModalState(() => submitting = true);
                    try {
                      await ref.read(safetyRepositoryProvider).submitRating(
                            revieweeId: trip.driverId!,
                            tripId: trip.id,
                            score: score,
                            comment: commentCtrl.text.trim().isNotEmpty
                                ? commentCtrl.text.trim()
                                : null,
                          );
                      if (ctx.mounted) Navigator.pop(ctx);
                      if (mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Thanks for rating!')),
                        );
                      }
                    } catch (e) {
                      setModalState(() => submitting = false);
                      if (mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text('Rating failed: $e')),
                        );
                      }
                    }
                  },
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final tripAsync = ref.watch(tripDetailProvider(widget.tripId));

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Live Trip'),
        actions: [
          IconButton(
            onPressed: _triggerSos,
            icon: const Icon(Icons.sos, color: AppColors.errorText),
            tooltip: 'Emergency SOS',
          ),
          IconButton(
            onPressed: () => ref.invalidate(tripDetailProvider(widget.tripId)),
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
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
            if (trip.status == 'COMPLETED' && !_ratedPrompted) {
              _ratedPrompted = true;
              WidgetsBinding.instance.addPostFrameCallback((_) {
                if (mounted) _showRatingSheet(trip);
              });
            }
          }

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
                              fontSize: 18,
                              fontWeight: FontWeight.w700,
                              color: AppColors.primary,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      _StepIndicator(status: trip.status),
                      const Divider(height: 24),
                      Text(
                        'Pickup: ${trip.pickupAddress}',
                        style: const TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 13,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Drop: ${trip.dropAddress}',
                        style: const TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 13,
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
                              trip.driver != null
                                  ? trip.driverName
                                  : 'Matching nearby driver...',
                              style: const TextStyle(
                                fontFamily: 'Poppins',
                                fontSize: 15,
                                fontWeight: FontWeight.w600,
                                color: AppColors.textPrimary,
                              ),
                            ),
                            Text(
                              trip.driver != null
                                  ? 'Verified driver'
                                  : 'Searching for closest match',
                              style: const TextStyle(
                                fontFamily: 'Poppins',
                                fontSize: 12,
                                color: AppColors.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                      IconButton(
                        onPressed: () => _callDriver(trip),
                        icon: const Icon(Icons.call_outlined),
                      ),
                      IconButton(
                        onPressed: _shareTrip,
                        icon: const Icon(Icons.share_outlined),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 20),
                if (trip.status == 'COMPLETED')
                  PrimaryButton(
                    text: 'Rate Driver',
                    icon: Icons.star_outline,
                    onPressed: () => _showRatingSheet(trip),
                  )
                else if (trip.status != 'CANCELLED')
                  PrimaryButton(
                    text: 'Cancel Trip',
                    isOutlined: true,
                    foregroundColor: AppColors.errorText,
                    onPressed: _cancelTrip,
                  ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class _StepIndicator extends StatelessWidget {
  final String status;
  const _StepIndicator({required this.status});

  static const _steps = [
    'SEARCHING',
    'DRIVER_ASSIGNED',
    'ARRIVING',
    'IN_PROGRESS',
    'COMPLETED',
  ];

  @override
  Widget build(BuildContext context) {
    final activeIdx = _steps.indexOf(status.toUpperCase());
    return Row(
      children: List.generate(_steps.length, (i) {
        final reached = activeIdx >= i;
        return Expanded(
          child: Container(
            height: 4,
            margin: EdgeInsets.only(right: i < _steps.length - 1 ? 6 : 0),
            decoration: BoxDecoration(
              color: reached ? AppColors.primary : AppColors.surfaceElevated,
              borderRadius: BorderRadius.circular(2),
            ),
          ),
        );
      }),
    );
  }
}
