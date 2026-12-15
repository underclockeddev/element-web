# Multi-select and forward (Web)

## Summary

Element Web users can choose Forward on a message, select up to 10 messages in that timeline, and send them all to up to 5 chats in one go. This is for anyone who shares a set of related messages with another chat. Today they have to forward each message on its own. Element X iOS and Android already have this, with the same entry point and limits. A customer has sponsored this work: multi-select and forward must be delivered on Web, iOS and Android by 20 January 2027.

## Problem

Forwarding several messages on Web means repeating the whole flow for each one: open the message options, choose Forward, find the chat, click Send, close the dialog, then do it all again for the next message. If the user picks messages in a different order, they also arrive out of order. Every mainstream messenger lets you select several messages and forward them together, and our customer segments expect that from Teams, WhatsApp and Signal. The epic ER-369 (mobile) / ER-185 (Web) calls it table stakes.

The same one-at-a-time problem applies to deleting messages. The PRD says room admins ask for this more often than for forwarding, to remove spam or personal data. Delete is not part of this delivery, but it is why selection mode has to be built so that other actions can be added later.

The strongest evidence of demand is that a customer has sponsored the work. We have no support-ticket counts or analytics showing how often people forward several messages one by one, and there is no click tracking on Forward today, so there is no baseline either. This delivery adds that tracking (see Tracking under Proposal).

## Goals

- Forward up to 10 messages from one timeline to up to 5 chats in a single action.
- Messages arrive in their original order, in the destination chat's main timeline.
- Forwarded messages behave like any other message being sent: each shows as sending, sent or failed in its destination chat, and failed ones can be retried there.
- Match Element X iOS and Android: the same user journey, wording and limits on all three platforms, so people who use more than one get the same flow and the same mental model.
- Build selection as a mode that other actions (Delete first) can use later, even though Forward is the only action now.
- Track how Forward is used, so the success measures get a baseline and numbers.
- Available in production on Web for the sponsoring customer before 20 January 2027.

## Non-goals

- Any action other than Forward in selection mode: no Delete, Copy, Save or Share. Copy and media actions were rejected because they would only work when every selected message is of a certain type. Delete is a possible later goal. The PRD lists it as a nice-to-have, and Matrix has no batch redaction, so it would need its own queue.
- Time-based or room-wide deletion. Those belong to message retention and other flows.
- Undo. Once forwarded messages are sent, they are sent.
- Switching action in the middle of a selection.
- Selecting across timelines, for example main timeline plus a thread, or two threads.
- Entering selection mode without an action, such as a "Select" menu item, or Shift-click or drag-select in the normal timeline.
- Adding a caption or note to the forward.
- Showing a "Forwarded" label or the original author to the receiver. The PRD calls this highly desired but a nice-to-have, and it would need protocol work (see Related artefacts).
- Bundling forwarded messages into one message for the receiver, as Teams does.
- Forwarding into a specific thread in the destination chat.
- Limits set by the server or by admins. The limits are fixed and match mobile. A later iteration may let server admins change them.
- Special send-queue handling for forwards: no priority for a message the user types while a forward is running, and no forward-specific warning or recovery when the tab is closed. Both follow the current send queue.
- Warning when forwarding from an encrypted chat to an unencrypted one, or to a chat with people from other organisations. This stays as today; neither mobile nor today's single-message forward warns.
- Changing single-message forwarding: from the image viewer, the pinned messages list, or for message types multi-select excludes (see "Single-message forward elsewhere"). Adding tracking to it is the one exception (see Tracking).
- Tracking what is forwarded or where: no message content, chat names or identifiers, or people in the tracking events.

## Proposal

**Entry.** When the feature is on, choosing **Forward** from an eligible message's options menu (or right-click menu) no longer opens the single-message forward dialog. It puts the timeline into selection mode, with that message already selected. This is the same as Element X: you pick the action first, then the messages. The mobile apps settled on this to keep gestures the same across clients. Images, videos and files use this same entry point as text.

