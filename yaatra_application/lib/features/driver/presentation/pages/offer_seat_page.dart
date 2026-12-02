import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geocoding/geocoding.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/utils/validators.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/chip_filter.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../../core/widgets/text_field.dart';
import '../../../profile/presentation/pages/my_vehicles_page.dart';
import '../../data/driver_repository.dart';
import '../../providers/driver_providers.dart';

class OfferSeatPage extends ConsumerStatefulWidget {
  const OfferSeatPage({super.key});

  @override
  ConsumerState<OfferSeatPage> createState() => _OfferSeatPageState();
}

class _OfferSeatPageState extends ConsumerState<OfferSeatPage> {
  final _formKey = GlobalKey<FormState>();
  final _pickupController = TextEditingController();
  final _dropController = TextEditingController();
  final _priceController = TextEditingController(text: '90');
  final _notesController = TextEditingController();

  final Set<int> _selectedDays = {1, 2, 3, 4, 5}; // Mon-Fri
  TimeOfDay _departureTime = const TimeOfDay(hour: 9, minute: 0);
  int _seats = 2;
  bool _womenOnly = false;
  String? _selectedVehicleId;
  bool _isSubmitting = false;

  static const _dayLabels = [
    (1, 'Mon'),
    (2, 'Tue'),
    (3, 'Wed'),
    (4, 'Thu'),
    (5, 'Fri'),
    (6, 'Sat'),
    (7, 'Sun'),
  ];

