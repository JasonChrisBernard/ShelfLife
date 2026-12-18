import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExpiryPill, FoodArt, GlassCard, Skeleton } from "../ui";
import { getUseFirstFoods } from "../../services/foodService";

const when = (days) => (days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`);

/** The first few items of the existing Use First list, beside the chat on wide screens. Read only. */
function UseFirstPanel() {
  const [foods, setFoods] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getUseFirstFoods()
      .then((data) => !cancelled && setFoods(data))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) return null;

  return (
    <GlassCard as="aside" className="as-aside" aria-labelledby="as-aside-title">
      <h2 id="as-aside-title">Use first</h2>
      {!foods ? (
        <Skeleton lines={4} height="1.6rem" label="Loading your Use First list" />
      ) : foods.length === 0 ? (
        <p className="as-aside__empty">Nothing with an expiry date is waiting.</p>
      ) : (
        <ul>
          {foods.slice(0, 4).map((food) => (
            <li key={food._id}>
              <FoodArt category={food.category} name={food.name} size={40} />
              <div>
                <p className="as-aside__name">{food.name}</p>
                <ExpiryPill status={food.expiryStatus}>{when(food.daysRemaining)}</ExpiryPill>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="as-aside__links">
        <Link to="/use-first">Open Use First</Link>
        <Link to="/">Open My Pantry</Link>
      </p>
    </GlassCard>
  );
}

export default UseFirstPanel;
