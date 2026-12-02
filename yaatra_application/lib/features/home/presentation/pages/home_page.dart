import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../auth/models/user_model.dart';
import '../../../auth/providers/auth_providers.dart';
import '../../../driver/data/driver_repository.dart';
import '../../../driver/providers/driver_providers.dart';
import '../../../notifications/providers/notifications_providers.dart';
import '../../../rides/providers/rides_providers.dart';
import '../../../wallet/providers/wallet_providers.dart';

class HomePage extends ConsumerStatefulWidget {
  const HomePage({super.key});

  @override
  ConsumerState<HomePage> createState() => _HomePageState();
}

class _HomePageState extends ConsumerState<HomePage> {
  bool _togglingDriver = false;

  String _greeting() {
    final hour = DateTime.now().hour;
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  Future<void> _toggleDriverOnline(bool goOnline) async {
    setState(() => _togglingDriver = true);
    try {
      final repo = ref.read(driverRepositoryProvider);
      if (goOnline) {
        double lat = 12.9716;
        double lng = 77.5946;
        try {
          final perm = await Geolocator.checkPermission();
          if (perm == LocationPermission.always ||
              perm == LocationPermission.whileInUse) {
            final pos = await Geolocator.getCurrentPosition();
            lat = pos.latitude;
            lng = pos.longitude;
          }
        } catch (_) {}
        await repo.goOnline(lat: lat, lng: lng, zone: 'City Center');
      } else {
        await repo.goOffline();
      }
      ref.invalidate(driverProfileProvider);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not update driver status: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _togglingDriver = false);
    }
  }

  Future<void> _showRoleSwitcher(UserModel user) async {
    const options = [
      ('RIDER', 'Rider only'),
      ('DRIVER', 'Driver only'),
      ('BOTH', 'Rider & Driver'),
    ];

    await showModalBottomSheet<void>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 14, 20, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Switch active mode',
                style: TextStyle(
                  fontFamily: 'Poppins',
                  fontSize: 18,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: 12),
              ...options.map((item) {
                final selected = user.primaryRole == item.$1;
                return ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(
                    item.$2,
                    style: const TextStyle(
                      fontFamily: 'Poppins',
                      fontSize: 15,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  trailing: Icon(
                    selected
                        ? Icons.check_circle
                        : Icons.radio_button_unchecked,
                    color: selected ? AppColors.primary : AppColors.textMuted,
                  ),
                  onTap: () async {
                    Navigator.pop(ctx);
                    try {
                      await ref.read(authProvider.notifier).setRole(item.$1);
                    } catch (e) {
                      if (mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text('Role update failed: $e')),
                        );
                      }
                    }
                  },
                );
              }),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final userAsync = ref.watch(currentUserProvider);
    final user = userAsync.valueOrNull;
    final upcomingAsync = ref.watch(upcomingRidesProvider);
    final walletAsync = ref.watch(walletProvider);
    final notifAsync = ref.watch(notificationsProvider);
    final places = ref.watch(savedPlacesProvider).valueOrNull ?? [];
    final driverProfile =
        user?.isDriver == true ? ref.watch(driverProfileProvider).valueOrNull : null;

