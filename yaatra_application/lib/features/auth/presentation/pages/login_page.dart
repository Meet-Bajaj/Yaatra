import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../core/utils/validators.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/primary_button.dart';
import '../../../../core/widgets/text_field.dart';
import '../../providers/auth_providers.dart';

enum _LoginMode { otp, password }

class LoginPage extends ConsumerStatefulWidget {
  const LoginPage({super.key});

  @override
  ConsumerState<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends ConsumerState<LoginPage> {
  final _phoneController = TextEditingController();
  final _otpController = TextEditingController();
  final _passwordController = TextEditingController();
  final _formKey = GlobalKey<FormState>();

  _LoginMode _mode = _LoginMode.otp;
  bool _otpSent = false;
  bool _isLoading = false;
  bool _obscurePassword = true;
  bool _needsAccountCreation = false;
  String? _errorText;
  int _resendSeconds = 0;
  Timer? _resendTimer;

  @override
  void dispose() {
    _resendTimer?.cancel();
    _phoneController.dispose();
    _otpController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  void _startResendCooldown() {
    _resendTimer?.cancel();
    setState(() => _resendSeconds = 30);
    _resendTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      if (_resendSeconds <= 1) {
        timer.cancel();
        setState(() => _resendSeconds = 0);
      } else {
        setState(() => _resendSeconds--);
      }
    });
  }

  String _extractError(Object error) {
    if (error is DioException) {
      final data = error.response?.data;
      if (data is Map && data['message'] != null) {
        final msg = data['message'];
        return msg is List ? msg.join(', ') : msg.toString();
      }
      if (error.type == DioExceptionType.connectionError ||
          error.type == DioExceptionType.connectionTimeout) {
        return 'Cannot reach server. Check your connection.';
      }
    }
    return error.toString().replaceFirst('Exception: ', '');
  }

