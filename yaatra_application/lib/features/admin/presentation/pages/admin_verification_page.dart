import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/empty_state.dart';
import '../../../../core/widgets/error_state.dart';
import '../../../../core/widgets/skeleton.dart';
import '../../data/admin_repository.dart';

class AdminVerificationPage extends ConsumerWidget {
  const AdminVerificationPage({super.key});

  Future<void> _approve(
    BuildContext context,
    WidgetRef ref,
    String docId,
  ) async {
    try {
      await ref
          .read(adminRepositoryProvider)
          .reviewDoc(docId, action: 'PASSED');
      ref.invalidate(adminDocsQueueProvider);
      ref.invalidate(adminStatsProvider);
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Document approved')),
        );
      }
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Action failed: $e')),
        );
      }
    }
  }

  Future<void> _reject(
    BuildContext context,
    WidgetRef ref,
    String docId,
  ) async {
    final reasonCtrl = TextEditingController();
    final reason = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Reject Document'),
        content: TextField(
          controller: reasonCtrl,
          decoration: const InputDecoration(
            hintText: 'Reason (e.g., Blurry photo, expired license)',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, reasonCtrl.text.trim()),
            child: const Text(
              'Reject',
              style: TextStyle(color: AppColors.errorText),
            ),
          ),
        ],
      ),
    );
    if (reason == null) return;

    try {
      await ref.read(adminRepositoryProvider).reviewDoc(
            docId,
            action: 'FAILED',
            rejectionReason:
                reason.isNotEmpty ? reason : 'Invalid or unclear document',
          );
      ref.invalidate(adminDocsQueueProvider);
      ref.invalidate(adminStatsProvider);
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Document rejected')),
        );
      }
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Action failed: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final queueAsync = ref.watch(adminDocsQueueProvider);

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('KYC Verification'),
        actions: [
          IconButton(
            onPressed: () => ref.invalidate(adminDocsQueueProvider),
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: queueAsync.when(
        loading: () => ListView.separated(
          padding: const EdgeInsets.all(16),
          itemCount: 3,
          separatorBuilder: (_, _) => const SizedBox(height: 12),
          itemBuilder: (_, _) => SkeletonLoader.card(),
        ),
        error: (err, _) => ErrorState(
          title: 'Could not load queue',
          subtitle: err.toString(),
          actionText: 'Retry',
          onAction: () => ref.invalidate(adminDocsQueueProvider),
        ),
        data: (docs) {
          if (docs.isEmpty) {
            return const EmptyState(
              icon: Icons.verified_user_outlined,
              title: 'Verification queue is clear',
              subtitle: 'All uploaded KYC documents have been reviewed.',
            );
          }

          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(adminDocsQueueProvider),
            child: ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: docs.length,
              separatorBuilder: (_, _) => const SizedBox(height: 12),
              itemBuilder: (_, idx) {
                final doc = docs[idx];
                final docId = doc['id']?.toString() ?? '';
                final user = doc['user'] as Map? ?? {};
                final docType =
                    (doc['docType'] ?? doc['type'] ?? 'DOCUMENT').toString();
                final status = (doc['status'] ?? 'PENDING').toString();

                return AppCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            docType.replaceAll('_', ' '),
                            style: const TextStyle(
                              fontFamily: 'Poppins',
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                              color: AppColors.textPrimary,
                            ),
                          ),
                          StatusBadge.forStatus(status),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        '${user['name'] ?? 'User'} • ${user['phone'] ?? ''}',
                        style: const TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 13,
                          color: AppColors.textSecondary,
                        ),
                      ),
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          Expanded(
                            child: OutlinedButton(
                              onPressed: () => _reject(context, ref, docId),
                              style: OutlinedButton.styleFrom(
                                foregroundColor: AppColors.errorText,
                              ),
                              child: const Text('Reject'),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: ElevatedButton(
                              onPressed: () => _approve(context, ref, docId),
                              child: const Text('Approve'),
                            ),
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