**Forwarding a single message follows mobile.** The single-message journey is the same as on Element X, so the flows match on all platforms: choose Forward on the message, confirm with **Forward** in the selection bar, tick the chat, Send. Web does not add a shortcut such as a one-click Send per chat. On entry, keyboard focus is on the selection bar's **Forward** button, so Enter opens the picker straight away. After Send to one chat, the user is taken to that chat, which replaces today's step of closing the dialog.

**Selection mode.**

- Each eligible message shows a checkbox. Clicking the message or its checkbox selects or deselects it. Selected messages don't have to be next to each other or from the same sender.
- Selected messages are clearly marked in every timeline layout (modern, message bubbles, IRC) and every theme, including high contrast. The mark doesn't rely on colour alone.
- Messages that can't be selected show no checkbox and ignore clicks. Whether they are also dimmed is for design to decide. They keep their layout so the timeline doesn't shift.
- Eligible: text (including emotes and notices), images, videos, audio, voice messages, files and static locations. Static locations are included as on mobile: a static location is a point shared at a moment in time and may be anywhere, not necessarily where the sender is.
- Not eligible, as on mobile: polls, stickers, live location, deleted messages, messages that couldn't be decrypted, messages still sending or failed to send, call events, and room events such as joins or name changes.
- The composer is replaced by a selection bar with:
    - a live count ("%d selected"),
    - **Cancel**,
    - a primary **Forward** button, disabled when nothing is selected.
- Deselecting everything, including the message the selection started from, keeps selection mode open.
- Banners above the timeline (pinned messages, live location, join requests) are hidden while selecting, as on mobile.
- **Limit.** Up to 10 messages. Trying to select an 11th does nothing and shows the same notice as mobile ("Maximum messages selected"). Web adds no wording of its own at this stage.
- **New messages.** Messages that arrive while selecting don't clear the selection and don't move the scroll position.
- **Deleted messages.** If a selected message is deleted while selecting, it is deselected.
- **Leaving.** Cancel or Escape leaves selection mode, brings back the composer and keeps the same scroll position. Switching chat ends the selection.
- **Threads.** Selection works in the main timeline or in a thread, but never both at once. If Forward is chosen in the thread panel, only that thread's messages can be selected. If the main timeline was in selection mode, it leaves selection mode. The same holds in reverse, and when switching from one thread to another.

**Choosing destinations.**

- **Forward** opens a "Forward to" picker with a search field and a chat list, with a checkbox per chat instead of today's Send button per chat.
- The picker is built from the same components as Element Web's other dialogs where you pick chats, so it looks and behaves like them. The PRD notes that today's forward dialog does not. This is part of the delivery for the deadline, not a later restyle.
- Up to 5 chats can be selected. At 5, the remaining chats are disabled and a line explains the limit. The mobile apps disable the rows without saying why. Whether Web keeps the explanation is provisional: the team will decide after reviewing the designs (see Open questions). The 5-chat limit matches WhatsApp and Signal.
- The chat the messages come from is not offered, as on iOS.
- A single **Send** confirms the forward. Before sending, the user sees in plain words how many messages go to which chats. Exact wording is for design. This summary, and the two lines below, are provisional in the same way as the limit explanation.
- If the messages come from a thread, the summary says they will arrive in the main chat, not in a thread.
- If the forward is large enough that the server will slow it down, the summary says it may take a few minutes and that the user can keep using Element meanwhile. A default Synapse server accepts about 10 messages before making each further message wait about 5 seconds, so the threshold is about 10 sends (tbd per server).
- Cancelling the picker returns to the selection with nothing lost. The selection only clears after Send.

**Sending.**

- Messages are sent in their original timeline order, whatever order they were selected in.
- They arrive in each destination's main timeline, even if they came from a thread.
- Reply and thread links are removed and mentions are recalculated, as single forwarding already does today. Media captions are kept.
- Forwarded messages go into the normal send queue as ordinary messages. They show the same sending, sent and failed states as any other message in the destination chat, and failed ones can be retried one by one there. Every edge case behaves as it does for ordinary messages today:
    - A message the user types into a destination chat during a forward takes its place in the send queue like any other message. Forwards get no special priority, and neither does the typed message.
    - Closing or reloading the tab mid-forward has the same effect as closing it with ordinary messages still waiting to send. There is no forward-specific warning or recovery.
    - When the server asks Element to slow down, messages stay in the "sending" state; they are not shown as failed. This also applies to the user's other Element Web sessions, which share the same server limit.
