/*
Copyright 2026 Element Creations Ltd.

SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-Element-Commercial
Please see LICENSE in the repository root for full details.
*/

import React, {
    type Dispatch,
    type FocusEvent,
    type HTMLAttributes,
    type JSX,
    type KeyboardEvent,
    type ReactNode,
    useCallback,
    useContext,
    useEffect,
    useRef,
} from "react";
import { type MatrixEvent } from "matrix-js-sdk/src/matrix";
import { type IAction, type IState } from "@element-hq/web-shared-components";

import {
    RovingStateActionType,
    RovingTabIndexContext,
    RovingTabIndexProvider,
} from "../../accessibility/RovingTabIndex";
import { useMultiSelectContext } from "../../contexts/MultiSelectContext";
import { type MultiSelect } from "../../models/MultiSelect";
import { getKeyBindingsManager } from "../../KeyBindingsManager";
import { KeyBindingAction } from "../../accessibility/KeyboardShortcuts";
import { _t } from "../../languageHandler";

/** Scrolls a message moved to by keyboard into view only as far as needed. */
const SCROLL_INTO_VIEW: ScrollIntoViewOptions = { block: "nearest" };

/** Props for {@link MultiSelectKeyboardNavigation}. */
interface MultiSelectKeyboardNavigationProps {
    /** The events the timeline shows, to find the event of a focused message. */
    events: MatrixEvent[];
    /**
     * Renders the timeline's list of messages, given attributes for the list while the timeline is selecting, and
     * undefined otherwise.
     */
    children: (listProps: HTMLAttributes<HTMLOListElement> | undefined) => ReactNode;
}

/**
 * The keyboard for a timeline that is selecting messages, following the usual pattern for a list where several items
 * can be selected:
 * - the messages are one stop in the Tab order: Tab into the list goes to the message that last had focus, which is
 *   the message the selection started from until focus moves,
 * - Up and Down move focus from message to message,
 * - Space selects or deselects the focused message,
 * - Shift+Up and Shift+Down move to the next message that can be selected and select it,
 * - Escape stops selecting and returns focus to the message the selection started from.
 *
 * The messages join the roving group themselves (see `EventTileView`) while the timeline is selecting. Outside
 * selection mode this does nothing, and the timeline keeps its usual keyboard behaviour.
 *
 * The roving group is provided all the time, not only while selecting: tiles register through a ref callback that
 * keeps the context they first rendered with.
 */
export function MultiSelectKeyboardNavigation({ events, children }: MultiSelectKeyboardNavigationProps): JSX.Element {
    const instance = useMultiSelectContext()?.instance ?? null;

    const onKeyDown = useCallback(
        (ev: KeyboardEvent, state: IState, dispatch: Dispatch<IAction>): void => {
            if (!instance) return;
            if (handleSelectionKey(ev, instance, state, dispatch, events)) {
                ev.preventDefault();
                // Otherwise Space would move focus to the composer, as typing anywhere does.
                ev.stopPropagation();
            }
        },
        [instance, events],
    );

    return (
        <RovingTabIndexProvider handleUpDown={!!instance} scrollIntoView={SCROLL_INTO_VIEW} onKeyDown={onKeyDown}>
            {({ onKeyDownHandler }) => (
                <SelectingList instance={instance} onKeyDown={onKeyDownHandler}>
                    {children}
                </SelectingList>
            )}
        </RovingTabIndexProvider>
    );
}

/** Props for {@link SelectingList}. */
interface SelectingListProps {
    /** The selection, or null if the timeline isn't selecting. */
    instance: MultiSelect | null;
    /** The roving group's keyboard handler. */
    onKeyDown: (ev: KeyboardEvent) => void;
    /** As for {@link MultiSelectKeyboardNavigation}. */
    children: MultiSelectKeyboardNavigationProps["children"];
}

/**
 * Gives the list its attributes while selecting, and brings focus that enters the list to the message that last had
 * it.
 */
function SelectingList({ instance, onKeyDown, children }: SelectingListProps): JSX.Element {
    const { state } = useContext(RovingTabIndexContext);
    // Whether a pointer is down: focus then follows the click, and isn't moved.
    const pointerDown = useRef(false);

    const onPointerDown = useCallback((): void => {
        pointerDown.current = true;
        // The pointer may be released outside the list.
        window.addEventListener("pointerup", () => (pointerDown.current = false), { once: true, capture: true });
    }, []);

    const onFocus = useCallback(
        (ev: FocusEvent<HTMLOListElement>): void => {
            if (pointerDown.current) return;
            // Focus moving within the list stays where it goes, so the other buttons in the list can be reached.
            if (ev.relatedTarget instanceof Node && ev.currentTarget.contains(ev.relatedTarget)) return;
            const target = ev.target as HTMLElement;
            // A message focused directly becomes the Tab stop itself.
            if (state.nodes.includes(target)) return;
            // Tab from outside reached another stop in the list first, such as the button of a summary above the
            // message. The messages are one stop, so focus goes to the message that last had it.
            state.activeNode?.focus();
        },
        [state],
    );

    useFocusOnSelectionStart(instance);

    return (
        <>
            {children(
                instance
                    ? {
                          "role": "listbox",
                          "aria-multiselectable": true,
                          "aria-label": _t("timeline|multi_select|list_label"),
                          // Selecting changes every message's state; the list shouldn't announce that.
                          "aria-live": "off",
                          onKeyDown,
                          onFocus,
                          onPointerDown,
                      }
                    : undefined,
            )}
        </>
    );
}

