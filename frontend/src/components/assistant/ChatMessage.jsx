import ReactMarkdown from "react-markdown";
import { Link } from "react-router-dom";
import { Avatar, Icon, cx } from "../ui";
import { isAppRoute } from "../../utils/assistantStore";

// Model text is never trusted with links or images: only this app's own pages become links.
const MARKDOWN = {
  a: ({ href, children }) => (isAppRoute(href) ? <Link to={href}>{children}</Link> : <span>{children}</span>),
  img: () => null,
};

export function AssistantBadge() {
  return (
    <span className="as-badge" aria-hidden="true">
      <Icon name="sparkle" size={18} />
    </span>
  );
}

function ChatMessage({ message, userName }) {
  const mine = message.role === "user";
  return (
    <div className={cx("as-message", mine ? "as-message--user" : "as-message--assistant")}>
      {mine ? <Avatar name={userName} size={34} className="as-message__avatar" /> : <AssistantBadge />}
      <div className="as-message__body">
        <p className="as-message__who">{mine ? "You" : "ShelfLife AI"}</p>
        <div className="as-bubble">
          {mine ? <p>{message.content}</p> : <ReactMarkdown components={MARKDOWN}>{message.content}</ReactMarkdown>}
        </div>
        {message.failed && <p className="as-message__failed">Not answered</p>}
        {message.links?.length > 0 && (
          <ul className="as-links">
            {message.links.map((link) => (
              <li key={link.to}>
                <Link to={link.to}>
                  {link.label}
                  <Icon name="arrow-right" size={14} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default ChatMessage;