    final unreadCount =
        (notifAsync.valueOrNull ?? []).where((n) => n.isUnread).length;

    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () async {
            ref.invalidate(currentUserProvider);
            ref.invalidate(upcomingRidesProvider);
            ref.invalidate(walletProvider);
            ref.invalidate(notificationsProvider);
            if (user?.isDriver == true) ref.invalidate(driverProfileProvider);
          },
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildTopBar(context, user, walletAsync.valueOrNull?.balance, unreadCount),
                const SizedBox(height: 20),
                if (user?.isDriver == true) ...[
                  _buildDriverPanel(driverProfile),
                  const SizedBox(height: 20),
                ],
                if (user?.isRider ?? true) ...[
                  _buildSearchHero(context, places),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: _ActionTile(
                          icon: Icons.bolt_rounded,
                          title: 'Ride Now',
                          subtitle: 'On-demand pickup',
                          onTap: () => context.push('/ride-now'),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _ActionTile(
                          icon: Icons.event_repeat_rounded,
                          title: 'Plan Commute',
                          subtitle: 'Daily shared rides',
                          onTap: () => context.push('/plan-commute'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                ],
                SectionHeader(
                  title: 'Upcoming Activity',
                  actionText: 'All Rides',
                  onAction: () => context.push('/rides/upcoming'),
                ),
                const SizedBox(height: 8),
                upcomingAsync.when(
                  loading: () => const AppCard(
                    child: SizedBox(
                      height: 60,
                      child: Center(
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                    ),
                  ),
                  error: (_, _) => AppCard(
                    onTap: () => ref.invalidate(upcomingRidesProvider),
                    child: const Text(
                      'Could not load upcoming rides. Tap to retry.',
                      style: TextStyle(color: AppColors.textSecondary),
                    ),
                  ),
                  data: (upcoming) {
                    if (upcoming.trips.isNotEmpty) {
                      final trip = upcoming.trips.first;
                      return AppCard(
                        onTap: () => context.push('/active-trip/${trip.id}'),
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
                                    fontSize: 16,
                                    fontWeight: FontWeight.w700,
                                    color: AppColors.primary,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 10),
                            Text(
                              '${trip.pickupAddress} -> ${trip.dropAddress}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontFamily: 'Poppins',
                                fontSize: 14,
                                fontWeight: FontWeight.w500,
                                color: AppColors.textPrimary,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              'Tap to track live trip with ${trip.driverName}',
                              style: const TextStyle(
                                fontFamily: 'Poppins',
                                fontSize: 12,
                                color: AppColors.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      );
                    }

                    if (upcoming.bookings.isNotEmpty) {
                      final booking = upcoming.bookings.first;
                      return AppCard(
                        onTap: () => context.push('/rides/upcoming'),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text(
                                    'Scheduled Commute Confirmed',
                                    style: TextStyle(
                                      fontFamily: 'Poppins',
                                      fontSize: 14,
                                      fontWeight: FontWeight.w600,
                                      color: AppColors.textPrimary,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    '${booking.seatCount} seat(s) • ₹${booking.fareTotal}',
                                    style: const TextStyle(
                                      fontFamily: 'Poppins',
                                      fontSize: 12,
                                      color: AppColors.textSecondary,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const Icon(
                              Icons.chevron_right,
                              color: AppColors.textMuted,
                            ),
                          ],
                        ),
                      );
                    }

                    return AppCard(
                      child: Row(
                        children: [
                          Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: AppColors.surfaceElevated,
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: const Icon(
                              Icons.route_outlined,
                              color: AppColors.textSecondary,
                            ),
                          ),
                          const SizedBox(width: 12),
                          const Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'No active rides right now',
                                  style: TextStyle(
                                    fontFamily: 'Poppins',
                                    fontSize: 14,
                                    fontWeight: FontWeight.w600,
                                    color: AppColors.textPrimary,
                                  ),
                                ),
                                Text(
                                  'Book an instant ride or schedule your daily commute.',
                                  style: TextStyle(
                                    fontFamily: 'Poppins',
                                    fontSize: 12,
                                    color: AppColors.textSecondary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
                const SizedBox(height: 20),
                const SectionHeader(title: 'Quick Access'),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: _MiniShortcut(
                        icon: Icons.calendar_today_outlined,
                        label: 'Schedules',
                        onTap: () => context.push('/rides/schedules'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _MiniShortcut(
                        icon: Icons.shield_outlined,
                        label: 'Safety SOS',
                        onTap: () => context.push('/safety'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _MiniShortcut(
                        icon: Icons.history_rounded,
                        label: 'History',
                        onTap: () => context.push('/rides/history'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildTopBar(
    BuildContext context,
    UserModel? user,
    double? walletBalance,
    int unreadCount,
  ) {
    return Row(
      children: [
        Container(
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            color: AppColors.primary,
            borderRadius: BorderRadius.circular(12),
          ),
          child: const Icon(
            Icons.directions_car_rounded,
            size: 22,
            color: AppColors.onPrimary,
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '${_greeting()}, ${user?.name?.split(' ').first ?? 'Traveler'}',
                style: const TextStyle(
                  fontFamily: 'Poppins',
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textPrimary,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
              if (user != null)
                GestureDetector(
                  onTap: () => _showRoleSwitcher(user),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        '${user.primaryRole} mode',
                        style: const TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 12,
                          color: AppColors.textSecondary,
                        ),
                      ),
                      const SizedBox(width: 4),
                      const Icon(
                        Icons.expand_more,
                        size: 14,
                        color: AppColors.textSecondary,
                      ),
                    ],
                  ),
                ),
            ],
          ),
        ),
        if (walletBalance != null)
          GestureDetector(
            onTap: () => context.go('/wallet'),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: AppColors.surfaceElevated,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: AppColors.border),
              ),
              child: Text(
                Formatters.currency(walletBalance),
                style: AppTheme.tabularNumber.copyWith(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textPrimary,
                ),
              ),
            ),
          ),
        const SizedBox(width: 6),
        Stack(
          children: [
            IconButton(
              onPressed: () => context.go('/notifications'),
              icon: const Icon(Icons.notifications_outlined),
            ),
            if (unreadCount > 0)
              Positioned(
                right: 10,
                top: 10,
                child: Container(
                  width: 8,
                  height: 8,
                  decoration: const BoxDecoration(
                    color: AppColors.error,
                    shape: BoxShape.circle,
                  ),
                ),
              ),
          ],
        ),
      ],
    );
  }

  Widget _buildDriverPanel(dynamic driverProfile) {
    final isOnline = driverProfile?.isOnline == true;
    return AppCard(
      color: AppColors.surface,
      borderColor: isOnline ? AppColors.success.withValues(alpha: 0.45) : null,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          decoration: BoxDecoration(
                            color: isOnline
                                ? AppColors.success
                                : AppColors.textMuted,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Text(
                          isOnline ? 'You are Online' : 'Driver Offline',
                          style: const TextStyle(
                            fontFamily: 'Poppins',
                            fontSize: 15,
                            fontWeight: FontWeight.w600,
                            color: AppColors.textPrimary,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 2),
                    Text(
                      isOnline
                          ? 'Receiving nearby ride requests'
                          : 'Go online or publish a commute seat',
                      style: const TextStyle(
                        fontFamily: 'Poppins',
                        fontSize: 12,
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              Switch(
                value: isOnline,
                onChanged: _togglingDriver ? null : _toggleDriverOnline,
              ),
            ],
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: _MiniShortcut(
                  icon: Icons.add_road_rounded,
                  label: 'Offer Seat',
                  onTap: () => context.push('/driver/offer'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _MiniShortcut(
                  icon: Icons.inbox_outlined,
                  label: 'Requests',
                  onTap: () => context.push('/driver/requests'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _MiniShortcut(
                  icon: Icons.list_alt_outlined,
                  label: 'My Offers',
                  onTap: () => context.push('/driver/offers'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _MiniShortcut(
                  icon: Icons.payments_outlined,
                  label: 'Earnings',
                  onTap: () => context.push('/driver/earnings'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildSearchHero(BuildContext context, List places) {
    return AppCard(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Where are you heading?',
            style: TextStyle(
              fontFamily: 'Poppins',
              fontSize: 17,
              fontWeight: FontWeight.w600,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 12),
          InkWell(
            onTap: () => context.push('/ride-now'),
            borderRadius: BorderRadius.circular(14),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
              decoration: BoxDecoration(
                color: AppColors.surfaceElevated,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AppColors.border),
              ),
              child: const Row(
                children: [
                  Icon(Icons.search_rounded, color: AppColors.textSecondary),
                  SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'Enter pickup & destination...',
                      style: TextStyle(
                        fontFamily: 'Poppins',
                        fontSize: 14,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ),
                  Icon(
                    Icons.arrow_forward_rounded,
                    size: 18,
                    color: AppColors.textSecondary,
                  ),
                ],
              ),
            ),
          ),
          if (places.isNotEmpty) ...[
            const SizedBox(height: 12),
            SizedBox(
              height: 36,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: places.length + 1,
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (_, idx) {
                  if (idx == places.length) {
                    return ActionChip(
                      avatar: const Icon(Icons.add, size: 15),
                      label: const Text('Add'),
                      onPressed: () => context.push('/profile/places'),
                    );
                  }
                  final place = places[idx];
                  return ActionChip(
                    avatar: const Icon(Icons.bookmark_outline, size: 15),
                    label: Text(place.label),
                    onPressed: () => context.push('/ride-now'),
                  );
                },
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _ActionTile extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  const _ActionTile({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return AppCard(
      onTap: onTap,
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: AppColors.surfaceElevated,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, size: 20, color: AppColors.textPrimary),
          ),
          const SizedBox(height: 12),
          Text(
            title,
            style: const TextStyle(
              fontFamily: 'Poppins',
              fontSize: 15,
              fontWeight: FontWeight.w600,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            subtitle,
            style: const TextStyle(
              fontFamily: 'Poppins',
              fontSize: 12,
              color: AppColors.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}

class _MiniShortcut extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _MiniShortcut({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return AppCard(
      onTap: onTap,
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 12),
      child: Column(
        children: [
          Icon(icon, size: 20, color: AppColors.textPrimary),
          const SizedBox(height: 6),
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontFamily: 'Poppins',
              fontSize: 11,
              fontWeight: FontWeight.w500,
              color: AppColors.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}