/**
 * Handle the keys specific to selecting. Arrow keys without Shift are left to the roving group.
 * @returns Whether the key was handled.
 */
function handleSelectionKey(
    ev: KeyboardEvent,
    instance: MultiSelect,
    state: IState,
    dispatch: Dispatch<IAction>,
    events: MatrixEvent[],
): boolean {
    const focusedNode = state.nodes.find((node) => node === ev.target);

    if (ev.shiftKey && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
        if (ev.key === "ArrowUp" || ev.key === "ArrowDown") {
            extendSelection(instance, state, dispatch, events, ev.key === "ArrowUp");
            return true;
        }
        return false;
    }

    switch (getKeyBindingsManager().getAccessibilityAction(ev)) {
        case KeyBindingAction.Space: {
            // Space on anything else in the list, such as a button that expands a summary, keeps its usual effect.
            if (!focusedNode) return false;
            const event = findEvent(events, focusedNode);
            // A message that can't be selected stays as it is.
            if (event) instance.toggle(event);
            return true;
        }
        case KeyBindingAction.Escape: {
            const initialNode = findNode(state, instance.initialEventId);
            instance.stop();
            // The message the selection started from may have scrolled out of the timeline. Focus then stays where
            // it is, rather than being dropped at the top of the page.
            initialNode?.focus({ preventScroll: true });
            return true;
        }
        default:
            return false;
    }
}

/**
 * Move focus to the next message up or down that can be selected, and select it. Stays put if there is none, or if
 * the limit is reached: the selection then tells its listeners, which show the limit notice.
 */
function extendSelection(
    instance: MultiSelect,
    state: IState,
    dispatch: Dispatch<IAction>,
    events: MatrixEvent[],
    backwards: boolean,
): void {
    const step = backwards ? -1 : 1;
    const start = state.activeNode ? state.nodes.indexOf(state.activeNode) : -1;
    for (let i = start + step; i >= 0 && i < state.nodes.length; i += step) {
        const node = state.nodes[i];
        // Skip messages that aren't shown, such as those inside a collapsed summary.
        if (node.offsetParent === null) continue;
        const event = findEvent(events, node);
        if (!event || !instance.isSelectable(event)) continue;

        if (instance.select(event)) {
            node.focus();
            dispatch({ type: RovingStateActionType.SetFocus, payload: { node } });
            node.scrollIntoView(SCROLL_INTO_VIEW);
        }
        return;
    }
}

/** The event shown by a message in the roving group. */
function findEvent(events: MatrixEvent[], node: HTMLElement): MatrixEvent | undefined {
    const eventId = node.dataset.eventId;
    return eventId ? events.find((event) => event.getId() === eventId) : undefined;
}

/** The message in the roving group that shows an event. */
function findNode(state: IState, eventId: string | undefined): HTMLElement | undefined {
    return eventId ? state.nodes.find((node) => node.dataset.eventId === eventId) : undefined;
}

/**
 * When a selection starts, moves focus to the message it started from, once that message has joined the roving group.
 * This also makes that message the Tab stop of the list.
 *
 * Focus is moved because the options menu Forward was chosen from has closed, and the button that opened it is inert
 * while selecting. When the selection bar is added, focus should go to its Forward button instead (see the spec),
 * with this message still made the list's Tab stop, so Shift+Tab from the bar lands on it.
 */
function useFocusOnSelectionStart(instance: MultiSelect | null): void {
    const { state, dispatch } = useContext(RovingTabIndexContext);
    // The selection focus was last moved for, so it is moved once per selection.
    const focusedFor = useRef<MultiSelect | null>(null);

    useEffect(() => {
        if (!instance || focusedFor.current === instance) return;
        // The tiles join the group as they re-render for the selection, so this runs again until the message is in.
        const node = findNode(state, instance.initialEventId);
        if (!node) return;

        focusedFor.current = instance;
        dispatch({ type: RovingStateActionType.SetFocus, payload: { node } });
        // The user just chose Forward on this message, so it is in view: don't scroll the timeline.
        node.focus({ preventScroll: true });
    }, [instance, state, dispatch]);
}
