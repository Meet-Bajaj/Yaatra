import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import '../../../../core/api/api_endpoints.dart';
import '../../../../core/api/dio_client.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/app_card.dart';
import '../../../../core/widgets/empty_state.dart';
import '../../../../core/widgets/error_state.dart';
import '../../../../core/widgets/primary_button.dart';

final documentsProvider =
    FutureProvider<List<Map<String, dynamic>>>((ref) async {
  final dio = ref.read(dioClientProvider).dio;
  final response = await dio.get(ApiEndpoints.usersDocuments);
  final raw = response.data is List ? response.data as List : [];
  return raw.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
});

class DocumentsPage extends ConsumerWidget {
  const DocumentsPage({super.key});

  Future<void> _deleteDocument(
    BuildContext context,
    WidgetRef ref,
    String docId,
  ) async {
    final confirmed = await showConfirmSheet(
      context,
      title: 'Delete document?',
      message: 'You can re-upload a fresh image anytime.',
      confirmLabel: 'Delete',
      isDestructive: true,
    );
    if (!confirmed) return;

    try {
      final dio = ref.read(dioClientProvider).dio;
      await dio.delete(ApiEndpoints.userDocumentById(docId));
      ref.invalidate(documentsProvider);
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Delete failed: $e')),
        );
      }
    }
  }

  Future<void> _showUploadSheet(BuildContext context, WidgetRef ref) async {
    String selectedType = 'DRIVING_LICENSE';
    XFile? pickedFile;
    bool uploading = false;
    final picker = ImagePicker();

    const types = [
      ('AADHAAR', 'Aadhaar Card'),
      ('DRIVING_LICENSE', 'Driving License'),
      ('PAN', 'PAN Card'),
    ];

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Upload KYC Document',
                  style: TextStyle(
                    fontFamily: 'Poppins',
                    fontSize: 18,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 14),
                DropdownButtonFormField<String>(
                  initialValue: selectedType,
                  dropdownColor: AppColors.surfaceElevated,
                  decoration: const InputDecoration(labelText: 'Document Type'),
                  items: types
                      .map((t) => DropdownMenuItem(value: t.$1, child: Text(t.$2)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setModalState(() => selectedType = v);
                  },
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () async {
                          final file = await picker.pickImage(
                            source: ImageSource.gallery,
                            imageQuality: 85,
                          );
                          if (file != null) {
                            setModalState(() => pickedFile = file);
                          }
                        },
                        icon: const Icon(Icons.photo_library_outlined, size: 18),
                        label: const Text('Gallery'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () async {
                          final file = await picker.pickImage(
                            source: ImageSource.camera,
                            imageQuality: 85,
                          );
                          if (file != null) {
                            setModalState(() => pickedFile = file);
                          }
                        },
                        icon: const Icon(Icons.camera_alt_outlined, size: 18),
                        label: const Text('Camera'),
                      ),
                    ),
                  ],
                ),
                if (pickedFile != null) ...[
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceElevated,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: AppColors.border),
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.check_circle,
                          size: 18,
                          color: AppColors.successText,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            pickedFile!.name,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontFamily: 'Poppins',
                              fontSize: 13,
                              color: AppColors.textPrimary,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
                const SizedBox(height: 18),
                PrimaryButton(
                  text: 'Upload Document',
                  isLoading: uploading,
                  onPressed: pickedFile == null
                      ? null
                      : () async {
                          setModalState(() => uploading = true);
                          try {
                            final dio = ref.read(dioClientProvider).dio;
                            final formData = FormData.fromMap({
                              'docType': selectedType,
                              'file': await MultipartFile.fromFile(
                                pickedFile!.path,
                                filename: pickedFile!.name,
                              ),
                            });
                            await dio.post(
                              ApiEndpoints.usersDocuments,
                              data: formData,
                            );
                            ref.invalidate(documentsProvider);
                            if (ctx.mounted) Navigator.pop(ctx);
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text(
                                    'Document uploaded for verification',
                                  ),
                                ),
                              );
                            }
                          } catch (e) {
                            setModalState(() => uploading = false);
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(content: Text('Upload failed: $e')),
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
    final docsAsync = ref.watch(documentsProvider);

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(title: const Text('KYC Documents')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showUploadSheet(context, ref),
        backgroundColor: AppColors.primary,
        foregroundColor: AppColors.onPrimary,
        icon: const Icon(Icons.upload_file),
        label: const Text('Upload'),
      ),
      body: docsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorState(
          title: 'Could not load documents',
          subtitle: e.toString(),
          actionText: 'Retry',
          onAction: () => ref.invalidate(documentsProvider),
        ),
        data: (docs) {
          if (docs.isEmpty) {
            return EmptyState(
              icon: Icons.description_outlined,
              title: 'No KYC documents yet',
              subtitle:
                  'Upload your Driving License, Aadhaar, or PAN card for verification.',
              actionText: 'Upload Document',
              onAction: () => _showUploadSheet(context, ref),
            );
          }

          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: docs.length,
            separatorBuilder: (_, _) => const SizedBox(height: 12),
            itemBuilder: (_, index) {
              final doc = docs[index];
              final status = (doc['status'] ?? 'PENDING').toString();
              final docType =
                  (doc['docType'] ?? doc['type'] ?? 'DOCUMENT').toString();
              final docId = doc['id']?.toString() ?? '';
              final reason = doc['rejectionReason']?.toString();

              return AppCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 42,
                          height: 42,
                          decoration: BoxDecoration(
                            color: AppColors.surfaceElevated,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Icon(
                            Icons.badge_outlined,
                            color: AppColors.textPrimary,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                docType.replaceAll('_', ' '),
                                style: const TextStyle(
                                  fontFamily: 'Poppins',
                                  fontSize: 15,
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.textPrimary,
                                ),
                              ),
                              const SizedBox(height: 4),
                              StatusBadge.forStatus(status),
                            ],
                          ),
                        ),
                        if (docId.isNotEmpty)
                          IconButton(
                            onPressed: () =>
                                _deleteDocument(context, ref, docId),
                            icon: const Icon(
                              Icons.delete_outline,
                              color: AppColors.errorText,
                            ),
                          ),
                      ],
                    ),
                    if (reason != null && reason.isNotEmpty) ...[
                      const SizedBox(height: 10),
                      Text(
                        'Reason: $reason',
                        style: const TextStyle(
                          fontFamily: 'Poppins',
                          fontSize: 12,
                          color: AppColors.errorText,
                        ),
                      ),
                    ],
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
