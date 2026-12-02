import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../auth/models/user_model.dart';
import '../../../auth/providers/auth_providers.dart';

class ProfilePage extends ConsumerStatefulWidget {
  const ProfilePage({super.key});

  @override
  ConsumerState<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends ConsumerState<ProfilePage> {
  bool _uploadingAvatar = false;

  Future<void> _pickAndUploadAvatar() async {
    final picker = ImagePicker();
    final file = await picker.pickImage(
      source: ImageSource.gallery,
      imageQuality: 80,
      maxWidth: 800,
    );
    if (file == null) return;

    setState(() => _uploadingAvatar = true);
    try {
      await ref.read(authProvider.notifier).uploadAvatar(file.path);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Profile photo updated')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not upload photo: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _uploadingAvatar = false);
    }
  }

  Future<void> _showRoleSheet(UserModel user) async {
    const roles = [
      ('RIDER', 'Rider', 'Book rides & daily commutes'),
      ('DRIVER', 'Driver', 'Offer seats & accept ride requests'),
      ('BOTH', 'Rider & Driver', 'Full access to both modes'),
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
                'Account Role',
                style: TextStyle(
                  fontFamily: 'Poppins',
                  fontSize: 18,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: 12),
              ...roles.map((r) {
                final selected = user.primaryRole == r.$1;
                return ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(
                    r.$2,
                    style: const TextStyle(
                      fontFamily: 'Poppins',
                      fontSize: 15,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  subtitle: Text(
                    r.$3,
                    style: const TextStyle(
                      fontFamily: 'Poppins',
                      fontSize: 12,
                      color: AppColors.textSecondary,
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
                      await ref.read(authProvider.notifier).setRole(r.$1);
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

  Future<void> _logout() async {
    final confirmed = await showConfirmSheet(
      context,
      title: 'Sign out of Yaatra?',
      message: 'You will need to verify or sign in again next time.',
      confirmLabel: 'Sign Out',
      isDestructive: true,
    );
    if (!confirmed) return;

    await ref.read(authProvider.notifier).logout();
    if (mounted) context.go('/login');
  }

  @override
  Widget build(BuildContext context) {
    final userAsync = ref.watch(currentUserProvider);
    final user = userAsync.valueOrNull;

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Profile'),
        actions: [
          IconButton(
            onPressed: () => context.push('/settings'),
            icon: const Icon(Icons.settings_outlined),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async => ref.invalidate(currentUserProvider),
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 32),
          children: [
            AppCard(
              padding: const EdgeInsets.all(18),
              child: Row(
                children: [
                  GestureDetector(
                    onTap: _uploadingAvatar ? null : _pickAndUploadAvatar,
                    child: Stack(
                      children: [
                        CircleAvatar(
                          radius: 32,
                          backgroundColor: AppColors.surfaceElevated,
                          backgroundImage: user?.profilePhoto != null &&
                                  user!.profilePhoto!.isNotEmpty
                              ? NetworkImage(user.profilePhoto!)
                              : null,
                          child: user?.profilePhoto == null ||
                                  user!.profilePhoto!.isEmpty
                              ? Text(
                                  user?.initials ?? 'Y',
                                  style: const TextStyle(
                                    fontFamily: 'Poppins',
                                    fontSize: 20,
                                    fontWeight: FontWeight.w700,
                                    color: AppColors.textPrimary,
                                  ),
                                )
                              : null,
                        ),
                        Positioned(
                          right: 0,
                          bottom: 0,
                          child: Container(
                            width: 24,
                            height: 24,
                            decoration: const BoxDecoration(
                              color: AppColors.primary,
                              shape: BoxShape.circle,
                            ),
                            child: _uploadingAvatar
                                ? const Padding(
                                    padding: EdgeInsets.all(5),
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: AppColors.onPrimary,
                                    ),
                                  )
                                : const Icon(
                                    Icons.camera_alt,
                                    size: 13,
                                    color: AppColors.onPrimary,
                                  ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Flexible(
                              child: Text(
                                user?.displayName ?? 'Yaatra User',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                  fontFamily: 'Poppins',
                                  fontSize: 17,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.textPrimary,
                                ),
                              ),
                            ),
                            if (user?.isVerified == true) ...[
                              const SizedBox(width: 6),
                              const Icon(
                                Icons.verified,
                                size: 17,
                                color: AppColors.successText,
                              ),
                            ],
                          ],
                        ),
                        const SizedBox(height: 2),
                        Text(
                          user?.phone ?? '',
                          style: const TextStyle(
                            fontFamily: 'Poppins',
                            fontSize: 13,
                            color: AppColors.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 8,
                          children: [
                            StatusBadge(
                              label: user?.primaryRole ?? 'RIDER',
                              color: AppColors.infoText,
                            ),
                            if (user != null && user.city != null && user.city!.isNotEmpty)
                              StatusBadge(
                                label: user.city!,
                                color: AppColors.textSecondary,
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => context.push('/profile/edit'),
                    icon: const Icon(Icons.edit_outlined),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            if (user?.isAdmin == true) ...[
              _MenuTile(
                icon: Icons.admin_panel_settings_outlined,
                title: 'Admin Console',
                subtitle: 'Platform stats, users, KYC & disputes',
                onTap: () => context.go('/admin'),
              ),
              const SizedBox(height: 10),
            ],
            if (user != null && !user.isAdmin) ...[
              _MenuTile(
                icon: Icons.swap_horiz_rounded,
                title: 'Switch Role',
                subtitle: 'Currently: ${user.primaryRole}',
                onTap: () => _showRoleSheet(user),
              ),
              const SizedBox(height: 10),
            ],
            _MenuTile(
              icon: Icons.bookmark_outline,
              title: 'Saved Places',
              subtitle: 'Home, work & frequent stops',
              onTap: () => context.push('/profile/places'),
            ),
            const SizedBox(height: 10),
            _MenuTile(
              icon: Icons.directions_car_outlined,
              title: 'My Vehicles',
              subtitle: 'Manage cars for carpooling & rides',
              onTap: () => context.push('/profile/vehicles'),
            ),
            const SizedBox(height: 10),
            _MenuTile(
              icon: Icons.badge_outlined,
              title: 'KYC Documents',
              subtitle: 'License, Aadhaar & PAN verification',
              onTap: () => context.push('/profile/documents'),
            ),
            const SizedBox(height: 10),
            _MenuTile(
              icon: Icons.star_outline,
              title: 'Ratings & Reviews',
              subtitle: 'Feedback from riders & drivers',
              onTap: () => context.push('/profile/ratings'),
            ),
            const SizedBox(height: 10),
            _MenuTile(
              icon: Icons.shield_outlined,
              title: 'Safety Center',
              subtitle: 'Emergency contacts & incident reports',
              onTap: () => context.go('/safety'),
            ),
            const SizedBox(height: 10),
            _MenuTile(
              icon: Icons.help_outline,
              title: 'Help & Support',
              subtitle: 'FAQs & support channels',
              onTap: () => context.push('/profile/help'),
            ),
            const SizedBox(height: 22),
            PrimaryButton(
              text: 'Sign Out',
              isOutlined: true,
              foregroundColor: AppColors.errorText,
              icon: Icons.logout_rounded,
              onPressed: _logout,
            ),
          ],
        ),
      ),
    );
  }
}

class _MenuTile extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  const _MenuTile({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return AppCard(
      onTap: onTap,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: AppColors.surfaceElevated,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, size: 20, color: AppColors.textPrimary),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontFamily: 'Poppins',
                    fontSize: 15,
                    fontWeight: FontWeight.w500,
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
