import { Link } from "react-router-dom";
import { Button, ProduceIllustration } from "../ui";
import { firstNameOf, greetingFor } from "../../utils/dashboardData";

/** Page header: real greeting, today's date, a summary line and the Add Food action. */
function DashboardHeader({ userName, now, needsAttention, empty }) {
  const first = firstNameOf(userName);
  const date = now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  let subtitle;
  if (empty) subtitle = "Your pantry is empty. Add your first food to start tracking.";
  else if (needsAttention > 0) subtitle = `${needsAttention} ${needsAttention === 1 ? "item needs" : "items need"} your attention today.`;
  else subtitle = "Everything in your pantry looks fresh today.";

  return (
    <header className="dash-hero">
      <div className="dash-hero__text">
        <p className="dash-hero__date">{date}</p>
        <h1 className="dash-hero__title">{first ? `${greetingFor(now)}, ${first}` : "Welcome back"}</h1>
        <p className="dash-hero__subtitle">{subtitle}</p>
        <Button as={Link} to="/scan" variant="primary" icon="plus" className="dash-hero__cta">
          Add Food
        </Button>
      </div>
      <ProduceIllustration className="dash-hero__art" />
    </header>
  );
}

export default DashboardHeader;
