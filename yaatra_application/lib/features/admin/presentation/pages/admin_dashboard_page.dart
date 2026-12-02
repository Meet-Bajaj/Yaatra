import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/error_state.dart';
import '../../../../core/widgets/skeleton.dart';
import '../../data/admin_repository.dart';

class AdminDashboardPage extends ConsumerWidget {
  const AdminDashboardPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final statsAsync = ref.watch(adminStatsProvider);

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Admin Console'),
        actions: [
          IconButton(
            onPressed: () => ref.invalidate(adminStatsProvider),
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: statsAsync.when(
        loading: () => ListView.separated(
          padding: const EdgeInsets.all(16),
          itemCount: 3,
          separatorBuilder: (_, _) => const SizedBox(height: 12),
          itemBuilder: (_, _) => SkeletonLoader.card(),
        ),
        error: (err, _) => ErrorState(
          title: 'Could not load admin metrics',
          subtitle: err.toString(),
          actionText: 'Retry',
          onAction: () => ref.invalidate(adminStatsProvider),
        ),
        data: (stats) {
          final totalUsers =
              (stats['totalUsers'] ?? stats['usersCount'] ?? 0).toString();
          final activeTrips =
              (stats['activeTrips'] ?? stats['tripsCount'] ?? 0).toString();
          final pendingKyc =
              (stats['pendingKyc'] ?? stats['pendingDocs'] ?? 0).toString();
          final openDisputes =
              (stats['openDisputes'] ?? stats['disputesCount'] ?? 0).toString();
          final revenue =
              double.tryParse((stats['totalRevenue'] ?? stats['revenue'] ?? 0).toString()) ??
                  0;

          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(adminStatsProvider),
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                GridView.count(
                  crossAxisCount: 2,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  mainAxisSpacing: 12,
                  crossAxisSpacing: 12,
                  childAspectRatio: 1.5,
                  children: [
                    _StatCard(
                      label: 'Total Users',
                      value: totalUsers,
                      icon: Icons.people_outline,
                      color: AppColors.infoText,
                    ),
                    _StatCard(
                      label: 'Active Rides',
                      value: activeTrips,
                      icon: Icons.directions_car_outlined,
                      color: AppColors.successText,
                    ),
                    _StatCard(
                      label: 'Pending KYC',
                      value: pendingKyc,
                      icon: Icons.verified_user_outlined,
                      color: AppColors.warningText,
                    ),
                    _StatCard(
                      label: 'Open Disputes',
                      value: openDisputes,
                      icon: Icons.gavel_outlined,
                      color: AppColors.errorText,
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                AppCard(
                  color: AppColors.surfaceElevated,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Platform Revenue',
                            style: TextStyle(
                              fontFamily: 'Poppins',
                              fontSize: 13,
                              color: AppColors.textSecondary,
                            ),
                          ),
                          SizedBox(height: 2),
                          Text(
                            'Total settled commissions',
                            style: TextStyle(
                              fontFamily: 'Poppins',
                              fontSize: 11,
                              color: AppColors.textMuted,
                            ),
                          ),
                        ],
                      ),
                      Text(
                        Formatters.currency(revenue),
                        style: AppTheme.tabularNumber.copyWith(
                          fontSize: 22,
                          fontWeight: FontWeight.w700,
                          color: AppColors.primary,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 22),
                const SectionHeader(title: 'Operations'),
                const SizedBox(height: 10),
                _NavTile(
                  icon: Icons.people_outline,
                  title: 'User Management',
                  subtitle: 'Search users, inspect roles & suspend/activate accounts',
                  onTap: () => context.go('/admin/users'),
                ),
                const SizedBox(height: 10),
                _NavTile(
                  icon: Icons.verified_user_outlined,
                  title: 'KYC Verification Queue',
                  subtitle: 'Approve or reject driver & identity documents',
                  onTap: () => context.go('/admin/verification'),
                ),
                const SizedBox(height: 10),
                _NavTile(
                  icon: Icons.gavel_outlined,
                  title: 'Disputes & Reports',
                  subtitle: 'Resolve payment disputes & issue refunds or splits',
                  onTap: () => context.push('/admin/disputes'),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final Color color;

  const _StatCard({
    required this.label,
    required this.value,
    required this.icon,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return AppCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                label,
                style: const TextStyle(
                  fontFamily: 'Poppins',
                  fontSize: 12,
                  color: AppColors.textSecondary,
                ),
              ),
              Icon(icon, size: 18, color: color),
            ],
          ),
          Text(
            value,
            style: AppTheme.tabularNumber.copyWith(
              fontSize: 24,
              fontWeight: FontWeight.w700,
              color: AppColors.textPrimary,
            ),
          ),
        ],
      ),
    );
  }
}

class _NavTile extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  const _NavTile({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return AppCard(
      onTap: onTap,
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              color: AppColors.surfaceElevated,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: AppColors.textPrimary),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontFamily: 'Poppins',
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimary,
                  ),
                ),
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
          ),
          const Icon(Icons.chevron_right, color: AppColors.textMuted),
        ],
      ),
    );
  }
}
