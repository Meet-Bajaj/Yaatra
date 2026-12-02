import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/empty_state.dart';
import '../../../../core/widgets/error_state.dart';
import '../../../../core/widgets/skeleton.dart';
import '../../data/admin_repository.dart';

class AdminDisputesPage extends ConsumerWidget {
  const AdminDisputesPage({super.key});

  Future<void> _resolve(
    BuildContext context,
    WidgetRef ref,
    String disputeId,
    String resolution,
  ) async {
    final confirmed = await showConfirmSheet(
      context,
      title: 'Apply resolution?',
      message: 'Resolve this dispute with action: $resolution.',
      confirmLabel: 'Apply',
    );
    if (!confirmed) return;

    try {
      await ref
          .read(adminRepositoryProvider)
          .resolveDispute(disputeId, resolution);
      ref.invalidate(adminDisputesProvider);
      ref.invalidate(adminStatsProvider);
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Dispute resolved')),
        );
      }
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not resolve dispute: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final disputesAsync = ref.watch(adminDisputesProvider);

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Disputes & Reports'),
        actions: [
          IconButton(
            onPressed: () => ref.invalidate(adminDisputesProvider),
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: disputesAsync.when(
        loading: () => ListView.separated(
          padding: const EdgeInsets.all(16),
          itemCount: 3,
          separatorBuilder: (_, _) => const SizedBox(height: 12),
          itemBuilder: (_, _) => SkeletonLoader.card(),
        ),
        error: (err, _) => ErrorState(
          title: 'Could not load disputes',
          subtitle: err.toString(),
          actionText: 'Retry',
          onAction: () => ref.invalidate(adminDisputesProvider),
        ),
        data: (disputes) {
          if (disputes.isEmpty) {
            return const EmptyState(
              icon: Icons.gavel_outlined,
              title: 'No open disputes',
              subtitle: 'All rider and driver reports are currently settled.',
            );
          }

          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(adminDisputesProvider),
            child: ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: disputes.length,
              separatorBuilder: (_, _) => const SizedBox(height: 12),
              itemBuilder: (_, idx) {
                final d = disputes[idx];
                final id = d['id']?.toString() ?? '';
                final status = (d['status'] ?? 'OPEN').toString();
                final reason =
                    (d['reason'] ?? d['description'] ?? 'Dispute').toString();

                return AppCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Flexible(
                            child: Text(
                              reason,
                              style: const TextStyle(
                                fontFamily: 'Poppins',
                                fontSize: 15,
                                fontWeight: FontWeight.w600,
                                color: AppColors.textPrimary,
                              ),
                            ),
                          ),
                          StatusBadge.forStatus(status),
                        ],
                      ),
                      if (d['description'] != null) ...[
                        const SizedBox(height: 6),
                        Text(
                          d['description'].toString(),
                          style: const TextStyle(
                            fontFamily: 'Poppins',
                            fontSize: 13,
                            color: AppColors.textSecondary,
                          ),
                        ),
                      ],
                      if (status.toUpperCase() == 'OPEN' ||
                          status.toUpperCase() == 'UNDER_REVIEW') ...[
                        const SizedBox(height: 12),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: [
                            OutlinedButton(
                              onPressed: () =>
                                  _resolve(context, ref, id, 'REFUND_RIDER'),
                              child: const Text('Refund Rider'),
                            ),
                            OutlinedButton(
                              onPressed: () =>
                                  _resolve(context, ref, id, 'PAY_DRIVER'),
                              child: const Text('Pay Driver'),
                            ),
                            OutlinedButton(
                              onPressed: () =>
                                  _resolve(context, ref, id, 'SPLIT'),
                              child: const Text('Split'),
                            ),
                            TextButton(
                              onPressed: () =>
                                  _resolve(context, ref, id, 'DISMISS'),
                              child: const Text('Dismiss'),
                            ),
                          ],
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
    );
  }
}
