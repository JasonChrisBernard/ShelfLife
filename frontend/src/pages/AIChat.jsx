import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

import AssistantArt from "../components/assistant/AssistantArt";
import ChatMessage, { AssistantBadge } from "../components/assistant/ChatMessage";
import Composer from "../components/assistant/Composer";
import UseFirstPanel from "../components/assistant/UseFirstPanel";
import { assistant } from "../components/assistant/assistant";
import { Button, GlassCard, Icon } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { SUGGESTIONS } from "../utils/assistantStore";

import "./AIChat.css";

const NEAR_BOTTOM = 80;

/**
 * Sizes the chat to the visible screen, so the message box stays in view above the bottom bar and above a phone
 * keyboard (the visual viewport shrinks when the keyboard opens).
 */
function useFitHeight(ref) {
  useLayoutEffect(() => {
    const node = ref.current;
    const view = window.visualViewport;
    const fit = () => {
      const content = document.getElementById("main-content");
      const top = content ? content.getBoundingClientRect().top + window.scrollY + parseFloat(getComputedStyle(content).paddingTop) : 0;
      const bar = document.querySelector(".app-bottom-nav");
      const barTop = bar && getComputedStyle(bar).display !== "none" ? bar.getBoundingClientRect().top : null;
      const visible = view?.height ?? window.innerHeight;
      const bottom = barTop !== null && barTop < visible ? barTop : visible;
      node.style.height = `${Math.max(200, bottom - top - 12)}px`;
    };
    fit();
    // Run again once layout around the page (header, page transition, hidden bar) has settled.
    const later = () => requestAnimationFrame(fit);
    const timer = setTimeout(fit, 360);
    window.addEventListener("resize", fit);
    view?.addEventListener("resize", fit);
    node.addEventListener("focusin", later);
    node.addEventListener("focusout", later);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", fit);
      view?.removeEventListener("resize", fit);
      node.removeEventListener("focusin", later);
      node.removeEventListener("focusout", later);
    };
  }, [ref]);
}

function AIChat() {
  const { user } = useAuth();
  const owner = user?.id ?? user?._id ?? user?.email ?? null;
  const state = useSyncExternalStore(assistant.subscribe, assistant.getState);
  // Never show a conversation that belongs to another account, not even for one frame.
  const mine = owner !== null && state.owner === owner;
  const messages = mine ? state.messages : [];
  const pending = mine && state.pending;
  const error = mine ? state.error : "";

  const page = useRef(null);
  const list = useRef(null);
  const pinned = useRef(true);
  const [away, setAway] = useState(false);
  useFitHeight(page);

  useEffect(() => {
    if (owner === null) assistant.signOut();
    else assistant.open(owner);
  }, [owner]);

  const toLatest = useCallback(() => {
    const node = list.current;
    node.scrollTop = node.scrollHeight;
    pinned.current = true;
    setAway(false);
  }, []);

  // Follow new messages unless the reader has scrolled up; a long reply starts at its first line.
  const last = messages.at(-1);
  useLayoutEffect(() => {
    const node = list.current;
    if (!last) return;
    if (last.role === "user") pinned.current = true;
    if (!pinned.current) return;
    const bubble = last.role === "assistant" ? node.querySelector(".as-message:last-of-type") : null;
    if (bubble && bubble.offsetHeight > node.clientHeight) node.scrollTop = bubble.offsetTop - 8;
    else node.scrollTop = node.scrollHeight;
  }, [last, pending, error]);

  const onScroll = () => {
    const node = list.current;
    const near = node.scrollHeight - node.scrollTop - node.clientHeight < NEAR_BOTTOM;
    pinned.current = near;
    setAway(!near);
  };

  const send = (text) => assistant.send(text);
  const started = messages.length > 0;

  return (
    <main className="as-page" ref={page}>
      <div className="as">
        <header className="as-header">
          <AssistantArt className="as-header__art" />
          <div className="as-header__text">
            <h1>ShelfLife AI</h1>
            <p>Answers from your pantry and history</p>
          </div>
          {started && (
            <Button variant="secondary" size="sm" icon="plus" onClick={assistant.reset}>
              New chat
            </Button>
          )}
        </header>

        <div className="as-body">
          <GlassCard className="as-chat">
            <div className="as-log" ref={list} onScroll={onScroll} role="log" aria-label="Conversation" aria-live="polite" tabIndex={0}>
              {!started && (
                <div className="as-welcome">
                  <AssistantArt className="as-welcome__art" />
                  <h2>What would you like to know?</h2>
                  <p>I read your pantry and food history to answer, and never change your records. Check the food itself before eating it.</p>
                  <ul className="as-suggestions">
                    {SUGGESTIONS.map((text) => (
                      <li key={text}>
                        <button type="button" onClick={() => send(text)}>
                          {text}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {messages.map((message) => (
                <ChatMessage key={message.id} message={message} userName={user?.name} />
              ))}

              {pending && (
                <div className="as-message as-message--assistant">
                  <AssistantBadge />
                  <div className="as-message__body">
                    <p className="as-message__who">ShelfLife AI</p>
                    <div className="as-bubble as-typing">
                      <span aria-hidden="true" />
                      <span aria-hidden="true" />
                      <span aria-hidden="true" />
                      <p className="as-sr-only">ShelfLife AI is thinking</p>
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="as-error" role="alert">
                  <Icon name="alert" size={20} />
                  <p>{error}</p>
                  <Button variant="secondary" size="sm" icon="refresh" onClick={assistant.retry}>
                    Retry
                  </Button>
                </div>
              )}
            </div>

            {away && (
              <button type="button" className="as-latest" onClick={toLatest}>
                <Icon name="arrow-down" size={16} /> Latest
              </button>
            )}

            <div className="as-footer">
              {started && (
                <ul className="as-quick" aria-label="Suggested questions">
                  {SUGGESTIONS.map((text) => (
                    <li key={text}>
                      <button type="button" disabled={pending} onClick={() => send(text)}>
                        {text}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <Composer onSend={send} pending={pending} />
              <p className="as-note">AI can be wrong, so check food before eating it. This chat clears on reload.</p>
            </div>
          </GlassCard>

          <UseFirstPanel />
        </div>
      </div>
    </main>
  );
}

export default AIChat;
