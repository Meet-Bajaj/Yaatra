class ApiEndpoints {
  ApiEndpoints._();

  static const String baseUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: 'http://10.0.2.2:5001',
  );

  // Auth
  static const String authOtp = '/auth/otp';
  static const String authVerify = '/auth/verify';
  static const String authResendOtp = '/auth/resend-otp';
  static const String authRegister = '/auth/register';
  static const String authLogin = '/auth/login';
  static const String authProfile = '/auth/profile';

  // Users
  static const String usersMe = '/users/me';
  static const String usersRole = '/users/me/role';
  static const String usersAvatar = '/users/me/avatar';
  static const String usersEmergencyContacts = '/users/me/emergency-contacts';
  static const String usersPlaces = '/users/me/places';
  static String userPlaceById(String id) => '/users/me/places/$id';
  static const String usersVehicles = '/users/me/vehicles';
  static String userVehicleById(String id) => '/users/me/vehicles/$id';
  static const String usersDocuments = '/users/me/documents';
  static String userDocumentById(String id) => '/users/me/documents/$id';

  // Pricing
  static const String pricingEstimate = '/pricing/estimate';

  // Rides & Schedules
  static const String ridesAvailable = '/rides/available';
  static const String ridesBook = '/rides/book';
  static const String ridesUpcoming = '/rides/upcoming';
  static const String ridesHistory = '/rides/history';
  static String rideById(String id) => '/rides/$id';
  static String rideCancel(String id) => '/rides/$id/cancel';
  static String rideRebook(String id) => '/rides/$id/rebook';

  static const String ridesSchedules = '/rides/schedules';
  static const String ridesScheduleMatches = '/rides/schedules/matches';
  static String ridesScheduleById(String id) => '/rides/schedules/$id';
  static String ridesScheduleInstanceCancel(String id) =>
      '/rides/schedules/instances/$id/cancel';

  // Driver
  static const String driverProfile = '/driver/profile';
  static const String driverOffer = '/driver/offer';
  static const String driverOffers = '/driver/offers';
  static String driverOfferById(String id) => '/driver/offers/$id';
  static String driverOfferRequests(String id) => '/driver/offers/$id/requests';
  static String driverAcceptRequest(String id) => '/driver/requests/$id/accept';
  static String driverRejectRequest(String id) => '/driver/requests/$id/reject';
  static const String driverGoOnline = '/driver/go-online';
  static const String driverGoOffline = '/driver/go-offline';
  static const String driverRequests = '/driver/requests';
  static const String driverAccept = '/driver/accept';
  static const String driverReject = '/driver/reject';
  static String driverArriveAtPickup(String id) => '/driver/trips/$id/arrive';
  static String driverCompleteTrip(String id) => '/driver/trips/$id/complete';
  static const String driverEarnings = '/driver/earnings';

  // Wallet
  static const String wallet = '/wallet';
  static const String walletTopup = '/wallet/topup';
  static const String walletTransactions = '/wallet/transactions';
  static const String walletWithdraw = '/wallet/withdraw';

  // Notifications
  static const String notifications = '/notifications';
  static String notificationRead(String id) => '/notifications/$id/read';
  static const String notificationsReadAll = '/notifications/read-all';

  // Safety
  static const String safetyEmergency = '/safety/emergency';
  static const String safetyReport = '/safety/report';
  static String safetyTripShare(String tripId) => '/safety/trip-share/$tripId';
  static String safetyTrust(String id) => '/safety/trust/$id';

  // Ratings
  static const String rating = '/ratings';
  static String ratingsForUser(String id) => '/ratings/user/$id';

  // Admin
  static const String adminStats = '/admin/stats';
  static const String adminUsers = '/admin/users';
  static String adminUserById(String id) => '/admin/users/$id';
  static String adminUserStatus(String id) => '/admin/users/$id/status';
  static const String adminDocsQueue = '/admin/docs/queue';
  static String adminDocReview(String id) => '/admin/docs/$id';
  static String adminDocUrl(String id) => '/admin/docs/$id/url';
  static const String adminDisputes = '/admin/disputes';
  static String adminDisputeResolve(String id) => '/admin/disputes/$id';
}
