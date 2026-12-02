import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:yaatra_application/core/theme/app_colors.dart';
import 'package:yaatra_application/core/theme/app_theme.dart';
import 'package:yaatra_application/features/auth/models/user_model.dart';
import 'package:yaatra_application/features/auth/presentation/pages/login_page.dart';
import 'package:yaatra_application/features/auth/presentation/pages/register_page.dart';
import 'package:yaatra_application/features/ride_now/models/ride_option.dart';
import 'package:yaatra_application/features/wallet/models/wallet_model.dart';

void main() {
  group('Domain models', () {
    test('UserModel parses BOTH role and kyc verification', () {
      final user = UserModel.fromJson({
        'id': 'u1',
        'phone': '+919876543210',
        'name': 'Aarav Sharma',
        'role': 'BOTH',
        'kycDocuments': [
          {'id': 'd1', 'status': 'PASSED'},
        ],
        'createdAt': '2026-01-01T00:00:00.000Z',
      });

      expect(user.isRider, isTrue);
      expect(user.isDriver, isTrue);
      expect(user.isVerified, isTrue);
      expect(user.initials, 'AS');
    });

    test('RideOption handles string/num fare values safely', () {
      final option = RideOption.fromJson({
        'type': 'SCHEDULED',
        'pricePerSeat': '85.5',
        'distanceKm': 12,
        'availableSeats': 2,
        'womenOnly': true,
      });

      expect(option.pricePerSeat, 85.5);
      expect(option.distanceKm, 12.0);
      expect(option.womenOnly, isTrue);
    });

    test('WalletTransaction identifies credits accurately', () {
      final credit = WalletTransaction.fromJson({
        'id': 't1',
        'walletId': 'w1',
        'amount': '250',
        'type': 'TOPUP',
        'createdAt': '2026-01-01T00:00:00.000Z',
      });
      final debit = WalletTransaction.fromJson({
        'id': 't2',
        'walletId': 'w1',
        'amount': '120',
        'type': 'RIDE_PAYMENT',
        'createdAt': '2026-01-01T00:00:00.000Z',
      });

      expect(credit.isCredit, isTrue);
      expect(debit.isCredit, isFalse);
    });
  });

  group('Streamlined Auth UI', () {
    testWidgets('LoginPage toggles between Phone OTP and Password modes',
        (tester) async {
      await tester.pumpWidget(
        ProviderScope(
          child: MaterialApp(
            theme: AppTheme.dark,
            home: const LoginPage(),
          ),
        ),
      );

      expect(find.text('Welcome back'), findsOneWidget);
      expect(find.text('Send Code'), findsOneWidget);
      expect(find.text('Create account'), findsOneWidget);

      await tester.tap(find.text('Password'));
      await tester.pumpAndSettle();

      expect(find.text('Sign In'), findsOneWidget);
      expect(find.text('Enter your password'), findsOneWidget);
    });

    testWidgets('RegisterPage displays single-step signup with role cards',
        (tester) async {
      await tester.pumpWidget(
        ProviderScope(
          child: MaterialApp(
            theme: AppTheme.dark,
            home: const RegisterPage(initialPhone: '9876543210'),
          ),
        ),
      );

      expect(find.text('Join Yaatra in one step'), findsOneWidget);
      expect(find.text('Rider'), findsOneWidget);
      expect(find.text('Driver'), findsOneWidget);
      expect(find.text('Rider & Driver'), findsOneWidget);
      expect(AppTheme.dark.scaffoldBackgroundColor, AppColors.background);
    });
  });
}
