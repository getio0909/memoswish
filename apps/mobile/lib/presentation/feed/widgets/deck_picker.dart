import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../l10n/localization.dart';
import '../../layout/deck_labels.dart';
import '../../layout/reading_layout.dart';
import '../feed_controller.dart';

/// 搜索优先的卡组选择：输入即筛选，方向键移动，回车选中。
class DeckPicker extends ConsumerStatefulWidget {
  const DeckPicker({super.key, required this.controller});

  final FeedController controller;

  @override
  ConsumerState<DeckPicker> createState() => _DeckPickerState();
}

class _DeckPickerState extends ConsumerState<DeckPicker> {
  final _optionKeys = <String?, GlobalKey>{};
  String _query = '';

  /// 键盘高亮的选项；null 表示还没用过方向键，回车取第一个匹配。
  int? _highlighted;

  void _select(String? id) {
    Navigator.of(context).pop();
    widget.controller.selectDeck(id);
  }

  void _move(int step, List<String?> ids) {
    if (ids.isEmpty) return;
    final next = _highlighted == null ? (step > 0 ? 0 : ids.length - 1) : (_highlighted! + step) % ids.length;
    setState(() => _highlighted = next);
    final target = _optionKeys[ids[next]]?.currentContext;
    if (target != null) Scrollable.ensureVisible(target, alignment: 0.5);
  }

  @override
  Widget build(BuildContext context) {
    final s = stringsOf(context);
    final theme = Theme.of(context);
    final color = theme.colorScheme;
    final state = ref.watch(feedControllerProvider);
    final decks = [
      for (final deck in state.decks)
        if ('${deck.title} ${deckSummary(deck.description) ?? ''}'.toLowerCase().contains(_query)) deck,
    ];
    // 搜索时只留匹配的卡组，回车不会误选「全部卡组」。
    final ids = <String?>[if (_query.isEmpty) null, for (final deck in decks) deck.id];
    final highlighted = _highlighted != null && _highlighted! < ids.length ? _highlighted : null;

    Widget option(int index, {String? id, required String title, String? fullTitle, String? summary}) {
      final selected = state.selectedDeckId == id;
      final active = index == highlighted;
      return Semantics(
        key: _optionKeys.putIfAbsent(id, GlobalKey.new),
        selected: selected,
        child: ListTile(
          key: ValueKey(id == null ? 'deck-option-all' : 'deck-option-$id'),
          minTileHeight: 56,
          contentPadding: const EdgeInsets.symmetric(horizontal: 12),
          leading: Icon(id == null ? Icons.all_inbox_outlined : Icons.style_outlined, color: color.onSurfaceVariant),
          trailing: selected ? Icon(Icons.check, color: color.primary) : null,
          selected: selected,
          selectedColor: color.onSurface,
          selectedTileColor: color.secondaryContainer,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(ReadingLayout.fieldRadius),
            side: active ? BorderSide(color: color.onSurface, width: 2) : BorderSide.none,
          ),
          title: Text(title, semanticsLabel: fullTitle),
          subtitle: summary == null ? null : Text(summary),
          onTap: () => _select(id),
        ),
      );
    }

    final deckOptions = <Widget>[
      for (final (index, deck) in decks.indexed)
        option(
          index + (_query.isEmpty ? 1 : 0),
          id: deck.id,
          title: shortDeckTitle(context, deck.title),
          fullTitle: deck.title,
          summary: deckSummary(deck.description) ?? s.deckCardCount(deck.cardCount),
        ),
    ];

    return SafeArea(
      child: Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
        child: ListView(
          key: const ValueKey('deck-picker'),
          shrinkWrap: true,
          padding: const EdgeInsets.fromLTRB(12, 8, 12, 16),
          children: [
            Row(
              children: [
                Expanded(
                  child: CallbackShortcuts(
                    bindings: {
                      const SingleActivator(LogicalKeyboardKey.arrowDown): () => _move(1, ids),
                      const SingleActivator(LogicalKeyboardKey.arrowUp): () => _move(-1, ids),
                    },
                    child: TextField(
                      textInputAction: TextInputAction.search,
                      decoration: InputDecoration(
                        labelText: s.searchDecks,
                        floatingLabelBehavior: FloatingLabelBehavior.never,
                        prefixIcon: const Icon(Icons.search),
                        filled: false,
                        border: InputBorder.none,
                        enabledBorder: InputBorder.none,
                        focusedBorder: InputBorder.none,
                      ),
                      onChanged: (value) => setState(() {
                        _query = value.trim().toLowerCase();
                        _highlighted = null;
                      }),
                      onSubmitted: (_) {
                        final index = highlighted ?? (_query.isEmpty ? null : 0);
                        if (index != null && index < ids.length) _select(ids[index]);
                      },
                    ),
                  ),
                ),
                IconButton(
                  tooltip: s.closeDeckPicker,
                  onPressed: () => Navigator.of(context).pop(),
                  icon: const Icon(Icons.close),
                ),
              ],
            ),
            const Divider(height: 1),
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 16, 12, 8),
              child: Semantics(
                header: true,
                child: Text(s.selectDeck, style: theme.textTheme.titleSmall?.copyWith(color: color.onSurfaceVariant)),
              ),
            ),
            if (_query.isEmpty) option(0, title: s.allDecks),
            if (state.decksLoading) LinearProgressIndicator(semanticsLabel: s.loading),
            if (state.decksError != null) ...[
              Text(localizedError(s, state.decksError!)),
              TextButton(onPressed: widget.controller.loadDecks, child: Text(s.retry)),
            ] else if (!state.decksLoading && decks.isEmpty)
              Padding(
                padding: const EdgeInsets.all(24),
                child: Text(
                  _query.isEmpty ? s.emptyDecks : s.catalogNoSearchResults,
                  textAlign: TextAlign.center,
                  style: TextStyle(color: color.onSurfaceVariant),
                ),
              ),
            for (final deck in deckOptions) Padding(padding: const EdgeInsets.only(top: 4), child: deck),
          ],
        ),
      ),
    );
  }
}
