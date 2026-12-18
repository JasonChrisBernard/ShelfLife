// Conversation state for the AI assistant (Phase 8J). No network and no React: the caller supplies `ask`.
// The conversation lives in memory only, so it survives moving between pages but not a reload, and it is dropped
// when a different user signs in or the user signs out.

export const MAX_TURNS = 10;
export const MAX_MESSAGE = 1000;

export const SUGGESTIONS = [
  "Analyse my pantry.",
  "What should I eat first?",
  "Suggest recipes using my food.",
  "Help me reduce food waste.",
  "Analyse my food consumption.",
  "What should I buy next?",
];

const APP_ROUTES = new Set(["/", "/use-first", "/history", "/analytics", "/scan", "/dashboard"]);

/** Only pages of this app are ever turned into links; anything else is shown as plain text. */
export const isAppRoute = (href) => APP_ROUTES.has(href);

/** Earlier turns to send with a new question: answered ones only, newest last. */
export function toHistory(messages) {
  return messages
    .filter((message) => !message.failed && !message.pending)
    .slice(-MAX_TURNS)
    .map(({ role, content }) => ({ role, content: content.slice(0, 2000) }));
}

export function createAssistantStore(ask) {
  const empty = { owner: null, messages: [], pending: false, error: "" };
  let state = empty;
  let run = 0; // answers that arrive after a reset are ignored
  let nextId = 1;
  const listeners = new Set();

  const set = (patch) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };

  const deliver = async (id, content) => {
    const mine = run;
    const history = toHistory(state.messages.slice(0, state.messages.findIndex((message) => message.id === id)));
    try {
      const data = await ask(content, history);
      if (mine !== run) return;
      set({ pending: false, messages: [...state.messages, { id: nextId++, role: "assistant", content: data.reply, links: (data.links ?? []).filter((link) => isAppRoute(link.to)) }] });
    } catch (error) {
      if (mine !== run) return;
      set({ pending: false, error: error.message || "ShelfLife AI could not respond.", messages: state.messages.map((message) => (message.id === id ? { ...message, failed: true } : message)) });
    }
  };

  const reset = () => {
    run += 1;
    set({ messages: [], pending: false, error: "" });
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getState: () => state,
    reset,
    signOut() {
      reset();
      set({ owner: null });
    },
    open(owner) {
      if (state.owner === owner) return;
      reset();
      set({ owner });
    },
    send(text) {
      const content = String(text ?? "").trim().slice(0, MAX_MESSAGE);
      if (!content || state.pending) return false;
      const id = nextId++;
      set({ pending: true, error: "", messages: [...state.messages, { id, role: "user", content }] });
      deliver(id, content);
      return true;
    },
    retry() {
      const failed = state.messages.findLast((message) => message.failed);
      if (!failed || state.pending) return;
      // Move the question to the end so the answer follows it.
      set({ pending: true, error: "", messages: [...state.messages.filter((message) => message.id !== failed.id), { ...failed, failed: false }] });
      deliver(failed.id, failed.content);
    },
  };
}
