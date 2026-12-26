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
        if (ref.watch(communityCardReportsProvider).asData?.value == true)
          SectionCard(
            children: [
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
