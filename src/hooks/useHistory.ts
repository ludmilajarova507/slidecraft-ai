"use client";

import { useCallback, useState } from "react";
import type { Presentation } from "@/lib/types";

const MAX_HISTORY = 80;

interface HistoryEntry {
  deck: Presentation;
  label: string;
  timestamp: number;
}

interface HistoryState {
  past: HistoryEntry[];
  present: Presentation | null;
  future: HistoryEntry[];
  lastActionLabel: string | null;
}

export function useHistory() {
  const [state, setState] = useState<HistoryState>({
    past: [],
    present: null,
    future: [],
    lastActionLabel: null,
  });

  const init = useCallback((deck: Presentation) => {
    setState({
      past: [],
      present: structuredClone(deck),
      future: [],
      lastActionLabel: null,
    });
  }, []);

  const preview = useCallback((nextDeck: Presentation) => {
    setState((prev) => ({
      ...prev,
      present: nextDeck,
    }));
  }, []);

  const commit = useCallback((nextDeck: Presentation, label: string) => {
    setState((prev) => {
      if (!prev.present) {
        return {
          past: [],
          present: structuredClone(nextDeck),
          future: [],
          lastActionLabel: label,
        };
      }
      const nextPast = [
        ...prev.past,
        {
          deck: structuredClone(prev.present),
          label,
          timestamp: Date.now(),
        },
      ].slice(-MAX_HISTORY);

      return {
        past: nextPast,
        present: structuredClone(nextDeck),
        future: [],
        lastActionLabel: label,
      };
    });
  }, []);

  const commitFromBase = useCallback(
    (baseDeck: Presentation, nextDeck: Presentation, label: string) => {
      setState((prev) => {
        const nextPast = [
          ...prev.past,
          {
            deck: structuredClone(baseDeck),
            label,
            timestamp: Date.now(),
          },
        ].slice(-MAX_HISTORY);

        return {
          past: nextPast,
          present: structuredClone(nextDeck),
          future: [],
          lastActionLabel: label,
        };
      });
    },
    []
  );

  const undo = useCallback((): Presentation | null => {
    let restored: Presentation | null = null;
    setState((prev) => {
      if (prev.past.length === 0 || !prev.present) return prev;
      const previous = prev.past[prev.past.length - 1];
      const nextPast = prev.past.slice(0, -1);
      const nextFuture = [
        {
          deck: structuredClone(prev.present),
          label: previous.label,
          timestamp: Date.now(),
        },
        ...prev.future,
      ].slice(0, MAX_HISTORY);
      restored = structuredClone(previous.deck);
      return {
        past: nextPast,
        present: restored,
        future: nextFuture,
        lastActionLabel: `Отмена: ${previous.label}`,
      };
    });
    return restored;
  }, []);

  const redo = useCallback((): Presentation | null => {
    let restored: Presentation | null = null;
    setState((prev) => {
      if (prev.future.length === 0 || !prev.present) return prev;
      const [nextEntry, ...restFuture] = prev.future;
      const nextPast = [
        ...prev.past,
        {
          deck: structuredClone(prev.present),
          label: nextEntry.label,
          timestamp: Date.now(),
        },
      ].slice(-MAX_HISTORY);
      restored = structuredClone(nextEntry.deck);
      return {
        past: nextPast,
        present: restored,
        future: restFuture,
        lastActionLabel: `Повтор: ${nextEntry.label}`,
      };
    });
    return restored;
  }, []);

  return {
    deck: state.present,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    lastActionLabel: state.lastActionLabel,
    historyCount: state.past.length,
    init,
    preview,
    commit,
    commitFromBase,
    undo,
    redo,
  };
}
