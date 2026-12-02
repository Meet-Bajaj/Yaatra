import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/chip_filter.dart';
import '../../../../core/widgets/empty_state.dart';
import '../../../../core/widgets/error_state.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../../core/widgets/skeleton.dart';
import '../../../../core/widgets/trust_badge.dart';
import '../../../ride_now/data/ride_repository.dart';
import '../../../rides/providers/rides_providers.dart';
import '../../data/plan_commute_repository.dart';

class ScheduledMatchesPage extends ConsumerStatefulWidget {
  const ScheduledMatchesPage({super.key});

  @override
  ConsumerState<ScheduledMatchesPage> createState() =>
      _ScheduledMatchesPageState();
}

class _ScheduledMatchesPageState extends ConsumerState<ScheduledMatchesPage> {
  bool _isLoading = true;
  String? _error;
  List<Map<String, dynamic>> _matches = [];
  String _filter = 'all';

  @override
  void initState() {
    super.initState();
    Future.microtask(_loadMatches);
  }

  Future<void> _loadMatches() async {
    final params = ref.read(commuteSearchParamsProvider);
    if (params.isEmpty) {
      setState(() {
        _isLoading = false;
        _matches = [];
      });
      return;
    }

    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      final results =
          await ref.read(planCommuteRepositoryProvider).findMatches(
                pickupLat: (params['pickupLat'] as num).toDouble(),
                pickupLng: (params['pickupLng'] as num).toDouble(),
                dropLat: (params['dropLat'] as num).toDouble(),
                dropLng: (params['dropLng'] as num).toDouble(),
                date: params['date'] as String?,
                time: params['time'] as String?,
              );
      if (mounted) {
        setState(() {
          _matches = results;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString().replaceFirst('Exception: ', '');
          _isLoading = false;
        });
      }
    }
  }

  List<Map<String, dynamic>> get _filteredMatches {
    var list = List<Map<String, dynamic>>.from(_matches);
    if (_filter == 'womenOnly') {
      list = list.where((m) => m['womenOnly'] == true).toList();
    } else if (_filter == 'lowest') {
      list.sort((a, b) => ((a['pricePerSeat'] as num?) ?? 0)
          .compareTo((b['pricePerSeat'] as num?) ?? 0));
    }
    return list;
  }

  Future<void> _showConfirmSheet(Map<String, dynamic> match) async {
    final params = ref.read(commuteSearchParamsProvider);
    final driver = match['driver'] as Map? ?? {};
    final schedule = match['schedule'] as Map? ?? {};
    final maxSeats = ((match['availableSeats'] as num?) ?? 1).toInt().clamp(1, 3);
    final pricePerSeat = ((match['pricePerSeat'] as num?) ?? 0).toDouble();

    int seats = 1;
    String paymentMethod = 'WALLET';
    bool isBooking = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) {
          final totalFare = pricePerSeat * seats;
          return SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 14, 20, 20),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Center(
                    child: Container(
                      width: 36,
                      height: 4,
                      decoration: BoxDecoration(
                        color: AppColors.borderStrong,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Book seat with ${driver['name'] ?? 'Driver'}',
                    style: const TextStyle(
                      fontFamily: 'Poppins',
                      fontSize: 18,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Departure ${schedule['departureTime'] ?? '--:--'} • ${params['pickupAddress'] ?? ''} -> ${params['dropAddress'] ?? ''}',
                    style: const TextStyle(
                      fontFamily: 'Poppins',
                      fontSize: 13,
                      color: AppColors.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Seats',
                        style: TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 14,
                          fontWeight: FontWeight.w500,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      Row(
                        children: [
                          IconButton(
                            onPressed: seats > 1
                                ? () => setModalState(() => seats--)
                                : null,
                            icon: const Icon(Icons.remove_circle_outline),
                          ),
                          Text(
                            '$seats',
                            style: AppTheme.tabularNumber.copyWith(
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                              color: AppColors.textPrimary,
                            ),
                          ),
                          IconButton(
                            onPressed: seats < maxSeats
                                ? () => setModalState(() => seats++)
                                : null,
                            icon: const Icon(Icons.add_circle_outline),
                          ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Payment method',
                    style: TextStyle(
                      fontFamily: 'Poppins',
                      fontSize: 13,
                      color: AppColors.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    children: ['WALLET', 'UPI', 'CASH'].map((method) {
                      return ChipFilter(
                        label: method,
                        isSelected: paymentMethod == method,
                        onTap: () =>
                            setModalState(() => paymentMethod = method),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Total Fare',
                        style: TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 14,
                          color: AppColors.textSecondary,
                        ),
                      ),
                      Text(
                        Formatters.currency(totalFare),
                        style: AppTheme.tabularNumber.copyWith(
                          fontSize: 20,
                          fontWeight: FontWeight.w700,
                          color: AppColors.textPrimary,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 18),
                  PrimaryButton(
                    text: 'Confirm Booking',
                    isLoading: isBooking,
                    onPressed: () async {
                      setModalState(() => isBooking = true);
                      try {
                        await ref.read(rideRepositoryProvider).bookRide(
                              type: 'SCHEDULED',
                              instanceId: match['instanceId']?.toString(),
                              seats: seats,
                              paymentMethod: paymentMethod,
                              pickupAddress:
                                  params['pickupAddress']?.toString() ?? '',
                              dropAddress:
                                  params['dropAddress']?.toString() ?? '',
                              pickupLat:
                                  (params['pickupLat'] as num?)?.toDouble(),
                              pickupLng:
                                  (params['pickupLng'] as num?)?.toDouble(),
                              dropLat: (params['dropLat'] as num?)?.toDouble(),
                              dropLng: (params['dropLng'] as num?)?.toDouble(),
                            );
                        ref.invalidate(upcomingRidesProvider);
                        ref.invalidate(mySchedulesProvider);
                        if (!mounted || !ctx.mounted) return;
                        Navigator.pop(ctx);
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content: Text('Scheduled ride booked!'),
                          ),
                        );
                        context.go('/rides/upcoming');
                      } catch (e) {
                        setModalState(() => isBooking = false);
                        if (mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text('Booking failed: $e')),
                          );
                        }
                      }
                    },
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final matches = _filteredMatches;

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Commute Matches'),
        actions: [
          IconButton(
            onPressed: _loadMatches,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: _isLoading
          ? ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: 3,
              separatorBuilder: (_, _) => const SizedBox(height: 12),
              itemBuilder: (_, _) => SkeletonLoader.card(),
            )
          : _error != null
              ? ErrorState(
                  title: 'Could not find matches',
                  subtitle: _error!,
                  actionText: 'Retry',
                  onAction: _loadMatches,
                )
              : Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
                      child: Row(
                        children: [
                          ChipFilter(
                            label: 'All (${_matches.length})',
                            isSelected: _filter == 'all',
                            onTap: () => setState(() => _filter = 'all'),
                          ),
                          const SizedBox(width: 8),
                          ChipFilter(
                            label: 'Lowest fare',
                            isSelected: _filter == 'lowest',
                            onTap: () => setState(() => _filter = 'lowest'),
                          ),
                          const SizedBox(width: 8),
                          ChipFilter(
                            label: 'Women only',
                            isSelected: _filter == 'womenOnly',
                            onTap: () => setState(() => _filter = 'womenOnly'),
                          ),
                        ],
                      ),
                    ),
                    Expanded(
                      child: matches.isEmpty
                          ? EmptyState(
                              icon: Icons.commute_outlined,
                              title: 'No matching commutes found',
                              subtitle:
                                  'Try adjusting your departure time or route.',
                              actionText: 'Modify Search',
                              onAction: () => context.pop(),
                            )
                          : RefreshIndicator(
                              onRefresh: _loadMatches,
                              child: ListView.separated(
                                padding: const EdgeInsets.all(16),
                                itemCount: matches.length,
                                separatorBuilder: (_, _) =>
                                    const SizedBox(height: 12),
                                itemBuilder: (_, index) {
                                  final m = matches[index];
                                  final driver = m['driver'] as Map? ?? {};
                                  final vehicle = m['vehicle'] as Map? ?? {};
                                  final schedule =
                                      m['schedule'] as Map? ?? {};
                                  final price =
                                      ((m['pricePerSeat'] as num?) ?? 0)
                                          .toDouble();
                                  final seats =
                                      ((m['availableSeats'] as num?) ?? 0)
                                          .toInt();
                                  final rating =
                                      ((driver['rating'] as num?) ?? 4.8)
                                          .toDouble();
                                  final vehicleLabel = [
                                    vehicle['color'],
                                    vehicle['make'],
                                    vehicle['model'],
                                  ]
                                      .where((e) =>
                                          e != null && e.toString().isNotEmpty)
                                      .join(' ');

                                  return AppCard(
                                    onTap: seats > 0
                                        ? () => _showConfirmSheet(m)
                                        : null,
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Row(
                                          children: [
                                            CircleAvatar(
                                              radius: 20,
                                              backgroundColor:
                                                  AppColors.surfaceElevated,
                                              child: const Icon(
                                                Icons.person,
                                                size: 20,
                                                color: AppColors.textSecondary,
                                              ),
                                            ),
                                            const SizedBox(width: 12),
                                            Expanded(
                                              child: Column(
                                                crossAxisAlignment:
                                                    CrossAxisAlignment.start,
                                                children: [
                                                  Row(
                                                    children: [
                                                      Flexible(
                                                        child: Text(
                                                          driver['name']
                                                                  ?.toString() ??
                                                              'Verified Driver',
                                                          style: const TextStyle(
                                                            fontFamily:
                                                                'Poppins',
                                                            fontSize: 15,
                                                            fontWeight:
                                                                FontWeight.w600,
                                                            color: AppColors
                                                                .textPrimary,
                                                          ),
                                                          overflow: TextOverflow
                                                              .ellipsis,
                                                        ),
                                                      ),
                                                      const SizedBox(width: 8),
                                                      const TrustBadge.carpool(),
                                                      if (m['womenOnly'] ==
                                                          true) ...[
                                                        const SizedBox(width: 6),
                                                        const TrustBadge.womenOnly(),
                                                      ],
                                                    ],
                                                  ),
                                                  const SizedBox(height: 2),
                                                  Text(
                                                    vehicleLabel.isNotEmpty
                                                        ? '$vehicleLabel • ★ ${rating.toStringAsFixed(1)}'
                                                        : '★ ${rating.toStringAsFixed(1)}',
                                                    style: const TextStyle(
                                                      fontFamily: 'Poppins',
                                                      fontSize: 12,
                                                      color: AppColors
                                                          .textSecondary,
                                                    ),
                                                  ),
                                                ],
                                              ),
                                            ),
                                            Column(
                                              crossAxisAlignment:
                                                  CrossAxisAlignment.end,
                                              children: [
                                                Text(
                                                  Formatters.currency(price),
                                                  style: AppTheme.tabularNumber
                                                      .copyWith(
                                                    fontSize: 18,
                                                    fontWeight: FontWeight.w700,
                                                    color: AppColors.primary,
                                                  ),
                                                ),
                                                const Text(
                                                  'per seat',
                                                  style: TextStyle(
                                                    fontFamily: 'Poppins',
                                                    fontSize: 11,
                                                    color: AppColors.textMuted,
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ],
                                        ),
                                        const SizedBox(height: 12),
                                        Row(
                                          mainAxisAlignment:
                                              MainAxisAlignment.spaceBetween,
                                          children: [
                                            Text(
                                              'Departs ${schedule['departureTime'] ?? '--:--'}'
                                              '${schedule['date'] != null ? ' • ${schedule['date'].toString().split('T').first}' : ''}',
                                              style: const TextStyle(
                                                fontFamily: 'Poppins',
                                                fontSize: 12,
                                                color: AppColors.textSecondary,
                                              ),
                                            ),
                                            Text(
                                              '$seats ${seats == 1 ? 'seat' : 'seats'} left',
                                              style: const TextStyle(
                                                fontFamily: 'Poppins',
                                                fontSize: 12,
                                                fontWeight: FontWeight.w600,
                                                color: AppColors.successText,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  );
                                },
                              ),
                            ),
                    ),
                  ],
                ),
    );
  }
}
