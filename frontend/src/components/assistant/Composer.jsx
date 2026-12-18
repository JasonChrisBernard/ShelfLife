import { useLayoutEffect, useRef, useState } from "react";
import { Icon } from "../ui";
import { MAX_MESSAGE } from "../../utils/assistantStore";

/** Message box: Enter sends, Shift+Enter adds a line. Stays enabled while a reply is on its way. */
function Composer({ onSend, pending }) {
  const [text, setText] = useState("");
  const box = useRef(null);

  useLayoutEffect(() => {
    const node = box.current;
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight + 2}px`;
  }, [text]);

  const submit = (event) => {
    event?.preventDefault();
    if (onSend(text)) setText("");
  };

  return (
    <form className="as-composer" onSubmit={submit}>
      <textarea
        ref={box}
        rows={1}
        value={text}
        maxLength={MAX_MESSAGE}
        aria-label="Message ShelfLife AI"
        placeholder="Ask about your food..."
        enterKeyHint="send"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
        }}
      />
      {/* Keeping focus in the box on tap stops the phone keyboard from closing and moving the button. */}
      <button type="submit" className="as-composer__send" aria-label="Send" disabled={!text.trim() || pending} onPointerDown={(event) => event.preventDefault()}>
        <Icon name="send" size={20} />
      </button>
      {text.length > MAX_MESSAGE - 200 && (
        <p className="as-composer__count" role="status">
          {text.length} of {MAX_MESSAGE} characters
        </p>
      )}
    </form>
  );
}

export default Composer;
