class WalletData {
  final String walletId;
  final double balance;
  final List<WalletTransaction> recentTransactions;

  WalletData({
    required this.walletId,
    required this.balance,
    required this.recentTransactions,
  });

  factory WalletData.fromJson(Map<String, dynamic> json) {
    return WalletData(
      walletId: json['walletId']?.toString() ?? json['id']?.toString() ?? '',
      balance: double.tryParse(json['balance']?.toString() ?? '0') ??
          (json['balance'] as num?)?.toDouble() ??
          0,
      recentTransactions: (json['recentTransactions'] as List? ?? [])
          .whereType<Map>()
          .map((e) =>
              WalletTransaction.fromJson(Map<String, dynamic>.from(e)))
          .toList(),
    );
  }
}

class WalletTransaction {
  final String id;
  final String walletId;
  final double amount;
  final String type;
  final String? referenceId;
  final DateTime createdAt;

  WalletTransaction({
    required this.id,
    required this.walletId,
    required this.amount,
    required this.type,
    this.referenceId,
    required this.createdAt,
  });

  factory WalletTransaction.fromJson(Map<String, dynamic> json) {
    return WalletTransaction(
      id: json['id']?.toString() ?? '',
      walletId: json['walletId']?.toString() ?? '',
      amount: double.tryParse(json['amount']?.toString() ?? '0') ?? 0,
      type: json['type']?.toString() ?? '',
      referenceId: json['referenceId']?.toString(),
      createdAt: DateTime.tryParse(json['createdAt']?.toString() ?? '') ??
          DateTime.now(),
    );
  }

  bool get isCredit {
    final upper = type.toUpperCase();
    return upper == 'TOPUP' ||
        upper == 'REFUND' ||
        upper == 'CREDIT' ||
        upper == 'EARNING';
  }
}