- The user can keep using Element while sending continues, including switching chats or leaving the source chat. The flow is designed for up to 10 messages × 5 chats = 50 sends, which can take around 3m 20s.

**Afterwards.**

- One destination: the user is taken to that chat, with focus in its composer. Progress shows as the per-message states there.
- Several destinations: the user stays in the source chat, with focus back in its composer, and a toast confirms the forward. The toast's wording and when it appears follow the design (Figma "Multi-select and Forward") and match mobile. It does not show how many messages have been sent so far. Each message's sending, sent or failed state shows in its destination chat.

This follows both mobile apps, both for where the user ends up and for the toast.

**Single-message forward elsewhere.** This feature does not change single-message forwarding outside the timeline's Forward action:

- Forward from the image viewer's options and from the pinned messages list keeps opening today's single-message dialog.
- Today's single-message Forward on Web works for stickers and for live location (sent as a static pin of the current location), which multi-select excludes and the mobile apps don't forward. Forward on these keeps opening today's single-message dialog. Polls can't be forwarded on Web today. Whether Web should keep forwarding stickers and live location one at a time will be raised as a separate bug; it is outside this spec.

**Tracking.** This delivery adds click tracking for forwarding on Web. It uses Element Web's existing product analytics, so it follows the same rules: events are only sent for users who opted in to analytics, on deployments that have analytics set up. The events record what the user did and counts only. They never include message content, chat names or identifiers, or who the messages went to. At minimum, tracking records:

- choosing Forward on a message, with where it came from (options menu or right-click menu) and whether that was the main timeline or a thread;
- opening the "Forward to" picker from the selection bar, with the number of messages selected;
- pressing Send, with the number of messages and the number of chats;
- leaving without sending, and from where (selection mode or picker);
- reaching the 10-message or 5-chat limit;
- Send in today's single-message forward dialog (image viewer, pinned messages list, stickers, live location), with which of these it came from, so that all forwarding on Web is counted, not only the new flow.

Like Element Web's other click tracking, events say whether pointer or keyboard was used. The event names and properties are for the plan. They go in the analytics event definitions that Web and Element X share, so the mobile apps can send the same events.

**Design.** There are no design exports in `design/` yet. The Figma file "Multi-select and Forward" is linked from the epic. The team will review the designs before deciding whether Web keeps its three remaining additions (the limit explanation, the send summary with its thread line, and the "may take a few minutes" line). This spec needs the design to cover:

- the selection checkbox and the selected mark in each layout and theme,
- how ineligible messages look: dimmed, or just without a checkbox as on mobile (design decides),
- the selection bar,
- the limit notice, as on mobile,
- the multi-select "Forward to" picker using the components of the other chat-picker dialogs, with and without its limit explanation and send summary (including the thread and "may take a few minutes" lines), so the team can compare the two,
- the visible keyboard focus on a message, distinct from its selected mark,
- the toast after sending to several chats, matching mobile.

**Accessibility.**

- The whole flow works from the keyboard, with no hover needed: entering selection mode from the options menu, moving between messages, toggling one, extending the selection to the next message up or down, and confirming.
- Keys. Accessibility standards (WCAG) require that everything works from the keyboard. They don't prescribe particular keys. The usual convention is the keyboard pattern for a list where several items can be selected, from the WAI-ARIA Authoring Practices. Web follows it:
    - In selection mode the messages are one stop in the Tab order. Tab and Shift+Tab move between the messages and the selection bar.
    - Up and Down arrows move focus from message to message.
    - Space selects or deselects the focused message.
    - Shift+Up and Shift+Down move focus to the next message up or down and select it. This is "extending" the selection. It skips messages that can't be selected and stops at the 10-message limit with the limit notice.
    - Escape leaves selection mode.
    - There is no "select all" (Ctrl+A). With a 10-message limit it could not do what it says.
    - Today the timeline has no arrow-key movement between messages. This only exists in selection mode.
