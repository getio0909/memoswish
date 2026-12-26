import 'package:flutter/material.dart';

import '../accessibility/motion.dart';
import '../l10n/localization.dart';

/// 只有不能轻易挽回的操作才先确认。按钮写明会做什么，焦点先落在取消上。
Future<bool> confirmAction(
  BuildContext context, {
  required String title,
  required String message,
  required String action,
  String? cancel,
  bool danger = true,
  Key? actionKey,
}) async =>
    await showDialog<bool>(
      context: context,
      animationStyle: motionStyleOf(context),
      builder: (dialog) {
        final scheme = Theme.of(dialog).colorScheme;
        return AlertDialog(
          title: Text(title),
          content: SingleChildScrollView(child: Text(message)),
          actions: [
            TextButton(
              autofocus: true,
              onPressed: () => Navigator.pop(dialog, false),
              child: Text(cancel ?? stringsOf(dialog).cancelAction),
            ),
            FilledButton(
              key: actionKey,
              style: danger
                  ? FilledButton.styleFrom(backgroundColor: scheme.error, foregroundColor: scheme.onError)
                  : null,
              onPressed: () => Navigator.pop(dialog, true),
              child: Text(action),
            ),
          ],
        );
      },
    ) ??
    false;

/// 有没保存的内容时，离开前问一句。
Future<bool> confirmDiscard(BuildContext context) {
  final s = stringsOf(context);
  return confirmAction(
    context,
    title: s.unsavedTitle,
    message: s.unsavedMessage,
    action: s.unsavedDiscard,
    cancel: s.unsavedKeep,
  );
}

/// 填了一半时返回，先问一句再丢弃；没有改动时直接返回。
class UnsavedGuard extends StatelessWidget {
  const UnsavedGuard({super.key, required this.dirty, required this.child});

  /// 返回时才读取，输入框每次变化不必重建整页。
  final bool Function() dirty;
  final Widget child;

  @override
  Widget build(BuildContext context) => PopScope<Object?>(
    canPop: false,
    onPopInvokedWithResult: (popped, _) async {
      if (popped) return;
      final navigator = Navigator.of(context);
      if (!dirty() || await confirmDiscard(context)) {
        if (navigator.mounted) navigator.pop();
      }
    },
    child: child,
  );
}
