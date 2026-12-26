/// 本人公开的卡组集中在一处：待确认的提案、已公开的卡组和收到的反馈。
library;

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../domain/domain.dart';
import '../accessibility/motion.dart';
import '../l10n/localization.dart';
import '../layout/deck_labels.dart';
import '../layout/form_page.dart';
import '../layout/notice.dart';
import '../layout/reading_layout.dart';
import '../layout/section_card.dart';
import '../layout/status_badge.dart';
import '../providers.dart';
import '../settings/server_info_provider.dart';
import 'community_common.dart';
import 'community_providers.dart';
import 'deck_preview_screen.dart';
import 'owner_reports_screen.dart';
import 'publish_screen.dart';

/// 已公开的卡组；旧服务端不能列出时为空。
final publishedDecksProvider = FutureProvider.autoDispose<List<PublishedDeck>?>((ref) async {
  ref.watch(communityRevisionProvider);
  if (ref.watch(currentServerInfoProvider)?.supportsPublishedDecks != true) return null;
  return ref.watch(communityRepositoryProvider).published();
}, retry: (_, _) => null);

final _pendingProposalsProvider = FutureProvider.autoDispose<List<CommunityProposalPreview>>((ref) {
  ref.watch(communityRevisionProvider);
  return ref.watch(communityRepositoryProvider).pending();
}, retry: (_, _) => null);

final _publicNameProvider = FutureProvider.autoDispose<String?>((ref) async {
  ref.watch(communityRevisionProvider);
  return (await ref.watch(communityRepositoryProvider).profile()).author?.pseudonym;
}, retry: (_, _) => null);

Future<void> openSharedDecks(BuildContext context) =>
    Navigator.of(context).push(motionPageRoute<void>(context, builder: (_) => const SharedDecksScreen()));

class SharedDecksScreen extends ConsumerWidget {
  const SharedDecksScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final s = stringsOf(context);
    final session = ref.watch(sessionProvider);
    if (session == null || !{'owner', 'admin'}.contains(session.user?.role)) {
      return FormPage(title: s.sharedDecksTitle, children: [Text(s.communityUnavailable)]);
    }
    final decks = ref.watch(publishedDecksProvider);
    final pending = ref.watch(_pendingProposalsProvider);
    final loading = decks.isLoading || pending.isLoading;
    final error = decks.error ?? pending.error;
    final published = decks.value;
    final proposals = pending.value ?? const <CommunityProposalPreview>[];

    // AI 助手代为准备公开卡组前，要求先有公开名字，所以这里能单独设置，不必先发布一次。
    final name = ref.watch(_publicNameProvider);
    Future<void> rename() async {
      final repository = ref.read(communityRepositoryProvider);
      final chosen = await showDialog<String>(
        context: context,
        animationStyle: motionStyleOf(context),
        builder: (_) => _NameDialog(name.value ?? ''),
      );
      if (chosen == null || !context.mounted) return;
      try {
        await repository.rememberAuthor(chosen);
        if (context.mounted) ref.read(communityRevisionProvider.notifier).changed();
      } catch (error) {
        if (context.mounted) communityToast(context, communityError(context, error));
      }
    }

    Future<void> publish({CommunityProposalPreview? proposal}) async {
      await openPublishScreen(context, proposal: proposal);
      if (context.mounted) ref.read(communityRevisionProvider.notifier).changed();
    }

    return FormPage(
      title: s.sharedDecksTitle,
      busy: loading,
      primary: FilledButton.icon(
        key: const ValueKey('publish-new'),
        onPressed: publish,
        icon: const Icon(Icons.add),
        label: Text(s.communityPublish),
      ),
      children: [
        if (error != null && !loading)
          Notice(
            message: communityError(context, error),
            tone: NoticeTone.error,
            action: s.retry,
            onAction: () => ref.read(communityRevisionProvider.notifier).changed(),
          ),
        if (proposals.isNotEmpty)
          SectionCard(
            title: s.communityPending,
            children: [
              for (final proposal in proposals)
                ListTile(
                  leading: const Icon(Icons.pending_actions_outlined),
                  title: Text(shortDeckTitle(context, proposal.snapshot.title)),
                  subtitle: proposal.clientLabel == null ? null : Text(s.publishPreparedBy(proposal.clientLabel!)),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => unawaited(publish(proposal: proposal)),
                ),
            ],
          ),
        if (published != null && published.isNotEmpty)
          SectionCard(
            title: s.sharedDecksPublic,
            children: [
              for (final deck in published)
                ListTile(
                  key: ValueKey(('published', deck.publicDeckId)),
                  leading: const Icon(Icons.public),
                  title: Text(shortDeckTitle(context, deck.title)),
                  subtitle: Text(
                    [
                      s.deckCardCount(deck.cardCount),
                      if (deck.addedByCount > 0) s.communityAddedCount(deck.addedByCount),
                      s.communityVersion(deck.publicVersion),
                    ].join(' · '),
                  ),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => openCommunityDetail(context, deck.publicDeckId),
                ),
            ],
          )
        else if (error == null && proposals.isEmpty && !loading) ...[
          const SizedBox(height: 24),
          const Center(child: StatusBadge(Icons.public)),
          Text(
            published == null ? s.publishIntro : s.sharedDecksEmpty,
            style: ReadingLayout.description,
            textAlign: TextAlign.center,
          ),
        ],
        SectionCard(
          children: [
            if (name.hasValue)
              ListTile(
                key: const ValueKey('public-name'),
                leading: const Icon(Icons.badge_outlined),
                title: Text(s.communityName),
                subtitle: Text(name.value ?? s.publicNameUnset),
                trailing: const Icon(Icons.chevron_right),
                onTap: rename,
              ),
            if (ref.watch(communityCardReportsProvider).asData?.value == true)
              ListTile(
                key: const ValueKey('owner-card-reports'),
                leading: const Icon(Icons.flag_outlined),
                title: Text(s.communityOwnerReports),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => openOwnerCardReports(context),
              ),
          ],
        ),
      ],
    );
  }
}

class _NameDialog extends StatefulWidget {
  const _NameDialog(this.name);
  final String name;

  @override
  State<_NameDialog> createState() => _NameDialogState();
}

class _NameDialogState extends State<_NameDialog> {
  late final _name = TextEditingController(text: widget.name);

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final s = stringsOf(context);
    final name = _name.text.trim();
    return AlertDialog(
      scrollable: true,
      title: Text(s.communityName),
      content: TextField(
        key: const ValueKey('public-name-field'),
        controller: _name,
        autofocus: true,
        maxLength: 80,
        decoration: InputDecoration(helperText: s.publishNameHint, helperMaxLines: 8, counterText: ''),
        onChanged: (_) => setState(() {}),
        onSubmitted: name.isEmpty ? null : (value) => Navigator.pop(context, value.trim()),
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: Text(s.cancelAction)),
        FilledButton(
          key: const ValueKey('public-name-save'),
          onPressed: name.isEmpty ? null : () => Navigator.pop(context, name),
          child: Text(s.saveAction),
        ),
      ],
    );
  }
}