- What WCAG 2.2 AA requires of this flow, whatever the keys:
    - everything can be done from the keyboard, and Escape or Tab always gets the user out (no keyboard trap);
    - focus moves in a sensible order, is always visible, looks different from the selected mark, and is never hidden behind the selection bar;
    - every message tells assistive technology whether it is selected, not selected or can't be selected;
    - the count and the limit notice are announced without moving focus;
    - the selected mark doesn't rely on colour alone, and checkboxes and marks have enough contrast (3:1);
    - checkboxes are at least 24 × 24 pixels to click.
- Range selection with Shift. Many desktop lists, such as file lists and mail inboxes, let Shift-click select every item between the last one clicked and this one. The keyboard version is Shift+Space. WCAG does not require either one, because pointer users can click each message and Shift+arrow covers the keyboard. They are platform-native desktop gestures, which the PRD asks the mode to respect. Mobile has no equivalent. This spec recommends adding both together: select the eligible messages between the last one toggled and the clicked or focused one, skip the ones that can't be selected, and stop at 10 with the limit notice. The team decides (see Open questions).
- Screen readers announce entering and leaving selection mode, and read the count as it changes, using the mobile wording "%d messages selected".
- Messages that can't be selected are announced as such, not only shown differently. Focus can land on them so they are announced. Space does nothing there.
- Focus goes somewhere predictable after every action. After Cancel or Escape, it returns to the message Forward was chosen from. After Send, it goes to the composer as described under Afterwards. It is never dropped at the top of the timeline.

## Acceptance criteria

- AC-1: Given the feature is on, when the user chooses Forward from an eligible message's options menu, then the timeline enters selection mode with that message selected, and the composer is replaced by a bar showing "1 selected", Cancel and Forward.
- AC-2: Given selection mode, when the user clicks eligible messages that are not next to each other, then each one toggles selected and the count updates. When they click a poll, a deleted message or a room event, there is no checkbox and nothing is selected.
- AC-3: Given 10 messages are selected, when the user tries to select another, then it stays unselected and the same limit notice as Element X ("Maximum messages selected") is shown.
- AC-4: Given selection mode with messages selected, when a new message arrives, then the selection and scroll position are unchanged. When the user presses Cancel or Escape, the composer comes back at the same scroll position, focus is on the message the selection started from, and nothing is sent.
- AC-5: Given messages are selected, when the user presses Forward, then a "Forward to" picker opens where up to 5 chats can be selected. At 5, other chats are disabled with an explanation, and Send shows how many messages go to which chats. (The explanation and summary are provisional until the team decides after the design review.)
- AC-6: Given three messages in a thread were selected out of timeline order, when they are forwarded to one chat, then they arrive in that chat's main timeline in their original timeline order, not as thread messages or replies.
- AC-7: Given messages are forwarded to exactly one chat, when Send is pressed, then the user is taken to that chat. Given they are forwarded to two or more chats, the user stays in the source chat and sees the toast from the design, as on mobile, with no count of messages sent so far.
- AC-8: Given a forwarded message fails to send, when the user opens the destination chat, then the message is shown as unsent and can be retried there like any other unsent message.
- AC-9: Given a keyboard-only user, when they open a message's options and choose Forward, move through messages, toggle one, extend the selection with Shift+arrow, open the picker, choose a chat and send, then every step works without a pointer and focus ends in the destination chat's composer.
- AC-10: Given a screen reader is running, when the user enters selection mode, toggles messages and leaves, then entering, each count change ("N messages selected") and leaving are announced.
- AC-11: Given the feature is on, when the user chooses Forward on a sticker or a live location, then today's single-message forward dialog opens and the timeline does not enter selection mode.
- AC-12: Given the user has opted in to analytics, when they choose Forward on a message, select 3 messages and send them to 2 chats, then tracking records the Forward choice, the picker opening and one Send with 3 messages and 2 chats, and none of the events contains message content or chat names or identifiers. Given the user has not opted in, nothing is recorded.

## Product principles assessment

**PP-1 Problems over Possibilities.**

