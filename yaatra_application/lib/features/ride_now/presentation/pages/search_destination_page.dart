import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geocoding/geocoding.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../../core/widgets/text_field.dart';
import '../../../auth/models/saved_place.dart';
import '../../../auth/providers/auth_providers.dart';
import '../../providers/ride_providers.dart';

class SearchDestinationPage extends ConsumerStatefulWidget {
  const SearchDestinationPage({super.key});

  @override
  ConsumerState<SearchDestinationPage> createState() =>
      _SearchDestinationPageState();
}

class _SearchDestinationPageState extends ConsumerState<SearchDestinationPage> {
  final _pickupController = TextEditingController();
  final _dropController = TextEditingController();

  bool _isSearching = false;
  bool _isGettingGps = false;
  double? _pickupLat;
  double? _pickupLng;
  double? _dropLat;
  double? _dropLng;

  @override
  void initState() {
    super.initState();
    final existing = ref.read(rideSearchParamsProvider);
    if (existing.isNotEmpty) {
      _pickupController.text = existing['pickupAddress']?.toString() ?? '';
      _dropController.text = existing['dropAddress']?.toString() ?? '';
      _pickupLat = (existing['pickupLat'] as num?)?.toDouble();
      _pickupLng = (existing['pickupLng'] as num?)?.toDouble();
      _dropLat = (existing['dropLat'] as num?)?.toDouble();
      _dropLng = (existing['dropLng'] as num?)?.toDouble();
    }
  }

  @override
  void dispose() {
    _pickupController.dispose();
    _dropController.dispose();
    super.dispose();
  }

