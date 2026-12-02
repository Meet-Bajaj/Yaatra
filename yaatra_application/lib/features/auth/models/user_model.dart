class UserModel {
  final String id;
  final String phone;
  final String? name;
  final String? email;
  final String? gender;
  final String? profilePhoto;
  final String? city;
  final List<String> roles;
  final bool isVerified;
  final String status;
  final String kycStatus;
  final DateTime createdAt;

  UserModel({
    required this.id,
    required this.phone,
    this.name,
    this.email,
    this.gender,
    this.profilePhoto,
    this.city,
    this.roles = const [],
    this.isVerified = false,
    this.status = 'ACTIVE',
    this.kycStatus = 'NONE',
    required this.createdAt,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) {
    final parsedRoles = json['roles'] is List
        ? List<String>.from(json['roles'])
        : json['role'] is String
            ? [json['role'] as String]
            : const <String>[];

    final kycDocs = json['kycDocuments'] as List?;
    final hasPassedDoc = kycDocs != null &&
        kycDocs.any((d) =>
            d is Map &&
            (d['status'] == 'PASSED' || d['status'] == 'APPROVED'));

    return UserModel(
      id: json['id'] ?? '',
      phone: json['phone'] ?? '',
      name: json['name'],
      email: json['email'],
      gender: json['gender'],
      profilePhoto: json['profilePhoto'] ?? json['avatarUrl'],
      city: json['city'],
      roles: parsedRoles,
      isVerified: json['isVerified'] ?? hasPassedDoc,
      status: json['status'] ?? 'ACTIVE',
      kycStatus: json['kycStatus'] ?? 'NONE',
      createdAt: DateTime.tryParse(json['createdAt']?.toString() ?? '') ??
          DateTime.now(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'phone': phone,
      'name': name,
      'email': email,
      'gender': gender,
      'profilePhoto': profilePhoto,
      'city': city,
      'roles': roles,
      'isVerified': isVerified,
      'status': status,
      'kycStatus': kycStatus,
      'createdAt': createdAt.toIso8601String(),
    };
  }

  String get primaryRole => roles.isNotEmpty ? roles.first : 'RIDER';
  bool get hasRole => roles.isNotEmpty;
  bool get isRider =>
      roles.contains('RIDER') ||
      roles.contains('BOTH') ||
      roles.contains('CARPOOL') ||
      roles.isEmpty;
  bool get isDriver =>
      roles.contains('DRIVER') ||
      roles.contains('BOTH') ||
      roles.contains('PROFESSIONAL') ||
      roles.contains('CARPOOL');
  bool get isProfessional =>
      roles.contains('PROFESSIONAL') || roles.contains('BOTH');
  bool get isAdmin => roles.contains('ADMIN');

  String get displayName =>
      (name != null && name!.trim().isNotEmpty) ? name!.trim() : phone;

  String get initials {
    final parts = displayName.trim().split(RegExp(r'\s+'));
    if (parts.length >= 2 && parts[0].isNotEmpty && parts[1].isNotEmpty) {
      return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
    }
    return displayName.isNotEmpty ? displayName[0].toUpperCase() : 'Y';
  }
}
