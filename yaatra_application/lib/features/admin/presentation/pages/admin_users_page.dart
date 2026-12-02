import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/chip_filter.dart';
import '../../../../core/widgets/empty_state.dart';
import '../../../../core/widgets/error_state.dart';
import '../../../../core/widgets/skeleton.dart';
import '../../../../core/widgets/text_field.dart';
import '../../data/admin_repository.dart';

class AdminUsersPage extends ConsumerStatefulWidget {
  const AdminUsersPage({super.key});

  @override
  ConsumerState<AdminUsersPage> createState() => _AdminUsersPageState();
}

class _AdminUsersPageState extends ConsumerState<AdminUsersPage> {
  final _searchCtrl = TextEditingController();
  String _roleFilter = '';
  bool _loading = true;
  String? _error;
  List<Map<String, dynamic>> _users = [];

  @override
  void initState() {
    super.initState();
    Future.microtask(_loadUsers);
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadUsers() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final list = await ref.read(adminRepositoryProvider).getUsers(
            search: _searchCtrl.text,
            role: _roleFilter.isEmpty ? null : _roleFilter,
          );
      if (mounted) {
        setState(() {
          _users = list;
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _loading = false;
        });
      }
    }
  }

  Future<void> _updateStatus(String userId, String nextStatus) async {
    final confirmed = await showConfirmSheet(
      context,
      title: '${nextStatus == 'ACTIVE' ? 'Activate' : 'Suspend'} user?',
      message: 'Account status will change to $nextStatus immediately.',
      confirmLabel: nextStatus == 'ACTIVE' ? 'Activate' : 'Suspend',
      isDestructive: nextStatus != 'ACTIVE',
    );
    if (!confirmed) return;

    try {
      await ref
          .read(adminRepositoryProvider)
          .updateUserStatus(userId, nextStatus);
      await _loadUsers();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not update status: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Users'),
        actions: [
          IconButton(onPressed: _loadUsers, icon: const Icon(Icons.refresh)),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
            child: AppTextField(
              controller: _searchCtrl,
              hintText: 'Search by name or phone...',
              prefixIcon: Icons.search,
              onFieldSubmitted: (_) => _loadUsers(),
              suffixIcon: IconButton(
                icon: const Icon(Icons.arrow_forward),
                onPressed: _loadUsers,
              ),
            ),
          ),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
            child: Row(
              children: [
                ChipFilter(
                  label: 'All',
                  isSelected: _roleFilter.isEmpty,
                  onTap: () {
                    setState(() => _roleFilter = '');
                    _loadUsers();
                  },
                ),
                const SizedBox(width: 8),
                ChipFilter(
                  label: 'Rider',
                  isSelected: _roleFilter == 'RIDER',
                  onTap: () {
                    setState(() => _roleFilter = 'RIDER');
                    _loadUsers();
                  },
                ),
                const SizedBox(width: 8),
                ChipFilter(
                  label: 'Driver',
                  isSelected: _roleFilter == 'DRIVER',
                  onTap: () {
                    setState(() => _roleFilter = 'DRIVER');
                    _loadUsers();
                  },
                ),
                const SizedBox(width: 8),
                ChipFilter(
                  label: 'Both',
                  isSelected: _roleFilter == 'BOTH',
                  onTap: () {
                    setState(() => _roleFilter = 'BOTH');
                    _loadUsers();
                  },
                ),
              ],
            ),
          ),
          Expanded(
            child: _loading
                ? ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: 4,
                    separatorBuilder: (_, _) => const SizedBox(height: 12),
                    itemBuilder: (_, _) => SkeletonLoader.card(),
                  )
                : _error != null
                    ? ErrorState(
                        title: 'Could not load users',
                        subtitle: _error!,
                        actionText: 'Retry',
                        onAction: _loadUsers,
                      )
                    : _users.isEmpty
                        ? const EmptyState(
                            icon: Icons.people_outline,
                            title: 'No matching users',
                            subtitle: 'Try adjusting your search or filter.',
                          )
                        : RefreshIndicator(
                            onRefresh: _loadUsers,
                            child: ListView.separated(
                              padding: const EdgeInsets.all(16),
                              itemCount: _users.length,
                              separatorBuilder: (_, _) =>
                                  const SizedBox(height: 10),
                              itemBuilder: (_, idx) {
                                final u = _users[idx];
                                final status =
                                    (u['status'] ?? 'ACTIVE').toString();
                                final isActive = status == 'ACTIVE';
                                return AppCard(
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              (u['name'] ?? u['phone'] ?? 'User')
                                                  .toString(),
                                              style: const TextStyle(
                                                fontFamily: 'Poppins',
                                                fontSize: 15,
                                                fontWeight: FontWeight.w600,
                                                color: AppColors.textPrimary,
                                              ),
                                            ),
                                            const SizedBox(height: 2),
                                            Text(
                                              '${u['phone'] ?? ''} • ${u['role'] ?? 'RIDER'}',
                                              style: const TextStyle(
                                                fontFamily: 'Poppins',
                                                fontSize: 12,
                                                color: AppColors.textSecondary,
                                              ),
                                            ),
                                            const SizedBox(height: 6),
                                            StatusBadge.forStatus(status),
                                          ],
                                        ),
                                      ),
                                      TextButton(
                                        onPressed: () => _updateStatus(
                                          u['id'].toString(),
                                          isActive ? 'SUSPENDED' : 'ACTIVE',
                                        ),
                                        style: TextButton.styleFrom(
                                          foregroundColor: isActive
                                              ? AppColors.errorText
                                              : AppColors.successText,
                                        ),
                                        child: Text(
                                          isActive ? 'Suspend' : 'Activate',
                                        ),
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
