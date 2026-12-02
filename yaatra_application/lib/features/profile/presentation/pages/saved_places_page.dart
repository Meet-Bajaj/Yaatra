import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geocoding/geocoding.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/chip_filter.dart';
import '../../../../core/widgets/empty_state.dart';
import '../../../../core/widgets/error_state.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../auth/data/auth_repository.dart';
import '../../../auth/providers/auth_providers.dart';

class SavedPlacesPage extends ConsumerWidget {
  const SavedPlacesPage({super.key});

  Future<void> _deletePlace(
    BuildContext context,
    WidgetRef ref,
    String id,
    String label,
  ) async {
    final confirmed = await showConfirmSheet(
      context,
      title: 'Remove "$label"?',
      message: 'This saved location will be removed from quick booking shortcuts.',
      confirmLabel: 'Remove',
      isDestructive: true,
    );
    if (!confirmed) return;

    try {
      await ref.read(authRepositoryProvider).deletePlace(id);
      ref.invalidate(savedPlacesProvider);
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not remove place: $e')),
        );
      }
    }
  }

  Future<void> _showAddPlaceSheet(BuildContext context, WidgetRef ref) async {
    String label = 'Home';
    final nameController = TextEditingController();
    final addressController = TextEditingController();
    bool saving = false;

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
                const Text(
                  'Add Saved Place',
                  style: TextStyle(
                    fontFamily: 'Poppins',
                    fontSize: 18,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  children: ['Home', 'Work', 'Gym', 'Other'].map((item) {
                    return ChipFilter(
                      label: item,
                      isSelected: label == item,
                      onTap: () => setModalState(() => label = item),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: nameController,
                  decoration: const InputDecoration(
                    labelText: 'Short title',
                    hintText: 'e.g., My Apartment',
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: addressController,
                  decoration: const InputDecoration(
                    labelText: 'Full address',
                    hintText: 'e.g., Indiranagar 100ft Road, Bengaluru',
                  ),
                ),
                const SizedBox(height: 18),
                PrimaryButton(
                  text: 'Save Place',
                  isLoading: saving,
                  onPressed: () async {
                    final address = addressController.text.trim();
                    final name = nameController.text.trim().isNotEmpty
                        ? nameController.text.trim()
                        : label;
                    if (address.isEmpty) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Address is required')),
                      );
                      return;
                    }
                    setModalState(() => saving = true);
                    double lat = 12.9716;
                    double lng = 77.5946;
                    try {
                      final locs = await locationFromAddress(address);
                      if (locs.isNotEmpty) {
                        lat = locs.first.latitude;
                        lng = locs.first.longitude;
                      }
                    } catch (_) {}

                    try {
                      await ref.read(authRepositoryProvider).savePlace(
                            label: label.toLowerCase(),
                            name: name,
                            address: address,
                            lat: lat,
                            lng: lng,
                          );
                      ref.invalidate(savedPlacesProvider);
                      if (ctx.mounted) Navigator.pop(ctx);
                    } catch (e) {
                      setModalState(() => saving = false);
                      if (context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text('Could not save place: $e')),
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
  Widget build(BuildContext context, WidgetRef ref) {
    final placesAsync = ref.watch(savedPlacesProvider);

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(title: const Text('Saved Places')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showAddPlaceSheet(context, ref),
        backgroundColor: AppColors.primary,
        foregroundColor: AppColors.onPrimary,
        icon: const Icon(Icons.add),
        label: const Text('Add Place'),
      ),
      body: placesAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorState(
          title: 'Could not load places',
          subtitle: e.toString(),
          actionText: 'Retry',
          onAction: () => ref.invalidate(savedPlacesProvider),
        ),
        data: (places) {
          if (places.isEmpty) {
            return EmptyState(
              icon: Icons.location_off_outlined,
              title: 'No saved places yet',
              subtitle: 'Save your home and work addresses for 1-tap booking.',
              actionText: 'Add Place',
              onAction: () => _showAddPlaceSheet(context, ref),
            );
          }
          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: places.length,
            separatorBuilder: (_, _) => const SizedBox(height: 10),
            itemBuilder: (_, index) {
              final place = places[index];
              final lowerLabel = place.label.toLowerCase();
              return AppCard(
                padding: const EdgeInsets.all(14),
                child: Row(
                  children: [
                    Container(
                      width: 42,
                      height: 42,
                      decoration: BoxDecoration(
                        color: AppColors.surfaceElevated,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Icon(
                        lowerLabel == 'home'
                            ? Icons.home_outlined
                            : lowerLabel == 'work'
                                ? Icons.work_outlined
                                : Icons.location_on_outlined,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            place.name.isNotEmpty ? place.name : place.label,
                            style: const TextStyle(
                              fontFamily: 'Poppins',
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                              color: AppColors.textPrimary,
                            ),
                          ),
                          Text(
                            place.address,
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
                      onPressed: () => _deletePlace(
                        context,
                        ref,
                        place.id,
                        place.label,
                      ),
                      icon: const Icon(
                        Icons.delete_outline,
                        color: AppColors.errorText,
                      ),
                    ),
                  ],
                ),
              );
            },
          );
        },
      ),
    );
  }
}