  Future<void> _detectPickup() async {
    setState(() => _isGettingGps = true);
    try {
      var perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied) {
        perm = await Geolocator.requestPermission();
      }
      if (perm == LocationPermission.denied ||
          perm == LocationPermission.deniedForever) {
        throw Exception('Location permission denied');
      }
      final pos = await Geolocator.getCurrentPosition();
      var address =
          '${pos.latitude.toStringAsFixed(4)}, ${pos.longitude.toStringAsFixed(4)}';
      try {
        final marks =
            await placemarkFromCoordinates(pos.latitude, pos.longitude);
        if (marks.isNotEmpty) {
          final m = marks.first;
          final parts = [m.street, m.subLocality, m.locality]
              .where((e) => e != null && e.trim().isNotEmpty)
              .toList();
          if (parts.isNotEmpty) address = parts.join(', ');
        }
      } catch (_) {}
      if (!mounted) return;
      setState(() {
        _pickupController.text = address;
        _pickupLat = pos.latitude;
        _pickupLng = pos.longitude;
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Location unavailable: $e')),
        );
      }
    } finally {
      if (mounted) setState(() => _isGettingGps = false);
    }
  }

  void _swapLocations() {
    setState(() {
      final pText = _pickupController.text;
      final pLat = _pickupLat;
      final pLng = _pickupLng;

      _pickupController.text = _dropController.text;
      _pickupLat = _dropLat;
      _pickupLng = _dropLng;

      _dropController.text = pText;
      _dropLat = pLat;
      _dropLng = pLng;
    });
  }

  void _selectPlace(SavedPlace place) {
    setState(() {
      final text = place.address.isNotEmpty ? place.address : place.name;
      if (_pickupController.text.trim().isEmpty) {
        _pickupController.text = text;
        _pickupLat = place.lat;
        _pickupLng = place.lng;
      } else {
        _dropController.text = text;
        _dropLat = place.lat;
        _dropLng = place.lng;
      }
    });
  }

  Future<(double, double)> _resolveCoords(
    String query, {
    double? lat,
    double? lng,
    required double fallbackLat,
    required double fallbackLng,
  }) async {
    if (lat != null && lng != null) return (lat, lng);
    try {
      final locs = await locationFromAddress(query);
      if (locs.isNotEmpty) {
        return (locs.first.latitude, locs.first.longitude);
      }
    } catch (_) {}
    return (fallbackLat, fallbackLng);
  }

  Future<void> _search() async {
    final pickup = _pickupController.text.trim();
    final drop = _dropController.text.trim();
    if (pickup.isEmpty || drop.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please enter pickup and destination')),
      );
      return;
    }

    setState(() => _isSearching = true);
    try {
      final (pLat, pLng) = await _resolveCoords(
        pickup,
        lat: _pickupLat,
        lng: _pickupLng,
        fallbackLat: 12.9716,
        fallbackLng: 77.5946,
      );
      final (dLat, dLng) = await _resolveCoords(
        drop,
        lat: _dropLat,
        lng: _dropLng,
        fallbackLat: 12.9352,
        fallbackLng: 77.6245,
      );

      ref.read(rideSearchParamsProvider.notifier).state = {
        'pickupAddress': pickup,
        'dropAddress': drop,
        'pickupLat': pLat,
        'pickupLng': pLng,
        'dropLat': dLat,
        'dropLng': dLng,
      };
      if (!mounted) return;
      context.push('/ride-now/options');
    } finally {
      if (mounted) setState(() => _isSearching = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final places = ref.watch(savedPlacesProvider).valueOrNull ?? [];

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(title: const Text('Ride Now')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            AppCard(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Pickup',
                        style: TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 12,
                          fontWeight: FontWeight.w500,
                          color: AppColors.textSecondary,
                        ),
                      ),
                      Row(
                        children: [
                          TextButton.icon(
                            onPressed: _isGettingGps ? null : _detectPickup,
                            style: TextButton.styleFrom(
                              padding:
                                  const EdgeInsets.symmetric(horizontal: 8),
                              minimumSize: const Size(0, 32),
                            ),
                            icon: _isGettingGps
                                ? const SizedBox(
                                    width: 12,
                                    height: 12,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                    ),
                                  )
                                : const Icon(Icons.my_location, size: 14),
                            label: const Text(
                              'Current location',
                              style: TextStyle(fontSize: 12),
                            ),
                          ),
                          IconButton(
                            onPressed: _swapLocations,
                            tooltip: 'Swap pickup & drop',
                            icon: const Icon(
                              Icons.swap_vert_rounded,
                              size: 20,
                              color: AppColors.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                  AppTextField(
                    controller: _pickupController,
                    hintText: 'Enter pickup point',
                    prefixIcon: Icons.circle,
                    onChanged: (_) {
                      _pickupLat = null;
                      _pickupLng = null;
                    },
                  ),
                  const SizedBox(height: 14),
                  const Text(
                    'Destination',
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
                    hintText: 'Where are you going?',
                    prefixIcon: Icons.location_on_outlined,
                    autofocus: true,
                    onChanged: (_) {
                      _dropLat = null;
                      _dropLng = null;
                    },
                    onFieldSubmitted: (_) => _search(),
                  ),
                ],
              ),
            ),
            if (places.isNotEmpty) ...[
              const SizedBox(height: 20),
              SectionHeader(
                title: 'Saved places',
                actionText: 'Manage',
                onAction: () => context.push('/profile/places'),
              ),
              const SizedBox(height: 8),
              ...places.map((place) {
                return Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: AppCard(
                    padding: const EdgeInsets.all(14),
                    onTap: () => _selectPlace(place),
                    child: Row(
                      children: [
                        Container(
                          width: 36,
                          height: 36,
                          decoration: BoxDecoration(
                            color: AppColors.surfaceElevated,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: const Icon(
                            Icons.bookmark_outline,
                            size: 18,
                            color: AppColors.textPrimary,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                place.label,
                                style: const TextStyle(
                                  fontFamily: 'Poppins',
                                  fontSize: 14,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.textPrimary,
                                ),
                              ),
                              Text(
                                place.address.isNotEmpty
                                    ? place.address
                                    : place.name,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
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
                          Icons.north_west,
                          size: 16,
                          color: AppColors.textMuted,
                        ),
                      ],
                    ),
                  ),
                );
              }),
            ],
            const SizedBox(height: 24),
            PrimaryButton(
              text: 'Find Available Rides',
              icon: Icons.search_rounded,
              isLoading: _isSearching,
              onPressed: _search,
            ),
          ],
        ),
      ),
    );
  }
}