  Future<void> _sendOtp() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    setState(() {
      _isLoading = true;
      _errorText = null;
      _needsAccountCreation = false;
    });
    try {
      final phone = Formatters.indianPhone(_phoneController.text.trim());
      await ref.read(authProvider.notifier).sendOtp(phone);
      if (mounted) {
        setState(() => _otpSent = true);
        _startResendCooldown();
      }
    } catch (e) {
      if (mounted) setState(() => _errorText = _extractError(e));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _verifyOtp() async {
    final otpError = Validators.otp(_otpController.text.trim());
    if (otpError != null) {
      setState(() => _errorText = otpError);
      return;
    }

    setState(() {
      _isLoading = true;
      _errorText = null;
      _needsAccountCreation = false;
    });

    try {
      final phone = Formatters.indianPhone(_phoneController.text.trim());
      final isNew = await ref
          .read(authProvider.notifier)
          .verifyOtp(_otpController.text.trim(), phone: phone);

      if (!mounted) return;
      if (isNew) {
        setState(() {
          _needsAccountCreation = true;
          _errorText =
              'No Yaatra account found for this number. Create an account to continue.';
        });
      } else {
        final user = await ref.read(currentUserProvider.future);
        if (!mounted) return;
        context.go(user?.isAdmin == true ? '/admin' : '/home');
      }
    } catch (e) {
      if (mounted) setState(() => _errorText = _extractError(e));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _resendOtp() async {
    if (_resendSeconds > 0 || _isLoading) return;
    setState(() {
      _isLoading = true;
      _errorText = null;
    });
    try {
      final phone = Formatters.indianPhone(_phoneController.text.trim());
      await ref.read(authProvider.notifier).resendOtp(phone: phone);
      if (mounted) {
        _startResendCooldown();
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Verification code resent')),
        );
      }
    } catch (e) {
      if (mounted) setState(() => _errorText = _extractError(e));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _loginWithPassword() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    setState(() {
      _isLoading = true;
      _errorText = null;
      _needsAccountCreation = false;
    });

    try {
      final phone = Formatters.indianPhone(_phoneController.text.trim());
      await ref.read(authProvider.notifier).loginWithPassword(
            phone: phone,
            password: _passwordController.text,
          );
      if (!mounted) return;
      final user = await ref.read(currentUserProvider.future);
      if (!mounted) return;
      context.go(user?.isAdmin == true ? '/admin' : '/home');
    } catch (e) {
      if (mounted) setState(() => _errorText = _extractError(e));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _openRegisterWithPhone() {
    final raw = _phoneController.text.trim();
    final query = raw.isNotEmpty ? '?phone=${Uri.encodeComponent(raw)}' : '';
    context.push('/register$query');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SizedBox(height: 16),
                Row(
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: AppColors.primary,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Icon(
                        Icons.directions_car_rounded,
                        size: 24,
                        color: AppColors.onPrimary,
                      ),
                    ),
                    const SizedBox(width: 12),
                    const Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Yaatra',
                          style: TextStyle(
                            fontFamily: 'Poppins',
                            fontSize: 22,
                            fontWeight: FontWeight.w700,
                            color: AppColors.textPrimary,
                            letterSpacing: -0.4,
                          ),
                        ),
                        Text(
                          'Trusted urban rides & carpool',
                          style: TextStyle(
                            fontFamily: 'Poppins',
                            fontSize: 12,
                            color: AppColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 36),
                const Text(
                  'Welcome back',
                  style: TextStyle(
                    fontFamily: 'Poppins',
                    fontSize: 28,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary,
                    letterSpacing: -0.5,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  _mode == _LoginMode.otp
                      ? (_otpSent
                          ? 'Enter the 6-digit code sent to your phone'
                          : 'Sign in with a one-time verification code')
                      : 'Sign in with your phone number and password',
                  style: const TextStyle(
                    fontFamily: 'Poppins',
                    fontSize: 14,
                    color: AppColors.textSecondary,
                  ),
                ),
                const SizedBox(height: 24),
                _buildModeToggle(),
                const SizedBox(height: 20),
                AppCard(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Phone Number',
                        style: TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 13,
                          fontWeight: FontWeight.w500,
                          color: AppColors.textSecondary,
                        ),
                      ),
                      const SizedBox(height: 8),
                      AppTextField(
                        controller: _phoneController,
                        hintText: '9876543210',
                        keyboardType: TextInputType.phone,
                        maxLength: 10,
                        readOnly: _mode == _LoginMode.otp && _otpSent,
                        inputFormatters: [
                          FilteringTextInputFormatter.digitsOnly,
                        ],
                        validator: Validators.phone,
                        prefix: const Padding(
                          padding: EdgeInsets.only(right: 8),
                          child: Text(
                            '+91',
                            style: TextStyle(
                              fontFamily: 'Poppins',
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                              color: AppColors.textPrimary,
                            ),
                          ),
                        ),
                      ),
                      if (_mode == _LoginMode.otp && _otpSent) ...[
                        const SizedBox(height: 16),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Text(
                              'Verification Code',
                              style: TextStyle(
                                fontFamily: 'Poppins',
                                fontSize: 13,
                                fontWeight: FontWeight.w500,
                                color: AppColors.textSecondary,
                              ),
                            ),
                            TextButton(
                              onPressed: () {
                                setState(() {
                                  _otpSent = false;
                                  _otpController.clear();
                                  _errorText = null;
                                  _needsAccountCreation = false;
                                });
                              },
                              child: const Text('Change number'),
                            ),
                          ],
                        ),
                        AppTextField(
                          controller: _otpController,
                          hintText: '6-digit code',
                          keyboardType: TextInputType.number,
                          maxLength: 6,
                          autofocus: true,
                          inputFormatters: [
                            FilteringTextInputFormatter.digitsOnly,
                          ],
                          onFieldSubmitted: (_) => _verifyOtp(),
                        ),
                        const SizedBox(height: 8),
                        Align(
                          alignment: Alignment.centerRight,
                          child: TextButton(
                            onPressed: _resendSeconds == 0 ? _resendOtp : null,
                            child: Text(
                              _resendSeconds > 0
                                  ? 'Resend in ${_resendSeconds}s'
                                  : 'Resend code',
                            ),
                          ),
                        ),
                      ],
                      if (_mode == _LoginMode.password) ...[
                        const SizedBox(height: 16),
                        const Text(
                          'Password',
                          style: TextStyle(
                            fontFamily: 'Poppins',
                            fontSize: 13,
                            fontWeight: FontWeight.w500,
                            color: AppColors.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 8),
                        AppTextField(
                          controller: _passwordController,
                          hintText: 'Enter your password',
                          obscureText: _obscurePassword,
                          prefixIcon: Icons.lock_outline,
                          validator: (v) => (v == null || v.isEmpty)
                              ? 'Password is required'
                              : null,
                          suffixIcon: IconButton(
                            icon: Icon(
                              _obscurePassword
                                  ? Icons.visibility_outlined
                                  : Icons.visibility_off_outlined,
                              color: AppColors.textMuted,
                              size: 20,
                            ),
                            onPressed: () => setState(
                              () => _obscurePassword = !_obscurePassword,
                            ),
                          ),
                          onFieldSubmitted: (_) => _loginWithPassword(),
                        ),
                      ],
                      if (_errorText != null) ...[
                        const SizedBox(height: 14),
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: AppColors.error.withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: AppColors.errorBorder),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                _errorText!,
                                style: const TextStyle(
                                  fontFamily: 'Poppins',
                                  fontSize: 13,
                                  color: AppColors.errorText,
                                ),
                              ),
                              if (_needsAccountCreation) ...[
                                const SizedBox(height: 8),
                                TextButton(
                                  onPressed: _openRegisterWithPhone,
                                  style: TextButton.styleFrom(
                                    padding: EdgeInsets.zero,
                                    minimumSize: const Size(0, 32),
                                  ),
                                  child: const Text('Create an account ->'),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ],
                      const SizedBox(height: 20),
                      PrimaryButton(
                        text: _mode == _LoginMode.otp
                            ? (_otpSent ? 'Verify & Sign In' : 'Send Code')
                            : 'Sign In',
                        isLoading: _isLoading,
                        onPressed: _mode == _LoginMode.otp
                            ? (_otpSent ? _verifyOtp : _sendOtp)
                            : _loginWithPassword,
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 24),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Text(
                      'New to Yaatra?',
                      style: TextStyle(
                        fontFamily: 'Poppins',
                        fontSize: 14,
                        color: AppColors.textSecondary,
                      ),
                    ),
                    TextButton(
                      onPressed: _openRegisterWithPhone,
                      child: const Text('Create account'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildModeToggle() {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          _ModeTab(
            label: 'Phone OTP',
            isSelected: _mode == _LoginMode.otp,
            onTap: () {
              setState(() {
                _mode = _LoginMode.otp;
                _errorText = null;
                _needsAccountCreation = false;
              });
            },
          ),
          _ModeTab(
            label: 'Password',
            isSelected: _mode == _LoginMode.password,
            onTap: () {
              setState(() {
                _mode = _LoginMode.password;
                _otpSent = false;
                _errorText = null;
                _needsAccountCreation = false;
              });
            },
          ),
        ],
      ),
    );
  }
}

class _ModeTab extends StatelessWidget {
  final String label;
  final bool isSelected;
  final VoidCallback onTap;

  const _ModeTab({
    required this.label,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(
            color: isSelected ? AppColors.primary : Colors.transparent,
            borderRadius: BorderRadius.circular(10),
          ),
          child: Text(
            label,
            textAlign: TextAlign.center,
            style: TextStyle(
              fontFamily: 'Poppins',
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color:
                  isSelected ? AppColors.onPrimary : AppColors.textSecondary,
            ),
          ),
        ),
      ),
    );
  }
}
