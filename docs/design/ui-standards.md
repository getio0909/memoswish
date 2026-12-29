# Memoswish mobile UI standard · 移动端界面规范

On a commute, a learner should be able to identify the prompt in under two seconds, turn it over with either hand, and read an example without accidentally advancing. The feed presents one card per page. Full explanations, complete source and attribution are available at deliberate stops. BGM, TTS, synchronized captions and private/offline study remain part of the experience.

## 1. Phone evidence and scope

The 720 × 1600 px Android dogfood showed a legible command prompt and a recognizable **阅读完整内容** action. It also showed hidden primary destinations, truncated commands, raw catalog metadata and a picker crowded by bilingual titles and source notes. These observations inform the ergonomic and engineering rules below. The golden and guidance checks in §7 cover rendering and interaction. Physical reach, assistive technology and frame timing require device qualification.

## 2. Reach, gestures and recognition

**Portrait reach map.** On 6–7 inch phones, measure the usable height H from the top to the bottom of the safe area. The lower third (y ≥ 2H/3) holds the frequently repeated actions. The middle third holds the prompt and permits a broad swipe or tap with either thumb. The upper third carries context and occasional navigation. For a 360 × 800 dp fixture with top/bottom insets of 24/24 dp, those boundaries are at screen y ≈ 275 and 525 dp. Insets are fixture values. These are product placement rules. Reach varies with grip, handedness, hand size and phone width. Verify both hands on physical devices. [Bergstrom-Lehtovirta & Oulasvirta, thumb reach model](https://doi.org/10.1145/2556288.2557354)

**Size and distance.** Every app control has an actual hit and focus rectangle of at least **48 × 48 dp**. Leave **8 dp clear edge-to-edge** between independent neighboring targets, horizontally and vertically, including tabs, copy and dismiss. Full-width rows in one group may touch when each is at least **52 dp** high and a hairline separates them. The face gesture surface ends before interactive children. A switch and its row act as one target. An icon can be 22–24 dp.

Fitts’s law models movement time as a + b log₂(1 + D/W), with W measured along the approach. For a 48 dp target, reducing travel from 192 to 96 dp reduces modeled difficulty from 2.32 to 1.58 bits. Keep controls stable across faces and give the reader entry a full-width target in More.

Place hide, block, report, disconnect and account removal behind a named menu or in Settings, away from the repeated tap path. Separate the destructive choice from its opener and give irreversible actions an explicit, scoped confirmation with Cancel initially focused. [Fitts model and approach direction](https://www.yorku.ca/mack/CHI92.html) · [Android touch targets and spacing](https://support.google.com/accessibility/android/answer/7101858?hl=en) · [Apple HIG, 44 × 44 pt button hit region](https://developer.apple.com/design/human-interface-guidelines/buttons)

| Gesture | Visible single-pointer alternative | Ownership |
|---|---|---|
| Swipe up / down on feed | 更多操作 → 下一张 / 上一张, including in guest preview | In Study, advance one page on release after vertical travel of at least the greater of 24 dp and 20% of the pager height. A flick can advance after 24 dp if release speed is at least 300 dp/s in the same direction. Recent velocity expires after 40 ms without movement. For gestures up to 300 ms, also consider the average from touch-down to lift. If recent movement has expired, the lift position must extend net travel to count. Study snaps in 275 ms with `Curves.easeOutCubic`, or lands immediately with Reduce Motion. From 24 dp of travel, a label on the seam between the cards names the neighbor. It inverts and reads “Release for the next card” once release alone would page. Dragging back under the distance withdraws it. Show no label where there is no neighbor. Keep the unavailable direction visibly disabled at a boundary. |
| Tap face / double-tap / long-press | 翻转 / 收藏 / 更多操作 → 要点整理 | Share the current card’s action handlers. Double-tap and long-press must not also flip. Opening a sheet pauses the relevant exposure. |
| Drag within a long example list or overflowed prompt | Visible previous/next-section or page buttons in that region when it overflows, plus the full reader. For other long lists, show compact page controls when the list overflows. | In Study, a drag that moves the content stays there until lift. A fresh outward drag starting within 1 dp of the edge uses the Study paging thresholds. A drag on a face whose content fits or on the gutter pages directly. Horizontal drags stay with the horizontal scrollable. Copy, select and link taps belong to the child. |
| Drag down a sheet / system back gesture / drag a setting slider | 关闭 or 取消 / labeled back button / labeled decrease and increase by one displayed step | Restore focus to the opener. Respect OS navigation insets. No swipe-only dismiss, reveal, reorder or destructive command. |

Use `StudyActionScope` and the active card/generation checks for touch, keyboard and semantics. Keep Alt+Up/Down for paging and Alt+F/S/E/H/R for flip, save, explain, hide and read. Scope these shortcuts to the current study route and suspend them while editing text. A visible button may open a labeled menu one tap away. Standard scrolling remains available alongside these controls. WCAG 2.2 AA adopts a 24 × 24 **CSS px** target criterion with exceptions. This app uses the larger Android hit area across platforms. [WCAG pointer gestures, dragging and target size](https://www.w3.org/TR/WCAG22/#pointer-gestures) · [Android control descriptions](https://developer.android.com/guide/topics/ui/accessibility/apps)

**Two-second test.** Show the screenshot command fixture, an unfamiliar vocabulary card and a prose prompt individually for 1.8 s, in randomized order, then mask the screen. Ask “What was the command or term, and what did it mean or ask you to recall?” For an intentional recall question, score identification of the task without requiring the hidden answer. Acceptance target: at least 8 of 10 fluent readers identify both parts on each fixture. Separately, five left-hand and five right-hand trials on each of a 6-inch-class and a 7-inch-class phone must complete five flip/save/reader cycles with at least 90% first-tap accuracy per hand, no unintended hide or page, and no required regrip for flip. Record observed misses. These are proposed usability tests.

## 3. Tokens and reading measure

**Index cards.** The app looks like a box of index cards. The three home pages show white cards on a blue desk (`surfaceDim`). Every other page is one card held close: a title, a red line, then rows on blue rules. Build it from `layout/paper.dart`.

- A rule never crosses text. Draw rules between blocks and in the empty rest of a card, never behind words.
- Write in the handwritten face (`written(...)`, LXGW WenKai Lite) what a person would write on a card or a tab: titles, deck names, prompts, quotes, section headings, tabs and buttons. Everything that explains uses the system sans. The handwritten face has one weight, so never ask for bold.
- Everything on the desk starts and ends on the same two lines, `Paper.deskMargin` (16 dp) from the screen edges: page titles, cards, buttons and tabs. The tilted cards may lean out past them.
- Spread the blue rules evenly over the empty rest of a card, about 36 dp apart, so the last row ends exactly at the card’s edge or at the credit row.
- One outline per thing. No boxes inside boxes, no icons in front of rows, no round badges, no gradients and no shadows on cards.
- Two tilted cards show under a card when more follow. The last card lies alone.
- A saved card gets a red ribbon at its top right.
- Labels side by side keep one letter size. When one does not fit, shrink them together with `ReadingLayout.fitTogether`.
- The desk is one plain color. People can pick blue, rose, ocean or forest, all about equally light, or their own picture under a veil of the blue. The desk shows on the three home pages and on the page where it is chosen; every other page is plain paper. Take the desk from `AppearanceDesk`, never paint `surfaceDim` on a home page.
- Red text goes on cards only. On the desk it is below 4.5:1, so use ink there.

Flutter logical pixels are denoted **dp**. Font sizes below are **base sp** with line boxes at scale 1.0. Resolve text through the platform scaler once. Use the existing Material 3 `buildMemoswishTheme`, `ColorScheme`, `ReadingLayout` and `BrandMark`; keep edition names in `brand/names.json`. Use the existing platform sans with CJK fallback and platform monospace with CJK fallback. Preserve the generated brand art and its decorative semantics. [App theme](../../apps/mobile/lib/presentation/theme.dart) · [Brand source and use](../../apps/mobile/assets/brand/README.md) · [Material 3 color roles](https://m3.material.io/styles/color/roles) · [Material 3 typography](https://m3.material.io/styles/typography/applying-type)

| Role | Light / dark sRGB | Use and reference contrast on surface (light / dark) |
|---|---|---|
| surfaceDim | #BCD7F0 / #0E1630 | The desk behind the cards on Study, Community and My space, and behind the sign-in card. |
| surface, surfaceContainerLowest | #FFFFFF / #1A2547 | Cards, pages, sheets and fields. |
| onSurface | #14204A / #EAF0FC | Ink: text, card edges in light mode, the chosen tab or option as a fill. |
| onSurfaceVariant | #3F4C76 / #B3C0E2 | Metadata and hints. At least 5.6 on the desk and on cards. |
| primary | #CF0038 / #FF7F90 | The red line, section headings, the main button. 5.66 on a light card. |
| outlineVariant | Blue rules between rows and on the empty part of a card. Decoration only. |
| outline | Card edges in dark mode, switches that are off, small arrows. |
| secondaryContainer | Deck tabs, tabs that are not selected, the selected row in a sheet. |
| error | #A8002D / #FFB4AB | Error text and destructive buttons. Add a label or a shape. |

Keep one primary-filled control on a screen where possible. Secondary buttons use an ink outline, and supporting ones use the tonal fill. Set colors, radii and selected states in the theme so screens don’t repeat them.

Use the theme’s roles where they pass on the **actual** background. Reference ratios above use opaque sRGB relative luminance. Enforce **≥4.5:1 for all reading text**, including metadata, dim karaoke, code and large titles, and **≥3:1 for essential icons, boundaries and state indicators** against adjacent colors. The product text floor also applies to large text, for which WCAG permits 3:1.

Distinguish selection by the tonal fill, an onSurface border or a checkmark, and semantics. Use a 2 dp focus outline with 2 dp clearance. Keep decorative dividers at 1 dp. The logo’s raw #E0003A, #FF5A36 and #FFDCDD are artwork colors. Apply role colors to controls.

Test both themes, highlighted code, pressed/selected/focused states and black/white/checkerboard custom images after scrim composition. Use an opaque local surface beneath text whenever the composited pair fails. Preserve System/Light/Dark selection and legible system-bar icons in each. [WCAG text contrast](https://www.w3.org/TR/WCAG22/#contrast-minimum) · [WCAG non-text contrast](https://www.w3.org/TR/WCAG22/#non-text-contrast)

| Type | Size / line height at 1.0 | Weight and behavior |
|---|---|---|
| Prompt, prose | 30 → 26 → 22 / 1.25× | Handwritten, start-aligned. Study fronts try 72 → 64 → 56 → 48 → 40 sp for one to four CJK characters or a short English word that fits on one line at the combined card scale. Other prompts use the first size that fits two measured lines at the current width, locale and system scale. At 22 sp, wrap and scroll as needed. |
| Prompt, command | 28 → 26 → 24 / 1.2× | 700 mono, zero tracking. Measure with actual width, locale, direction and scaler. Use 20 / 25 for the repeated back heading, and the handwritten face at 22 when it isn’t a command. |
| Page heading | 26 / 31 | Handwritten `titleLarge` in the top app bar. It grows with the system text size up to 1.4×, so a long word stays whole and the title leaves room for the page. |
| Section heading | 21 / 28 | Handwritten in red over the red line, `ReadingLayout.sectionTitle`. |
| Field label | 14 / 20 | 700 in onSurface above every text box. |
| Reader body / card description | 16 / 24 | 400, ragged trailing edge. Use 8 dp between paragraphs. |
| Example explanation / code | 15 / 22 and 14 / 20 | 400 sans / 700 mono. Preserve indentation and full original text for Copy. |
| Button | 18 | Handwritten. The dock’s Flip uses 20; Save and More use 13 sans under an icon. |
| Metadata | 12 / 16 | 400. Metadata includes small state labels, tags and bylines. |

In the system sans use only the weights 400 and 700. Android’s Chinese font has no weights between them, so 500 and 600 come out regular in Chinese and bold in English. Take sizes from this table instead of setting one on a screen.

For continuous prose, target **35–75 Latin characters per line**, about **35–40 full-width CJK characters** where space permits. Use a reading column of at most 760 dp, with a 640 dp target for continuous prose and cap it further using measured glyph widths for the current font and script. At 360 dp with 16 dp gutters, a 328 dp column holds about 20 ideographs at 16 sp. That shorter line is appropriate. Keep type size at the chosen scale and let lines shorten on phones or at 200%. Follow locale line-breaking rules, respect grapheme clusters, avoid full justification. WCAG’s 80-character / 40-CJK measure appears in the AAA visual-presentation criterion; the ranges here are reading goals. [WCAG visual presentation](https://www.w3.org/TR/WCAG22/#visual-presentation)

**Chrome density.** Use a compact Material 3 segmented selector for Discover and Following. Give its segments and the repeated tonal catalog action a 40 dp visual height at 100% with padded 48 dp targets. Write filters as plain text (`PlainChips`): the chosen one is bold with a red line under it. Options inside a form are small outlined cards, and the chosen one is filled with ink. Use a 48 dp search field. Give the clear action its own target and 8 dp clearance. Use `SettingRow` in My space and Settings.

Give every search box the shared `SearchField`: the magnifier first, a clear button inside the box once something is typed, and results that change while typing. Hide the bottom navigation while the keyboard covers it.

Allow rows and controls to grow as localized labels wrap. Keep the catalog title and summary full width. Put the action beside the metadata when the pane and text scale allow, and stack them when the columns become too narrow. At 360 × 800 dp and 100%, show three complete cards in the Community fixture. At 100% and 200%, the preview fixture shows the first prompt and both deck actions in the initial viewport.

**Card text size.** In Settings › Appearance, offer 学习卡片字号 / Card text size with 较小 / Smaller (0.9×), 标准 / Standard (1.0×, default), and 较大 / Larger (1.15×). Store the choice with local appearance preferences. Measure prompt tiers at the current system scale before applying the card preference. Apply the multiplier to platform-scaled card content, including both faces, examples, the reader and preview samples. Limit enlargement from the app preference to 200% of the base size, while honoring any higher platform value. Navigation, metadata and action labels follow the platform scale.

**Geometry.** Use 4 dp as the base unit and 8 dp as the layout rhythm. Token values are 4, 8, 12, 16, 24, 32 and 48 dp. Use 16 dp phone content gutters, 24 dp at pane widths ≥600 dp, 16 dp dock gutters and 8 dp target clearance. Use a radius of 5 on buttons, fields, chips, menus and code, 7 on cards, and 10 on dialogs and sheet top corners. Card edges are 1.2 dp. Letter spacing is 0 everywhere. Take radii from `ReadingLayout` and the theme. Elevation is 0 dp for page and dock, 1 dp for a sticky bar above scrolled content, 3 dp for a modal sheet and 6 dp for a floating snackbar or menu. Use tonal surfaces and scrims in dark mode. Assign values to existing theme/component styles or a small `ThemeExtension` for roles Material does not expose.

## 4. Study, navigation and reader

Put **学习 · 社区 · 我的** in a bottom row of three small cards of equal width, outlined on all four sides, with at least 48 dp hit targets and the system bottom inset. The selected one is white with a red line under its label, the other two take the tab tint. Leave 16 dp between this row and the study buttons above it, twice the gap inside a row, so the two rows don’t read as one group. Ask Android not to lay its own film behind the transparent gesture bar. Signed-in learners open Study. First-run guests on the public server open Community previews. Community opens the catalog for eligible signed-in learners. My provides library, content management, eligible publishing and settings. At a secondary tab root, system Back returns to Study for signed-in learners and Community for guests. At the starting tab, system Back follows the platform route behavior. Keep secondary routes such as the reader and settings focused on their own task, with a labeled Back action. Pause study exposure and audio while another destination is active and retain card position and face.

**Header and deck picker.** The deck name is the title of the Study page, in the page heading style and on the same left edge as the titles of the other tabs. A small arrow follows it, and the whole title area opens the picker. The cards left today stand on a line of their own under the name. Keep that line’s space when there is no number, so the name never moves. Without a connection the arrow goes and the name stays readable. Use a one-line ellipsis with the full accessible value. The logo stays on the app icon, the sign-in page, the guest preview and the About row. It does nothing on the Study page, so it doesn’t take the deck name’s room there. Keep rare actions in the overflow, with the HUD gated by `kDebugMode`. Show the picker search at every collection size. For a trailing bilingual title of the form `中文 (English)`, show the matching title and announce the full bilingual title. Keep author and license details with credit. Show a learner-facing summary or the card count. The picker opens on its search field, with a heading, explicit Close, selected state and a scrollable result list. Typing filters the list, the up and down arrows move a visible highlight, and Enter studies the highlighted deck or the first match. **全部卡组 / All decks** is offered while the search is empty.

**Front.** In portrait, draw the card on the desk with 16 dp side margins, including any card image. Above the red line, put the learning reason on the left and up to two tags on the right. Tags in the app’s language come first, because many cards carry the same tag in two languages, and they share one baseline. The tags and the speaker icon end on the right text margin. They move aside, together with the ribbon, only when the card is saved. Start the prompt right below the line, then rule the rest of the card. Use 16 dp gutters. Keep short commands on one line when width and scale permit. Give the one-line credit the last ruled row of the card and make full attribution available. On the back, the credit and the end hint take a ruled row each. Show the cache chip or update notice between the header and the card. Reserve 40 dp for a passive cache chip and a 48 dp target when retry is available. Preserve authored content, learning cues, media and captions.

For Study community previews, show a single metadata line such as **社区 · Chinese HSK 1 · 10**. It takes the place above the red line. Keep author, version and license in the front credit and the back colophon. Keep full attribution accessible from the credit. In compact landscape at large text sizes, let the front credit scroll with the prompt and start short prompts at 48 sp before scaling.

**Back.** The page header with the deck picker stays put on both faces; only the card turns. The back pins the prompt above its red line, with an optional speaker, and with progress when the card has examples. Apply the Card text size setting to the authored prompt. Above 1.3× system or combined prompt scale, let the back heading grow to two lines and float so it clears the viewport as the learner reads. Keep a full rendering of long prompts in the list when the header elides them.

Read the full back in one vertical scroll area between the header and action bar, with 16 dp gutters and a rounded 3 dp scrollbar thumb in its own outer 4 dp gutter. Use onSurfaceVariant at 40% opacity, show the thumb during scrolling and begin fading it out one second after the scroll settles. Leave 6 dp between an explanation and its following code strip and 16 dp between pairs. Use regular-weight explanations, monospace code, an 8 dp strip radius, a low tonal surface and a 48 dp Copy target with a localized name. Wrap long tokens and preserve indentation and exact source bytes in Copy.

Keep the verified credit and **已到底 · 上滑下一张 / End · swipe up for next** in the closing colophon, after the last authored block. Give every block of the back its own row with a rule under it. Update the visible counter in the context subtitle as the learner scrolls, for example **用法示例 · 示例 3 / 8 / Examples · 3 of 8**. Count each rendered shell fence and standalone shell block once. Keep the subtitle non-live and update a persistent live-region label with progress or the end cue after scrolling settles. Keep the last settled label available when the floating header leaves the viewport.

Tab can focus the back even on a text-only card. Page Up, Page Down and the Up and Down arrows scroll the back, and Alt+Up and Alt+Down change cards. At the end, show and expose **已到底 · 上滑下一张 / End · swipe up for next** to assistive technology, or **已到底 / End** when the next page is unavailable. The hint is static with Reduce Motion. A drag scrolls the back first, and a fresh outward drag at the edge advances under the Study paging rule. Try 3 cards may use a compact viewport with scrollable content and a visible **View all cards** control.

**Pronunciation.** Put the speaker icon beside the tagged title or example in Android Study and in Android and iOS previews, in a separate 48 × 48 dp hit and focus target with 8 dp clearance. Give the control a localized name using its text, such as “朗读：represent” or “Speak: represent”. Keep the IPA, pinyin, gloss and translation readable beside their own content. In Settings → Sound, place **自动朗读 / Read cards aloud** and the reading speed together on Android. The switch is off by default.

When enabled, Study speaks a tagged title once per settled visit and the first tagged example on a flip to the back. Turning on TalkBack stops automatic speech immediately. Screen reader users can still tap the speaker. Mute, background, route changes and loss of audio focus stop pronunciation.

Play a verified recording from the card asset cache first. If playback fails, try the device voice. When no recording is attached and the offline voice is missing, offer Android text-to-speech settings through an actionable message. A recording that cannot play shows the generic playback message if device speech also fails. Previews play only on tap and have no learning feedback. [On-device speech](../adr/0087-on-device-pronunciation.md) · [Recorded pronunciation](../adr/0091-recorded-pronunciation.md)

**Dictation and speaking.** Offer them where the cards hold words of another language, and nowhere else: a pen in the Study title bar, two rows in the card’s More menu, and a second choice when the session is done. They open a plain page, not another card in the feed, and Study waits behind it.

Ask one word at a time. Dictation keeps the prompt at a fixed height above the board so the writing does not move when the answer turns over. Give Chinese characters practice squares, one per character, and other scripts widely spaced lines. The board takes the gesture at once; nothing around it scrolls while a finger is down. In landscape put the prompt left and the board right. Never judge without a way to disagree: a wrong result carries **I wrote it right**, and a word the phone cannot check is left to the learner. Screen readers get the keyboard first.

Speaking has one large button. Show the level while listening and stop by itself after the word. Mark only the sounds that were off, say what each sounded like, and never show a score. When the whole word was off, say that and leave the sounds unmarked. The red tick is drawn once, 380 ms, and appears finished with reduced motion.

**Undo the last answer.** After the learner pages forward from a card whose back they saw or that they marked as forgotten, offer **撤销刚才的作答 / Undo last answer** at the bottom of the next front for 6 seconds, or 20 seconds with a screen reader or switch access. Hold only that answer on the phone meanwhile. Remove the button as soon as the answer may have left the phone: on a forced upload, the next answer, a source change, or the end of the queue. Undo deletes the stored answer, returns to the card with its reading state, and continues the same exposure. The card skipped by mistake records nothing. Never offer undo for an answer the server may already have.

**End and count.** When the server reports progress, show the cards left today under the deck name. At the end, show today’s real review count and streak, the next due time and one primary next step. Leave out a result that could not be read. An empty study list leads with browsing the community, then creating or importing cards.

Keep each learning card’s face and vertical reading offsets while it remains in Study’s loaded window. Discard them when the card leaves that window or a new feed starts. Restoring the face leaves exposure admission and gesture attribution to the existing Study lifecycle.

**Actions and reader.** In portrait, dock **收藏 · 翻转 · 更多** in a 56 dp bar directly above the bottom navigation on both faces. When the server supports protocol 2.37, the back adds a **没记住 / Forgot** toggle beside 收藏, so 翻转 stays centered on both faces; other layouts put it first in More. Flip is the one filled button and always centered. Save, Forgot and More are an icon above a label, straight on the desk. Keep hit targets at least 48 dp with 8 dp clearance, and grow the dock with the text. The three always share the width equally, so Flip is in the same place on both faces and on every card. Keep the trailing rail beside the reading column when the window is wider than it is tall and under 480 dp tall.

Study community previews use the same header slot and dock. Their first button is the filled **加入学习 / Join to learn**. For an existing copy, offer **继续学习 / Continue** or **有新版本 · 更新 / New version · Update** according to the available version and update permissions. A narrow button may show a shorter label and retain the full action name for assistive technology. **更多 / More** includes Follow or Unfollow and the report action where eligible.

A menu named **更多 / More** or shown as “…” opens a sheet with one row per action, everywhere in the app. A page has one such menu.

In portrait, the header keeps the deck picker, the Study menu and any cache or update status on both faces. In compact landscape, **更多 → 显示顶部栏 / More → Show top bar** restores the deck picker and Study overflow. Focus the deck picker when enabled. **隐藏顶部栏 / Hide top bar** returns the space to the reading area.

**更多 → 阅读完整内容 / More → Read full content** opens the full reader. The explanation entry uses **要点整理 / Key points**. Describe built-in results as an organization of the card content. Use **AI 深度解析 / AI explanation** in the sheet when the response confirms a model source.

The face remains a broad flip target for either hand. The reader offers a selectable vertical column with semantic headings and the original source. Reflow code, titles and URLs through 200%. Use a stacked representation for wide tables and a text alternative for wide formulas. Preserve offline content, route ownership and focus on return. [WCAG resize text](https://www.w3.org/TR/WCAG22/#resize-text) · [WCAG reflow](https://www.w3.org/TR/WCAG22/#reflow)

## 5. Community, settings and shared states

- **Community.** Use 16 dp gutters and a divider card per deck, with the language on its tab. The same language always has its tab in the same place. The card lifts a little while pressed. Show the locale-appropriate title, a one-line summary when available, card count, a localized language label and up to two tags. Show and announce learner count only when positive. Keep raw deck tags out of preview action announcements. Use **加入学习**, **已加入 · 继续学习** or **有新版本 · 更新** for the primary action when the app knows the learner's state. Keep count, language and tags in one compact metadata group that wraps at large scales. Show three complete catalog cards on the 360 × 800 dp fixture at 100% text.
  - Open the preview from the deck title and summary. Place the deck’s Join, Continue or Update action beside the metadata with 8 dp clearance from the preview target. Include the deck name in both accessible action names. Put Discover and Following in two outlined tabs with the chosen one filled, then search and the horizontally scrollable language and tag filters. Indicate horizontal overflow with a visible scrollbar. Keep these controls visible above an inline error and Retry. At short heights, let the controls scroll with the list. Put removable active filters first and use # tags as plain text on deck cards.
  - For newer source versions, use the same confirmation in Study, catalog and deck preview. Owners on supported servers can update the existing deck and keep review history. Admins and editors can add the latest version as a separate copy, preserving earlier copies and their history.
  - In Study, place the version notice below the header and outside the card. Use an icon, the short deck name, **有新版本**, an **更新** button and a labeled dismiss target. Keep it actionable until dismissed or successfully updated, then suppress that version for the account and workspace on this installation.
  - In deck preview, show the title, a one-line outcome and author, language and count before the first prompt. Offer up to three cards in deck order. Swipe across the samples or use Previous and Next. Tap the face or use the labeled action to flip. Separate prompt, answer and explanation, and keep code copy available.
  - Pin View all cards and Add to study in a bar at the bottom, side by side, and stacked when the labels need the room. With a newer source version, Update takes the place of Add to study and opens the version confirmation. At 360 × 800 dp with 24 dp safe insets, the first prompt and both actions should fit at 100% and 200% on the phone fixture.
  - Keep the full description, source links, credits, rights statement and changes in the expandable Source & license section. Put Follow, Copy link and available moderation actions in More.
  - Guests can try the cards in the anonymous snapshot and sign in when they choose to join. Trying cards leaves learning progress unchanged, including after joining. Stop preview narration when its tab or route is hidden. Debounce search and keep pagination reachable while filtering. Preserve guest pending intent and existing account, workspace, visibility, publication and moderation checks.
- **My.** Show the account name, server display name and available learning counts. Label the configured public server by its localized name and use server-info for other instances. List your own content, the study library, shared decks and Settings, in that order. Technical entries such as MCP, server details and API keys live in Settings › Advanced.
- **Settings.** Group controls by what a learner wants to do: **学习 / Study**, **声音 / Sound**, **外观 / Appearance**, **社区 / Community**, **账号与数据 / Account and data** and **其他 / More**, with sign out alone at the end. Each row names the thing in everyday words and shows its current value, so the page answers “how is this set?” without opening anything. Explain a setting in one short line only where the name leaves a doubt.

  A switch says what happens when it is on (Show the community, not Hide the community). A change applies at once and has no Save button. If saving fails, put the old value back and say so in a toast. Pages with several fields that belong together, such as your own AI service, keep one Save at the bottom.

  Put what most learners never need in **高级 / Advanced**: AI keys and assistants, the server and its versions, usage, pending uploads, error reports and the debug-only overlay. Refresh public server information on connect and resume. Show the last successful refresh time when displaying a saved response and indicate when the time is unknown.

  Keep Show the community synced to the account. Put interface language in Appearance with **跟随系统 / Follow system**, **中文** and **English**. Follow system uses the primary platform locale, including runtime changes. Chinese language tags, including traditional variants, use the Chinese interface. All other tags use English. New installations and missing or invalid legacy values follow the system. Preserve the interface language on upgrade by mapping legacy Chinese tags, including the old default `zh`, to an explicit Chinese choice, and legacy English tags, including `en-US`, to an explicit English choice. Store selections in `interface_language`.

  Let labels and values stack at large scales. Keep switch rows as a single labeled target. Confirm sign-out and say what stays on the server.

- **Text boxes.** Put the label above the box in one fixed place and size. It never moves, whether the box is empty, tapped, filled or refused. Use `LabeledField`. The gray text inside the box is only an example of what to type and never the name of the box. A search box may use it as its name because the magnifier says the rest.

  Below the box, at its left edge, goes one line of help. When something is wrong the reason replaces it in the error color, and the box edge turns to that color too. A box you are typing in has a dark 2 dp edge, so red always means a mistake. Say what is wrong at the box itself, as soon as it can be known, and keep what was typed.

  Give a box as many lines as people usually write and let it grow. Show the character count only from 80% of the limit. A password box has a button that shows the password. The keyboard’s Next key goes to the next box, and Done or Send does what the main button does. With the keyboard open, the box, its error and the main button stay reachable at 200% text.
- **Sheets.** Use 16 dp horizontal and bottom padding inside safe insets, 10 dp top corners, a handwritten heading over a red line and a 48 dp Close target. Initial height follows content up to 80% of available safe height; allow full safe height with keyboard or large text. Keep a single vertical scroll owner, move focus to the heading/first field, contain traversal, and return focus to the invoking control after dismissal. Place action rows 8 dp apart. [Material 3 bottom sheets](https://m3.material.io/components/bottom-sheets/guidelines)
- **Toasts.** Use a floating Material snackbar for “已复制” and reversible acknowledgments, drawn as a bordered card in the theme colors with a green check for success or a red mark for an error and any action as a tonal pill. Show every one through `showMotionSnackBar`. Place it 16 dp from the sides and 8 dp above dock/keyboard, 48 dp minimum height. Announce once as a live region without stealing focus. A non-actionable acknowledgment lasts 4 s or longer per system accessibility preference. Keep an actionable snackbar available under accessible navigation until acted on or explicitly dismissed. Keep errors that require a decision visible at the affected control.

| State | Required behavior |
|---|---|
| Loading | Keep shell, dock geometry and current usable content stable. For the first request, show the scoped cached prompt with its capture date while the live page loads. With an empty cache, show an empty ruled card titled Loading and announce it once. Enable study actions once the repository admits a live or offline page. |
| Empty | Use `DeskCard` on the desk and `EmptyState` elsewhere. Say which collection is empty and why, for example nothing added yet, turned off in Settings, or not offered by this server. Never say something is empty when it could not be read. An empty study deck offers 选择卡组 or the existing content entry. An empty search offers 清除搜索. Use one primary recovery action. |
| Error | Give a localized reason and a nearby 重试 for the failed operation in a `Notice`. When one cause stops several parts of a page, say it once. Preserve current card, query, input and position. Keep audio interruption’s explicit resume action distinct from network retry. |
| Offline / cache | Keep cached card and reader usable. Show 离线 plus snapshot time when known. Distinguish demo, stale cache, unsaved snapshot and queued feedback. Acknowledge a local save after durable enqueue. Never imply server sync until acknowledged. Without a usable cache show an explicit empty-offline state and retry. |

## 6. Adaptation, semantics and feedback

- **Window and posture.** Use `LayoutBuilder` constraints per usable pane after safe insets and `MediaQuery.displayFeaturesOf` hinge occlusions. Below 600 dp use one column. At 600–839 dp center the ≤640 dp reading column. At ≥840 dp offer catalog/list-detail panes only when each has ≥360 dp after the hinge and a 24 dp gutter.

  A 720 dp window split by a 24 dp hinge offers two 348 dp panes: render the whole active view in one pane with compact rules. In tabletop posture, put reading above and actions on the lower pane when both fit; otherwise use a single unobstructed pane.

  Keep the trailing card action rail at short landscape heights and allow vertical scrolling if its targets exceed the usable height. Preserve card ID, face, playback ownership, reader offset and focus through resize, rotation and folding. [Android adaptive layouts](https://developer.android.com/develop/ui/compose/layouts/adaptive/support-different-display-sizes)
- **Semantics and input.** Every actionable node gets a localized name, role, enabled state, value/selection where applicable and one activation. Examples: 卡组，全部卡组; 翻转，当前正面; 收藏 / 取消收藏 with selection; 复制命令，显示帮助; 关闭署名. Keep visible text in the accessible name. Mark headings, exclude decorative marks and inactive pages/faces, and prevent duplicate tooltip/icon/label announcements. Use directional padding and alignment, mirror navigation chevrons, keep code LTR with bidi isolation, and retain logical reading and focus order in RTL.

  Localize in both ARBs. Test TalkBack, VoiceOver, keyboard traversal/activation and focus visibility above sheets, bars and the IME. [Android accessibility](https://developer.android.com/guide/topics/ui/accessibility/apps) · [WCAG label in name](https://www.w3.org/TR/WCAG22/#label-in-name) · [WCAG focus not obscured](https://www.w3.org/TR/WCAG22/#focus-not-obscured-minimum)
- **Motion.** Finger tracking is direct. The study card behaves like a card in a pile. On flip it lifts, scales to 1.035× and turns over in 280 ms. On a swipe it slides off and tilts away from the finger, while the header, the dock and the cards below stay still; the next card is already there and straightens as it is uncovered. Swiping back lays the previous card on top again. Saving drops the ribbon in over 320 ms. Use local duration tokens of 100 ms for press/selection feedback, 200 ms for button-driven page settlement, 250 ms to open a sheet and 200 ms to dismiss. Use standard cubic (0.2, 0, 0, 1) for in-place transitions, decelerate (0, 0, 0, 1) entering and accelerate (0.3, 0, 1, 1) exiting. Let native drag physics finish a user-driven page without playing a second animation.

  Respect `reduceMotionOf` on all entry points, including modal and underlying routes: 0 ms authored transitions, direct face/page switch, static active-word emphasis, no lift, tilt, ribbon drop, scaling burst, bounce or parallax. Keep playback controls and normal state announcements. [Material motion easing implementation](https://github.com/material-components/material-web/blob/main/internal/motion/animation.ts) · [Apple HIG accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- **Haptics.** One platform selection tick for a committed flip and one light impact when a card is first added to 收藏 and the local save succeeds. While dragging, one selection tick marks the point where release will page. Moving back across it and settling stay silent. Share the same handler for gestures, buttons and accessibility actions. Suppress duplicate platform feedback, replay, stale callbacks, failed saves and passive page settling. Honor system haptic preferences and unavailable hardware. Keep visible state and semantic confirmation. Check physical feel and “system haptics off” on hardware. [Android haptic design principles](https://developer.android.com/develop/ui/views/haptics/haptics-principles)

## 7. Acceptance and performance budgets

Verify every UI change in both zh and en. Exercise the changed routes and overlays for overflow, reachable controls and accessibility in both locales. The checked-in widget gate runs the three Flutter accessibility matchers on its named scenes. Capture both faces of learning cards and Study community previews across the Chinese and English matrix, including 800 × 360 dp with the compact rail. Use English goldens selectively for other dense controls. The full reader matrix, hinge and physical accessibility checks remain qualification items. The table describes product acceptance, including checks beyond the current widget gate.

| Gate | Procedure and pass condition |
|---|---|
| Goldens | Render complete routes at **360 × 800, 412 × 915, 720 × 1024 dp**, each in **light/dark × 1.0/2.0** as the baseline matrix: 12 variants per scene. Pin fonts, locale, fake time/data, insets and DPR (fixed per test harness). Cover front, back, reader, long-deck header/picker, community preview/catalog/detail settings and bottom navigation. Capture the action rail, open menus, loading and cached states, and the My tab. Add intermediate scaling for changes with width thresholds. Look at new layouts at 0.8 too: phones offer it, and it leaves the most empty room between and inside boxes. At 360/1.0 keep the header stationary and the short command fixture on one line with its reason and meaning visible. Include a vocabulary fixture to catch overgeneralized command styling. |
| Layout and fidelity | Add 320 × 568 at 2.0, 800 × 360 landscape, book/tabletop hinge fixtures, RTL, English/Chinese, OS nonlinear maximum text, IME open and custom-image extremes. Use a long deck name, CJK paragraph, unbroken token, quoted argument, mixed Markdown, limits-exceeded source, RTL around Latin, and multi-line code with trailing whitespace. Assert all controls remain reachable, zero Flutter overflow exceptions, no clipped substantive text, no horizontal drag needed, exact bytes copied, and zero cross-hinge controls. |
| Accessibility automation | On each scene pump with semantics enabled and check the three matchers below. Inspect the focused overlay separately. Assert semantic/hit bounds ≥48 × 48 dp and ≥8 dp clearance between independent sibling targets. Tap near hit edges, gaps and copy buttons, verify exactly one intended callback or none in a gap. Run explicit sRGB contrast checks for 4.5:1 text and 3:1 functional visuals over their resolved backgrounds. The Flutter text matcher allows 3:1 for large text and does not cover all icon/scrim pairs. [Flutter accessibility testing](https://docs.flutter.dev/ui/accessibility/accessibility-testing) |
| Behavior | With gestures disabled by the tester, complete next/previous, flip, save, explain, copy, mute/replay, open/close reader and choose a deck using visible controls. Check stale card/menu invocation, final-example scroll, section paging, offline save/reconnect and selection/focus after return. Check release/profile HUD absence with a persisted enabled preference. Run a reduced-motion pass with each platform flag independently and count haptic events with a fake adapter. |
| Device qualification | Verify both-handed reach and 1.8 s recognition (§2), real Android max font scaling, TalkBack and VoiceOver traversal, dark/custom background outdoors, physical haptics and 60/120 Hz traces. Record device class, actual refresh rate, OS, build mode, locale, scale, sample count and failures. Goldens cover composition. Device checks cover use in hand. |

~~~dart
final semantics = tester.ensureSemantics();
try {
  await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
  await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
  await expectLater(tester, meetsGuideline(textContrastGuideline));
} finally {
  semantics.dispose();
}
~~~

**Startup.** Keep the existing Android launch harness budgets: all-sample p95 TotalTime ≤3,000 ms cold (20 launches), ≤1,000 ms warm (20), ≤1,000 ms hot (5), with valid launch categories and failures counted. Additionally measure launch intent → first visible **Flutter shell** at p95 ≤1,500 ms cold and ≤750 ms warm, using the first rasterized shell frame correlated with launch trace. Record time to first usable cached prompt separately. The shell can show loading while network content arrives. A native splash alone does not satisfy the shell gate. These shell numbers are proposed product budgets. [Android TTID and TTFD](https://developer.android.com/topic/performance/issues/launch-time)

**Swipe and layout.** Profile on physical 60 and 120 Hz devices locked to the tested rate. Capture first-use and warm runs separately. Run 100 settled page changes per run across text, examples, captions and images, plus flip, save, back-list scroll and reader return. At 60 Hz one refresh is **16.67 ms**, at 120 Hz **8.33 ms**. Require p99 Flutter build and raster durations each within one refresh interval, ≤1% missed presentation deadlines and zero successive app-caused misses.

Use `FrameTiming` and a system frame timeline for actual presentation. Require **zero layout-induced jumps** of header, dock or current prompt during load/save/caption updates, and zero reproducible missed deadlines caused by layout during a steady swipe.

Keep stable keys, lazy lists, rendering budgets and bounded prefetch. Cache expensive text measurement by content, pane width, locale, font and scaler. Defer syntax work off the gesture path and isolate caption repaints. Use profile/release-equivalent assets and report traces separately by refresh rate. [Flutter performance profiling](https://docs.flutter.dev/perf/ui-performance)

### Startup

Android 12+ uses the brand mark on themed Flutter surface colors and synchronizes explicit Light and Dark preferences with the system for subsequent launches. Android 11 and earlier draw the starting window before the app can read its saved theme, so they use the dark brand surface for the starting window and native handoff. Flutter uses the saved appearance from its first presented frame.

Keep the OS splash through local bootstrap, credential validation and the first presentable route. Once admitted, show the normal Study shell, the guest Community shell, the relevant connection or workspace route, or an actionable startup error. Leave first-run network content to the shell. [Android splash resources](https://developer.android.com/develop/ui/views/launch/splash-screen/) · [App-specific night mode](https://developer.android.com/develop/ui/views/theming/darktheme) · [Flutter first-frame deferral](https://api.flutter.dev/flutter/widgets/WidgetsBinding/deferFirstFrame.html)

Study first offers the scoped local card and its snapshot date. With an empty cache, show the static loading card during discovery and an inline retry if offline. Fetch the current public policy and required account state in the background. Show the blocking policy route when the server confirms that the current notice, terms, or eligibility needs a decision.

During a pending check or a network failure, allow cached reading while the saved credentials qualify and the account scope has no recorded denial. A confirmed denial survives offline restarts until acceptance is confirmed again. An authorization, protocol or certificate error closes cached reading and offers a retry inside Study. Hold feedback and favorite uploads in the existing scoped outbox until confirmation. Account rights retain their existing route.

Keep the current cached card, its face, and already visited cached cards when the first live page arrives. Replace the unseen cached tail with live items after the farthest visited position. Wait for an active swipe to settle before changing its neighbors. Upgrade a matching visited card in place to its live delivery and retain the feed session, slot and delivery ID of any exposure already in progress. Retained cached cards offer learning controls once policy and the live page are confirmed. An explicit deck change starts a new feed.

While the Study top bar is visible, reserve one row for the status chip and supported update notice. At short heights, or on servers without version notices, use fixed header targets. Status and version changes keep the card viewport and bottom navigation stationary. Notice updates appear without authored animation and expose their labels and actions through semantics. Record the first rasterized Flutter frame separately from the Android launch-intent budgets in §7.

## 8. Apply the standard

Build screens from these parts in `apps/mobile/lib/presentation/layout`. They carry the spacing, radii, states, text scaling and semantics above, so a screen only says what it contains.

| Part | Use it for |
|---|---|
| `ScreenList` / `FormPage` | Every page that scrolls. `FormPage` adds one primary button that stays above the keyboard and moves into the content at large text or short heights, the reason a submission failed right above it, and thin progress at the top. |
| `DeskCard` | A whole message on a home page: the end of a session, an empty list, loading, an error. Title over the red line, then one row per sentence or action. |
| `PaperCard`, `HeadLine`, `RuledRest` | The study card, My space and the sign-in card: the sheet, its red line and the ruled empty rest. |
| `SectionCard` / `SectionCard.rows` | A group with a red heading over a red line and an optional footnote. `rows` holds touching rows, each on a blue rule. |
| `SettingRow` | One thing you can open or do: name, optional hint, current value. Set `handwritten` for deck names and prompts. A chevron opens a page, an outward arrow leaves the app, red marks a destructive action. |
| `SettingSwitch`, `SettingSlider`, `SettingChoice` | On or off, an amount, one of a few options. Choices open a sheet, mark the current one with a tick and apply on tap. A slider saves on release. |
| `confirmAction` | Only for what can’t be undone or reaches other people. The title is the question, the button repeats the verb, and Cancel is always there. Don’t confirm what can be undone; offer Undo. |
| `LabeledField`, `PasswordField` | Every text box: a fixed label above, help or the reason for a mistake below. A test keeps labels that float out of the app. |
| `SearchField` | Every search box. |
| `showChoiceSheet`, `showActionSheet` | Picking one of a few options, and every “…” menu. |
| `EmptyState` | A list with nothing to show: a small pile of cards, one sentence and at most one next step. |
| `Notice` | Something that stays true on this page, next to what it concerns: an error with its retry, a server without e-mail. |
| `showMotionSnackBar` | The result of something you just did. |

One filled button per screen. Put rare actions behind **更多 / More**, always with horizontal dots. Going back undoes one step, and a page with unsaved typing asks before it closes.

Study cards backed by a published community snapshot and community deck samples offer **Report a problem with this card** in the card’s More menu. The sheet uses single-choice reason chips and an optional note. Keep controls at least 48 dp, reflow and scroll the sheet at large text sizes, and announce success after the server accepts the report. Guests sign in before the form opens. The form resumes on the selected card and version.

Use the product’s shared Flutter components and the two ARB locales. Include the relevant geometry, semantics, reflow, contrast and behavior checks when changing a route or shared control. Keep the description of validation tied to the environments exercised.

Run the golden update from `apps/mobile` after restoring dependencies.

```bash
flutter test --no-pub --update-goldens --reporter expanded test/widget/card_ui_golden_test.dart test/widget/community_screen_test.dart
```