- The problem is real and common: sharing context ("here is what was agreed") means forwarding several messages, and one at a time is slow and easy to get out of order.
- It affects ordinary users in both segments, not a niche. Office workers moving from Teams expect it.
- The evidence is a sponsoring customer and market expectation, not measured demand from Web. There is no click tracking on Forward today, so we can't size the problem from data (tbd). This delivery adds Forward tracking, so the next iteration (Delete, attribution, server-set limits) can be judged on usage instead of assumption.
- Scope stays on the problem the customer bought, forwarding. Copy and Delete were dropped: the "only some message types" restriction made Copy a capability looking for a use, and Delete needs its own queue. Building selection as a reusable mode is justified by a known next problem (admins removing spam and personal data), not by possibility.

**PP-2 Familiarity over Novelty.**

- Teams on desktop, and WhatsApp and Signal on mobile, all let you select several messages and forward them, with a count and a chat picker. This spec follows that shape and the Element X wording: "Forward to", "%d selected", "Maximum messages selected".
- Familiarity also means Element behaves the same everywhere. The team decided Web matches the Element X journey, wording and limits, so the single-message path, the limit notice and the toast copy mobile instead of adding Web variants.
- The limits sit within what familiar apps do. WhatsApp and Signal cap destinations at 5, as we do. Teams caps messages at 5 and destinations at 1, which is tighter than our 10 and 5.
- Familiar apps mostly start with a "Select" mode. We start with the action instead, for consistency with Element X and to keep selection mode single-purpose. That is a small move away from those apps; we accept it and should watch feedback for it.
- Matching mobile and being familiar on the desktop pull in slightly different directions for Shift range selection. Desktop users bring Shift-click from file lists and mail, and mobile has no equivalent to match. The spec treats it as a platform-native gesture, not a Web-only feature, and recommends it, but leaves the call to the team.
- User-facing text says "chats" and "messages", never events or rooms in the Matrix sense.
- The picker uses the same components as Element Web's other chat-picker dialogs, so users don't meet a one-off design.

**PP-3 Defaults over Choice.**

- No new setting. The limits (10 messages, 5 chats) are fixed product defaults shared with mobile. Server-set limits would be admin policy, never a user setting, and are left for a later iteration.
- What happens after sending is decided by context (one chat: go there; several: stay) instead of being asked.
- The picker reuses existing chat-picker components and design-system checkboxes rather than a new component.
- The single-message path stays close to today's and matches mobile, so the common case doesn't pay much for the rare one and there is one journey to learn and test.
- Forwards follow the existing send queue for ordering, rate limits and closed tabs, instead of a second set of rules.

**PP-4 Network over Silo.**

- Forwarding moves context between chats, teams and organisations, including chats on other servers, so it strengthens the network.
- It uses ordinary messages, so recipients on any Matrix client see normal messages and nothing breaks for other clients.
- A "Forwarded" label, or bundling several messages into one, that would work across clients needs a shared protocol change. So it is left for later rather than done Web-only.

**PP-5 Trust over new features.**

