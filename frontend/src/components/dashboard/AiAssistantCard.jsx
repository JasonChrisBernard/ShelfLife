import { Link } from "react-router-dom";
import { Button, Icon } from "../ui";
import AssistantArt from "../assistant/AssistantArt";
import { SUGGESTIONS } from "../../utils/assistantStore";

// The first of the questions the assistant page suggests.
const CAPABILITIES = SUGGESTIONS.slice(0, 4);

/** Promotes the existing AI assistant. Navigation only: no new AI behaviour. */
function AiAssistantCard() {
  return (
    <section className="dash-card dash-ai" aria-labelledby="dash-ai-title">
      <div className="dash-ai__text">
        <AssistantArt className="dash-ai__art" />
        <p className="dash-ai__eyebrow">
          <Icon name="sparkle" size={16} /> ShelfLife AI
        </p>
        <h2 id="dash-ai-title" className="dash-ai__title">
          Your smart food assistant
        </h2>
        <p className="dash-ai__copy">Ask about your pantry, expiry dates, meal ideas and how to waste less.</p>
        <ul className="dash-ai__chips">
          {CAPABILITIES.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
        <Button as={Link} to="/ai" variant="secondary" icon="chat" className="dash-ai__cta">
          Ask ShelfLife AI
        </Button>
      </div>
    </section>
  );
}

export default AiAssistantCard;
