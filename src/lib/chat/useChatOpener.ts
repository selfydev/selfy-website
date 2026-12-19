"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  INITIAL_CHAT_STATE,
  getChatState,
  openChat,
  preloadChat,
  subscribeChat,
  type ChatOrigin,
} from "./chat-loader";

export interface ChatOpener {
  /** False when no chat token is set: the button should not show. */
  available: boolean;
  /** This button was clicked and is waiting for the chat. */
  opening: boolean;
  /** This button's wait ran out or the chat failed to load. */
  stuck: boolean;
  open: () => void;
  preload: () => void;
}

const serverState = () => INITIAL_CHAT_STATE;

/** Wires a button to the shared chat loader. */
export const useChatOpener = (origin: ChatOrigin): ChatOpener => {
  const token = process.env.NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN ?? "";
  const state = useSyncExternalStore(subscribeChat, getChatState, serverState);
  const open = useCallback(() => {
    if (token) openChat(token, origin);
  }, [token, origin]);
  const preload = useCallback(() => {
    if (token) preloadChat(token);
  }, [token]);
  return {
    available: Boolean(token),
    opening: state.opening === origin,
    stuck: state.stuck === origin,
    open,
    preload,
  };
};
