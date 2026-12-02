class RideOption {
  final String type; // ON_DEMAND or SCHEDULED
  final DriverInfo? driver;
  final VehicleInfo? vehicle;
  final String? offerId;
  final String? instanceId;
  final double? estimatedFare;
  final double? pricePerSeat;
  final double? distanceKm;
  final int? availableSeats;
  final bool womenOnly;
  final ScheduleInfo? schedule;

  RideOption({
    required this.type,
    this.driver,
    this.vehicle,
    this.offerId,
    this.instanceId,
    this.estimatedFare,
    this.pricePerSeat,
    this.distanceKm,
    this.availableSeats,
    this.womenOnly = false,
    this.schedule,
  });

  static double? _toDouble(dynamic value) {
    if (value == null) return null;
    if (value is num) return value.toDouble();
    return double.tryParse(value.toString());
  }

  factory RideOption.fromJson(Map<String, dynamic> json) {
    return RideOption(
      type: json['type']?.toString() ?? 'ON_DEMAND',
      driver: json['driver'] is Map
          ? DriverInfo.fromJson(Map<String, dynamic>.from(json['driver'] as Map))
          : null,
      vehicle: json['vehicle'] is Map
          ? VehicleInfo.fromJson(
              Map<String, dynamic>.from(json['vehicle'] as Map))
          : null,
      offerId: json['offerId']?.toString(),
      instanceId: json['instanceId']?.toString(),
      estimatedFare: _toDouble(json['estimatedFare']),
      pricePerSeat: _toDouble(json['pricePerSeat']),
      distanceKm: _toDouble(json['distanceKm']),
      availableSeats: (json['availableSeats'] as num?)?.toInt(),
      womenOnly: json['womenOnly'] == true,
      schedule: json['schedule'] is Map
          ? ScheduleInfo.fromJson(
              Map<String, dynamic>.from(json['schedule'] as Map))
          : null,
    );
  }

  String get displayName {
    if (type == 'SCHEDULED') return 'Carpool Ride';
    if (vehicle != null && vehicle!.displayName.isNotEmpty) {
      return vehicle!.displayName;
    }
    return 'Standard Ride';
  }
}

class DriverInfo {
  final String id;
  final String name;
  final String? gender;
  final String? avatarUrl;
  final String? phone;
  final double rating;
  final int? ratingCount;

  DriverInfo({
    required this.id,
    required this.name,
    this.gender,
    this.avatarUrl,
    this.phone,
    this.rating = 0,
    this.ratingCount,
  });

  factory DriverInfo.fromJson(Map<String, dynamic> json) {
    return DriverInfo(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Driver',
      gender: json['gender']?.toString(),
      avatarUrl: json['avatarUrl']?.toString(),
      phone: json['phone']?.toString(),
      rating: double.tryParse(json['rating']?.toString() ?? '0') ?? 0,
      ratingCount: (json['ratingCount'] as num?)?.toInt(),
    );
  }
}

class VehicleInfo {
  final String? make;
  final String? model;
  final String? color;
  final String? licensePlate;
  final int? capacity;

  VehicleInfo({
    this.make,
    this.model,
    this.color,
    this.licensePlate,
    this.capacity,
  });

  factory VehicleInfo.fromJson(Map<String, dynamic> json) {
    return VehicleInfo(
      make: json['make']?.toString(),
      model: json['model']?.toString(),
      color: json['color']?.toString(),
      licensePlate: json['licensePlate']?.toString(),
      capacity: (json['capacity'] as num?)?.toInt(),
    );
  }

  String get displayName =>
      [make, model].where((e) => e != null && e.isNotEmpty).join(' ');
}

class ScheduleInfo {
  final DateTime? date;
  final DateTime? departureTime;

  ScheduleInfo({this.date, this.departureTime});

  factory ScheduleInfo.fromJson(Map<String, dynamic> json) {
    return ScheduleInfo(
      date: json['date'] != null
          ? DateTime.tryParse(json['date'].toString())
          : null,
      departureTime: json['departureTime'] != null
          ? DateTime.tryParse(json['departureTime'].toString())
          : null,
    );
  }
}

class RideSearchResult {
  final List<RideOption> results;
  final int count;

  RideSearchResult({required this.results, required this.count});

  factory RideSearchResult.fromJson(Map<String, dynamic> json) {
    return RideSearchResult(
      results: (json['results'] as List? ?? [])
          .whereType<Map>()
          .map((e) => RideOption.fromJson(Map<String, dynamic>.from(e)))
          .toList(),
      count: (json['count'] as num?)?.toInt() ?? 0,
    );
  }
}