- Room history must stay readable: arriving messages must not jump the scroll position or drop the selection (AC-4), and messages land in their original order (AC-6).
- Messages must arrive: forwards are ordinary messages in the normal send queue, with visible pending and failed states and retry in each destination (AC-8). Waiting on a server limit shows as "sending", not as an error. Closing the tab mid-forward is no worse than closing it with ordinary messages pending.
- Large forwards are flagged before Send as taking a few minutes, and the plain-words summary before Send keeps users in control of where content goes. Both are provisional until the design review. If the team drops them to match mobile, the user still picks every destination themselves, and the waiting shows as "sending".
- Tracking follows the existing analytics consent and records counts only, never content, chats or people, so measuring the feature doesn't cost users' privacy.
- No warning when forwarding from an encrypted chat to an unencrypted one, or across organisations, as today and on mobile. The user chose the destination and saw it in the summary; trust is assumed unless there is a good reason to interrupt.
- Strain: the toast after forwarding to several chats matches mobile and doesn't report how many messages have been sent. The PRD's anti-story ("I thought it had worked but it only completed some of them") is then covered only by the per-message states in each destination. This is a tension between PP-2 (one experience across Element's clients) and PP-5, and PP-2 wins as the lower number. We accept it because failures stay visible and retryable where the messages are, and we will watch feedback for it.
- Strain: 10 forwarded messages are 10 notifications in a destination chat that may have its own discussion going on. We accept that for now, because bundling needs protocol work (PP-4), and the limits cap the noise.
- Keyboard and screen-reader access (AC-9, AC-10) are part of the core workflow, not polish. The keyboard follows the established multi-select list convention rather than keys invented for Element.

**PP-6 Progress over Perfection.**

- The smallest useful version is forward-only, one timeline, fixed limits, no attribution and no caption, matching what mobile shipped. Everything else is in Non-goals.
- Mobile already shipped the same scope, which lowers the risk. The customer deadline makes a small scope necessary.
- Where PP-6 ("ship what mobile shipped, on time") and PP-5 ("messages must arrive") pull apart, PP-5 wins: forwards use the normal send queue with visible, retryable failures (AC-8), and keyboard and screen-reader access are in scope. Nice-to-haves that don't affect trust (attribution, a typed message jumping ahead of the batch, server-set limits, changes to single-message forwarding) are deferred.
- Shipping with tracking is how we learn from real usage, not from internal debate: whether the limits are right, how often people abandon a forward and how much keyboard users rely on the flow.

## Community or Pro

Community.

- Rule of thumb: this puts a basic messaging capability in the hands of an individual end user. It does not give an organisation or administrator control or compliance features.
- Decision dimensions: it supports Network Effect and Adoption, since it is table stakes for people coming from Teams, WhatsApp or Signal. "Productivity" is listed as a Pro dimension, but this is permission-to-play rather than a premium productivity feature.
- Element X ships it in the open-source apps, not in Android's `enterprise/` code. Making it Pro-only on Web would split the experience across clients.
- Customer sponsorship pays for the work. It doesn't change the tier.

## Success measures

- Delivery: multi-select and forward is available in production on Web before 20 January 2027, alongside iOS and Android.
- There is no click tracking on Forward today, so none of the measures below has a baseline yet. This delivery adds the tracking described under Proposal. The measures come from those events, so they only cover users who opted in to analytics on deployments that have it set up. Targets stay (tbd) until there is a baseline, after a period of (tbd) weeks.
- Adoption: share of forward Sends that include 2 or more messages (target tbd).
- Efficiency: forward Sends per user per session for the same number of forwarded messages, compared with today's single-message dialog where a baseline exists (target tbd).
- Completion: share of Forward choices that end in Send rather than being left (target tbd).
- Reliability: share of forwarded messages that fail to send stays at or below the rate for ordinary messages (tbd). The click events don't cover this; the plan says whether it can be measured.
- Limits: how often users reach the 10-message or 5-chat limit (tbd), to check the caps are right.
- Feedback: no recurring reports of lost selection, timeline jumps, messages arriving out of order, or forwards that looked complete but weren't, after release.

## Rollout (optional)

- The feature must be available in production before the customer deadline of 20 January 2027. This spec reads that as on by default in a production release of Element Web and Element Desktop before that date, not Labs enabled for one deployment through config.
- A flag (Labs, Messaging group; name for the plan) may be used while it is being built. When it is off, Forward behaves exactly as today.
- Remove the flag once it is on by default, as both mobile apps did: iOS on 22 Oct 2026, Android removed its flag on 13 Nov 2026.
- No migration is needed.
- Tracking ships with the feature. Tracking on today's single-message dialog doesn't depend on the flag. If it reaches a release before the feature is on by default, that release gives a baseline (see Open questions).

## Related artefacts

- PRD: "ER-185 Multi-Select Messages and…" (last updated 26 Aug 2026), pasted into `spec/prompts/2.md`. Revision 2 aligned the spec with its goals, non-goals, user stories and anti-stories. Its open "decision" stories are resolved here as follows:
    - multiple destinations: yes, up to 5, decided 23 Sep 2026;
    - rate-limit messaging: yes, as "sending", not as an error;
    - a typed message going ahead of the batch: no, the current send queue applies (revision 3).
- Revision 3 applies the team's answers in `spec/prompts/3.md`: match mobile for the single-message path, limit notice and toast; available in production before the deadline; fixed limits; send-queue behaviour for closed tabs and typed messages; static locations allowed; no encryption or cross-organisation warning; picker built from shared components; no Forward baseline exists.
- Revision 4 applies the answers in `spec/prompts/4.md`: Forward click tracking is now a requirement (Tracking, AC-12, Success measures); the keyboard model follows the usual accessibility convention, with Shift range selection recommended; the decision on Web's three additions waits for the design review.
- `design/`: empty. The Figma file "Multi-select and Forward" is linked from the epic but has no exports here yet. The toast and limit notice are specified by reference to it and to mobile. The Proposal lists what the design must cover. Once exports are added, this spec should cite them by file name.
- `plan.md`: none yet. The current Web forward code is where the plan should start: `ForwardDialog.tsx` sends per chat, strips relations and recalculates mentions; `getForwardableEvent.ts` and `MessageContextMenu.tsx` decide which messages offer Forward; `PinnedEventTile.tsx` is the pinned-list entry point. The plan should describe what the current send queue does on rate limits and when the tab closes, since forwards inherit it. For tracking, Web already sends click events through `PosthogTrackers.ts` (for example, pinning from `MessageContextMenu.tsx`). Neither Web nor the Element X apps track Forward today. For the keyboard, the timeline is a plain list today and has no arrow-key movement between messages, so the selection-mode keyboard model is new.
- Today's single-message forward on Web, for the separate bug: offered on text, emotes, notices, images, videos, audio, voice messages, files, static locations, stickers and live location (forwarded as a static pin of the current location); not on polls. Entry points: message options and right-click menu, image viewer options, pinned messages list.
- Prototype: none yet. Acceptance criteria AC-1 to AC-12 are the names its e2e tests should use.
- Element X iOS:
    - shipped on for everyone (element-x-ios#6383, 22 Oct 2026);
    - action-first, Forward only, 10 messages, 5 chats, timeline order;
    - takes you to the chat when there is one destination, shows a toast when there are several;
    - the toast does not report how many messages have been sent, and any failure shows a generic error (`MessageForwardingScreenViewModel.swift`);
    - limit notice "Maximum messages selected".
- Element X Android:
    - the same behaviour, via element-x-android#7864 and #7978, with its flag removed in #8175 (13 Nov 2026);
    - #6918 (bulk copy, forward and delete) was closed unmerged.
- Where this spec still differs from both mobile apps:
    - it explains the 5-chat limit instead of only disabling rows;
    - it shows a send summary before Send, including the thread line;
    - it warns before a forward that will take minutes.
      Revision 3 removed the other differences (limit notice wording, toast progress) to match mobile. Whether to keep these three will be decided after the design review.
- Also beyond mobile, but not in the sense of the "add nothing" decision: keyboard and screen-reader access, which mobile handles with its platform's own tools; the Forward tracking; and, if the team agrees, Shift range selection.
- Matrix: no protocol change. Forwarding sends ordinary new messages, and Matrix has no batch send or batch redaction, so large forwards hit server rate limits. A "Forwarded" label would depend on MSC2723 (Forwarded message metadata) or MSC4553 (Forwarded messages), which are both open and unmerged, so it is out of scope.

## Open questions

- After reviewing the designs: should Web drop its three remaining additions (the 5-chat limit explanation, the send summary with its thread line, the "may take a few minutes" warning)? Options: drop them all, keep them, or keep only the ones design adds to mobile too. This needs the Figma exports in `design/`, showing the picker with and without them.
- Should selection mode have Shift range selection: Shift-click for pointer users and Shift+Space for keyboard users, stopping at 10? Options: add both (recommended, the usual desktop convention), or leave them out to match mobile. Either way, Shift+arrow keys extend the selection.
- Should iOS and Android send the same Forward events, so the measures cover all three platforms? Options: add them in this delivery, later, or Web only.
- Should tracking on today's single-message forward dialog ship in a release before the feature is on by default, to get a baseline? Options: yes, if a release before the deadline allows it, or measure from launch only.
