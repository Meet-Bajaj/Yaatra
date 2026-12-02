import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geocoding/geocoding.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../../core/widgets/text_field.dart';
import '../../../auth/models/saved_place.dart';
import '../../../auth/providers/auth_providers.dart';
import '../../data/plan_commute_repository.dart';

class PlanCommutePage extends ConsumerStatefulWidget {
  const PlanCommutePage({super.key});

  @override
  ConsumerState<PlanCommutePage> createState() => _PlanCommutePageState();
}

class _PlanCommutePageState extends ConsumerState<PlanCommutePage> {
  final _pickupController = TextEditingController();
  final _dropController = TextEditingController();

  bool _isRecurring = true;
  bool _isResolving = false;
  DateTime _selectedDate = DateTime.now().add(const Duration(days: 1));
  TimeOfDay _selectedTime = const TimeOfDay(hour: 9, minute: 0);

  double? _pickupLat;
  double? _pickupLng;
  double? _dropLat;
  double? _dropLng;

  @override
  void dispose() {
    _pickupController.dispose();
    _dropController.dispose();
    super.dispose();
  }

  Future<void> _useCurrentLocation() async {
    setState(() => _isResolving = true);
    try {
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        throw Exception('Location permission denied');
      }
      final pos = await Geolocator.getCurrentPosition();
      String label =
          'Current Location (${pos.latitude.toStringAsFixed(4)}, ${pos.longitude.toStringAsFixed(4)})';
      try {
        final placemarks =
            await placemarkFromCoordinates(pos.latitude, pos.longitude);
        if (placemarks.isNotEmpty) {
          final p = placemarks.first;
          final parts = [p.subLocality, p.locality]
              .where((e) => e != null && e.isNotEmpty)
              .toList();
          if (parts.isNotEmpty) label = parts.join(', ');
        }
      } catch (_) {}
      if (!mounted) return;
      setState(() {
        _pickupController.text = label;
        _pickupLat = pos.latitude;
        _pickupLng = pos.longitude;
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not fetch GPS location: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _isResolving = false);
    }
  }

  void _applySavedPlace(SavedPlace place, {required bool isPickup}) {
    setState(() {
      if (isPickup) {
        _pickupController.text = place.address.isNotEmpty
            ? place.address
            : place.name;
        _pickupLat = place.lat;
        _pickupLng = place.lng;
      } else {
        _dropController.text = place.address.isNotEmpty
            ? place.address
            : place.name;
        _dropLat = place.lat;
        _dropLng = place.lng;
      }
    });
  }