  @override
  void dispose() {
    _pickupController.dispose();
    _dropController.dispose();
    _priceController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  Future<(double, double)> _resolveCoords(
    String address,
    double fallbackLat,
    double fallbackLng,
  ) async {
    try {
      final locs = await locationFromAddress(address);
      if (locs.isNotEmpty) {
        return (locs.first.latitude, locs.first.longitude);
      }
    } catch (_) {}
    return (fallbackLat, fallbackLng);
  }

  Future<void> _pickTime() async {
    final picked = await showTimePicker(
      context: context,
      initialTime: _departureTime,
    );
    if (picked != null) setState(() => _departureTime = picked);
  }

  Future<void> _publishOffer() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    if (_selectedDays.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Select at least one commute day')),
      );
      return;
    }
    if (_selectedVehicleId == null || _selectedVehicleId!.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Add and select a vehicle before publishing'),
        ),
      );
      return;
    }

    setState(() => _isSubmitting = true);
    try {
      final pickupAddr = _pickupController.text.trim();
      final dropAddr = _dropController.text.trim();
      final (pLat, pLng) = await _resolveCoords(pickupAddr, 12.9716, 77.5946);
      final (dLat, dLng) = await _resolveCoords(dropAddr, 12.9352, 77.6245);

      final hhmm =
          '${_departureTime.hour.toString().padLeft(2, '0')}:${_departureTime.minute.toString().padLeft(2, '0')}';

      final scheduleSlots = (_selectedDays.toList()..sort())
          .map((d) => {'dayOfWeek': d, 'time': hhmm})
          .toList();

      await ref.read(driverRepositoryProvider).createOffer(
            pickup: {'address': pickupAddr, 'lat': pLat, 'lng': pLng},
            drop: {'address': dropAddr, 'lat': dLat, 'lng': dLng},
            schedule: scheduleSlots,
            seats: _seats,
            pricePerSeat: double.parse(_priceController.text.trim()),
            womenOnly: _womenOnly,
            vehicleId: _selectedVehicleId!,
            notes: _notesController.text,
          );

      ref.invalidate(driverOffersProvider);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Seat offer published!')),
      );
      context.go('/driver/offers');
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not publish offer: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final vehiclesAsync = ref.watch(vehiclesProvider);
    final vehicles = vehiclesAsync.valueOrNull ?? [];
    if (_selectedVehicleId == null && vehicles.isNotEmpty) {
      _selectedVehicleId = vehicles.first['id']?.toString();
    }

    final parsedPrice = double.tryParse(_priceController.text.trim()) ?? 0;

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(title: const Text('Offer a Seat')),
      body: Form(
        key: _formKey,
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AppCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Route',
                      style: TextStyle(
                        fontFamily: 'Poppins',
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 12),
                    AppTextField(
                      controller: _pickupController,
                      labelText: 'Pickup point',
                      hintText: 'e.g., Indiranagar Metro',
                      prefixIcon: Icons.circle,
                      validator: (v) =>
                          Validators.required(v, fieldName: 'Pickup point'),
                    ),
                    const SizedBox(height: 12),
                    AppTextField(
                      controller: _dropController,
                      labelText: 'Drop destination',
                      hintText: 'e.g., Ecospace, Bellandur',
                      prefixIcon: Icons.location_on_outlined,
                      validator: (v) =>
                          Validators.required(v, fieldName: 'Destination'),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              AppCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Schedule',
                          style: TextStyle(
                            fontFamily: 'Poppins',
                            fontSize: 15,
                            fontWeight: FontWeight.w600,
                            color: AppColors.textPrimary,
                          ),
                        ),
                        TextButton.icon(
                          onPressed: _pickTime,
                          icon: const Icon(Icons.access_time, size: 17),
                          label: Text(_departureTime.format(context)),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: _dayLabels.map((d) {
                        final selected = _selectedDays.contains(d.$1);
                        return ChipFilter(
                          label: d.$2,
                          isSelected: selected,
                          onTap: () {
                            setState(() {
                              if (selected) {
                                _selectedDays.remove(d.$1);
                              } else {
                                _selectedDays.add(d.$1);
                              }
                            });
                          },
                        );
                      }).toList(),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              AppCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Vehicle & Pricing',
                          style: TextStyle(
                            fontFamily: 'Poppins',
                            fontSize: 15,
                            fontWeight: FontWeight.w600,
                            color: AppColors.textPrimary,
                          ),
                        ),
                        TextButton(
                          onPressed: () => context.push('/profile/vehicles'),
                          child: Text(vehicles.isEmpty ? 'Add vehicle' : 'Manage'),
                        ),
                      ],
                    ),
                    if (vehicles.isEmpty)
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: AppColors.surfaceElevated,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Text(
                          'No vehicles found. Tap "Add vehicle" above first.',
                          style: TextStyle(
                            fontFamily: 'Poppins',
                            fontSize: 13,
                            color: AppColors.textSecondary,
                          ),
                        ),
                      )
                    else
                      DropdownButtonFormField<String>(
                        initialValue: _selectedVehicleId,
                        dropdownColor: AppColors.surfaceElevated,
                        decoration: const InputDecoration(labelText: 'Vehicle'),
                        items: vehicles.map((v) {
                          final id = v['id']?.toString() ?? '';
                          return DropdownMenuItem(
                            value: id,
                            child: Text(
                              '${v['make'] ?? ''} ${v['model'] ?? ''} (${v['licensePlate'] ?? ''})',
                              style: const TextStyle(fontSize: 14),
                            ),
                          );
                        }).toList(),
                        onChanged: (val) =>
                            setState(() => _selectedVehicleId = val),
                      ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        Expanded(
                          child: AppTextField(
                            controller: _priceController,
                            labelText: 'Price per seat (₹)',
                            keyboardType: TextInputType.number,
                            validator: Validators.price,
                            onChanged: (_) => setState(() {}),
                          ),
                        ),
                        const SizedBox(width: 14),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Seats',
                              style: TextStyle(
                                fontFamily: 'Poppins',
                                fontSize: 12,
                                color: AppColors.textSecondary,
                              ),
                            ),
                            Row(
                              children: [
                                IconButton(
                                  onPressed: _seats > 1
                                      ? () => setState(() => _seats--)
                                      : null,
                                  icon: const Icon(Icons.remove_circle_outline),
                                ),
                                Text(
                                  '$_seats',
                                  style: AppTheme.tabularNumber.copyWith(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                IconButton(
                                  onPressed: _seats < 3
                                      ? () => setState(() => _seats++)
                                      : null,
                                  icon: const Icon(Icons.add_circle_outline),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text(
                        'Women Only Carpool',
                        style: TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 14,
                          color: AppColors.textPrimary,
                        ),
                      ),
                      subtitle: const Text(
                        'Only verified women riders can book',
                        style: TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 12,
                          color: AppColors.textSecondary,
                        ),
                      ),
                      value: _womenOnly,
                      onChanged: (v) => setState(() => _womenOnly = v),
                    ),
                    const SizedBox(height: 8),
                    AppTextField(
                      controller: _notesController,
                      labelText: 'Pickup notes (optional)',
                      hintText: 'e.g., Waiting near gate 2',
                      maxLines: 2,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              AppCard(
                color: AppColors.surfaceElevated,
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '${_selectedDays.length} days/wk • $_seats seats',
                      style: const TextStyle(
                        fontFamily: 'Poppins',
                        fontSize: 13,
                        color: AppColors.textSecondary,
                      ),
                    ),
                    Text(
                      'Up to ${Formatters.currency(parsedPrice * _seats)}/trip',
                      style: AppTheme.tabularNumber.copyWith(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: AppColors.successText,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              PrimaryButton(
                text: 'Publish Seat Offer',
                isLoading: _isSubmitting,
                onPressed: _publishOffer,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