  Future<(double, double)> _resolveCoordinates(
    String address, {
    required double? existingLat,
    required double? existingLng,
    required double fallbackLat,
    required double fallbackLng,
  }) async {
    if (existingLat != null && existingLng != null) {
      return (existingLat, existingLng);
    }
    try {
      final results = await locationFromAddress(address);
      if (results.isNotEmpty) {
        return (results.first.latitude, results.first.longitude);
      }
    } catch (_) {}
    return (fallbackLat, fallbackLng);
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate,
      firstDate: now,
      lastDate: now.add(const Duration(days: 60)),
    );
    if (picked != null) setState(() => _selectedDate = picked);
  }

  Future<void> _pickTime() async {
    final picked = await showTimePicker(
      context: context,
      initialTime: _selectedTime,
    );
    if (picked != null) setState(() => _selectedTime = picked);
  }

  Future<void> _findMatches() async {
    final pickup = _pickupController.text.trim();
    final drop = _dropController.text.trim();
    if (pickup.isEmpty || drop.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Enter both pickup and drop locations'),
        ),
      );
      return;
    }

    setState(() => _isResolving = true);
    try {
      final (pLat, pLng) = await _resolveCoordinates(
        pickup,
        existingLat: _pickupLat,
        existingLng: _pickupLng,
        fallbackLat: 12.9716,
        fallbackLng: 77.5946,
      );
      final (dLat, dLng) = await _resolveCoordinates(
        drop,
        existingLat: _dropLat,
        existingLng: _dropLng,
        fallbackLat: 12.9352,
        fallbackLng: 77.6245,
      );

      final formattedTime =
          '${_selectedTime.hour.toString().padLeft(2, '0')}:${_selectedTime.minute.toString().padLeft(2, '0')}';

      ref.read(commuteSearchParamsProvider.notifier).state = {
        'pickupAddress': pickup,
        'dropAddress': drop,
        'pickupLat': pLat,
        'pickupLng': pLng,
        'dropLat': dLat,
        'dropLng': dLng,
        'time': formattedTime,
        if (!_isRecurring)
          'date': DateFormat('yyyy-MM-dd').format(_selectedDate),
        'isRecurring': _isRecurring,
      };

      if (!mounted) return;
      context.push('/plan-commute/matches');
    } finally {
      if (mounted) setState(() => _isResolving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final places = ref.watch(savedPlacesProvider).valueOrNull ?? [];

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Plan Commute'),
        actions: [
          TextButton.icon(
            onPressed: () => context.push('/rides/schedules'),
            icon: const Icon(Icons.calendar_month_outlined, size: 18),
            label: const Text('My Schedules'),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Match with verified daily commuters',
              style: TextStyle(
                fontFamily: 'Poppins',
                fontSize: 18,
                fontWeight: FontWeight.w600,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 4),
            const Text(
              'Save up to 60% by sharing regular office or campus routes.',
              style: TextStyle(
                fontFamily: 'Poppins',
                fontSize: 13,
                color: AppColors.textSecondary,
              ),
            ),
            const SizedBox(height: 20),
            AppCard(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Pickup location',
                        style: TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 12,
                          fontWeight: FontWeight.w500,
                          color: AppColors.textSecondary,
                        ),
                      ),
                      TextButton.icon(
                        onPressed: _isResolving ? null : _useCurrentLocation,
                        style: TextButton.styleFrom(
                          padding: const EdgeInsets.symmetric(horizontal: 8),
                          minimumSize: const Size(0, 32),
                        ),
                        icon: const Icon(Icons.my_location, size: 14),
                        label: const Text(
                          'Use GPS',
                          style: TextStyle(fontSize: 12),
                        ),
                      ),
                    ],
                  ),
                  AppTextField(
                    controller: _pickupController,
                    hintText: 'Home, Indiranagar, etc.',
                    prefixIcon: Icons.radio_button_checked,
                    onChanged: (_) {
                      _pickupLat = null;
                      _pickupLng = null;
                    },
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Drop location',
                    style: TextStyle(
                      fontFamily: 'Poppins',
                      fontSize: 12,
                      fontWeight: FontWeight.w500,
                      color: AppColors.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  AppTextField(
                    controller: _dropController,
                    hintText: 'Office, Whitefield, Tech Park...',
                    prefixIcon: Icons.location_on_outlined,
                    onChanged: (_) {
                      _dropLat = null;
                      _dropLng = null;
                    },
                  ),
                  if (places.isNotEmpty) ...[
                    const SizedBox(height: 14),
                    const Text(
                      'Fill drop from saved places',
                      style: TextStyle(
                        fontFamily: 'Poppins',
                        fontSize: 12,
                        color: AppColors.textMuted,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: places.map((place) {
                        return ActionChip(
                          avatar: const Icon(
                            Icons.bookmark_outline,
                            size: 15,
                            color: AppColors.textSecondary,
                          ),
                          label: Text(place.label),
                          onPressed: () =>
                              _applySavedPlace(place, isPickup: false),
                        );
                      }).toList(),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 16),
            AppCard(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Frequency',
                    style: TextStyle(
                      fontFamily: 'Poppins',
                      fontSize: 13,
                      fontWeight: FontWeight.w500,
                      color: AppColors.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: _FrequencyOption(
                          label: 'Daily Commute',
                          selected: _isRecurring,
                          onTap: () => setState(() => _isRecurring = true),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: _FrequencyOption(
                          label: 'Specific Date',
                          selected: !_isRecurring,
                          onTap: () => setState(() => _isRecurring = false),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      if (!_isRecurring) ...[
                        Expanded(
                          child: _PickerTile(
                            label: 'Date',
                            value: DateFormat('dd MMM yyyy').format(_selectedDate),
                            icon: Icons.calendar_today_outlined,
                            onTap: _pickDate,
                          ),
                        ),
                        const SizedBox(width: 10),
                      ],
                      Expanded(
                        child: _PickerTile(
                          label: 'Departure time',
                          value: _selectedTime.format(context),
                          icon: Icons.access_time_outlined,
                          onTap: _pickTime,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            PrimaryButton(
              text: 'Find Commute Matches',
              icon: Icons.search_rounded,
              isLoading: _isResolving,
              onPressed: _findMatches,
            ),
          ],
        ),
      ),
    );
  }
}

class _FrequencyOption extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;

  const _FrequencyOption({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(vertical: 12),
        decoration: BoxDecoration(
          color: selected ? AppColors.primary : AppColors.surfaceElevated,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: selected ? AppColors.primary : AppColors.border,
          ),
        ),
        child: Text(
          label,
          textAlign: TextAlign.center,
          style: TextStyle(
            fontFamily: 'Poppins',
            fontSize: 13,
            fontWeight: FontWeight.w600,
            color: selected ? AppColors.onPrimary : AppColors.textSecondary,
          ),
        ),
      ),
    );
  }
}

class _PickerTile extends StatelessWidget {
  final String label;
  final String value;
  final IconData icon;
  final VoidCallback onTap;

  const _PickerTile({
    required this.label,
    required this.value,
    required this.icon,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: AppColors.surfaceElevated,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: AppColors.border),
        ),
        child: Row(
          children: [
            Icon(icon, size: 18, color: AppColors.textSecondary),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    style: const TextStyle(
                      fontFamily: 'Poppins',
                      fontSize: 11,
                      color: AppColors.textMuted,
                    ),
                  ),
                  Text(
                    value,
                    style: const TextStyle(
                      fontFamily: 'Poppins',
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textPrimary,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
