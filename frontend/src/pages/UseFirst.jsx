import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import UseFirstHeader from "../components/usefirst/UseFirstHeader";
import SummaryCards from "../components/usefirst/SummaryCards";
import UseFirstFilters from "../components/usefirst/UseFirstFilters";
import UrgencySection from "../components/usefirst/UrgencySection";
import InsightsPanel from "../components/usefirst/InsightsPanel";
import ExpiredNotice from "../components/usefirst/ExpiredNotice";
import { AllClearBanner, UseFirstEmpty, UseFirstError, UseFirstSkeleton } from "../components/usefirst/UseFirstStates";
import { Button, EmptyState, GlassCard, Icon, ToastRegion } from "../components/ui";
import { useToasts } from "../hooks/useToasts";
import {
  buildCategoryOptions,
  buildInsights,
  buildStatusOptions,
  buildStorageOptions,
  buildSummary,
  filterEntries,
  groupSections,
  hasActiveFilters,
  rankFoods,
} from "../utils/useFirstData";

import { getUseFirstFoods, getExpiredFoods, updateFood, markFoodAction } from "../services/foodService";

import "./Pantry.css";
import "./UseFirst.css";

// Data sources (unchanged API calls): GET /api/foods/use-first and GET /api/foods/expired, plus the existing
// PUT /api/foods/:id and POST /api/foods/:id/action for Edit, Consumed and Wasted. Filters are client-side only.
function UseFirst() {
  const [foods, setFoods] = useState([]);
  const [expiredFoods, setExpiredFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [error, setError] = useState("");

  const [status, setStatus] = useState("All");
  const [storage, setStorage] = useState("all");
  const [category, setCategory] = useState("all");

  const expiredRef = useRef(null);
  const { toasts, push, dismiss } = useToasts();

  // Refresh after an action: keeps the current content on screen while the new data arrives.
  const refresh = useCallback(async () => {
    try {
      const [useFirst, expired] = await Promise.all([getUseFirstFoods(), getExpiredFoods()]);
      setFoods(useFirst);
      setExpiredFoods(expired);
      return true;
    } catch (failure) {
      console.error(failure);
      setError("We couldn't refresh your list. Please try again.");
      return false;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    Promise.all([getUseFirstFoods(), getExpiredFoods()])
      .then(([useFirst, expired]) => {
        if (cancelled) return;
        setFoods(useFirst);
        setExpiredFoods(expired);
        setLoading(false);
      })
      .catch((failure) => {
        console.error(failure);
        if (cancelled) return;
        setLoadFailed(true);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retryLoad = () => {
    setLoadFailed(false);
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  const handleUpdateFood = async (id, foodData) => {
    try {
      await updateFood(id, foodData);
      await refresh();
      push(`Saved changes to ${foodData.name}.`);
      return true;
    } catch (failure) {
      console.error(failure);
      return "Failed to update food.";
    }
  };

  const handleFoodAction = async (id, actionData) => {
    const name = [...foods, ...expiredFoods].find((food) => food._id === id)?.name ?? "food";

    try {
      await markFoodAction(id, actionData);
      await refresh();
      push(actionData.action === "WASTED" ? `Recorded ${actionData.quantity} ${name} as wasted.` : `Recorded ${actionData.quantity} ${name} as consumed.`, actionData.action === "WASTED" ? "waste" : "success");
      return true;
    } catch (failure) {
      console.error(failure);
      return failure.message || "Failed to update food.";
    }
  };

  const entries = useMemo(() => rankFoods(foods), [foods]);
  const filters = { status, storage, category };
  const filtersActive = hasActiveFilters(filters);

  const visibleEntries = useMemo(() => filterEntries(entries, { status, storage, category }), [entries, status, storage, category]);
  const sections = useMemo(() => groupSections(visibleEntries), [visibleEntries]);
  const statusOptions = useMemo(() => buildStatusOptions(entries, { storage, category }), [entries, storage, category]);
  const storageOptions = useMemo(() => buildStorageOptions(entries, { status, category }), [entries, status, category]);
  const categoryOptions = useMemo(() => buildCategoryOptions(entries, { status, storage }), [entries, status, storage]);
  const summary = useMemo(() => buildSummary(foods, expiredFoods), [foods, expiredFoods]);
  const insights = useMemo(() => buildInsights(foods, expiredFoods), [foods, expiredFoods]);

  const resetFilters = () => {
    setStatus("All");
    setStorage("all");
    setCategory("all");
  };

  const jumpToExpired = () => {
    const node = expiredRef.current;
    if (!node) return;
    node.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    node.focus({ preventScroll: true });
  };

  if (loading) {
    return (
      <main className="uf-page">
        <UseFirstSkeleton />
      </main>
    );
  }

  if (loadFailed) {
    return (
      <main className="uf-page">
        <div className="uf">
          <UseFirstError onRetry={retryLoad} />
        </div>
      </main>
    );
  }

  const hasFoods = foods.length > 0;
  const hasExpired = expiredFoods.length > 0;

  return (
    <main className="uf-page">
      <div className="uf">
        <UseFirstHeader attention={summary.attention.records} listed={summary.listed} expired={expiredFoods.length} onJumpToExpired={jumpToExpired} />

        {error && (
          <div className="pantry-alert" role="alert">
            <Icon name="alert" size={20} />
            <p>{error}</p>
            <button type="button" className="pantry-alert__close" aria-label="Dismiss message" onClick={() => setError("")}>
              <Icon name="x" size={16} />
            </button>
          </div>
        )}

        {(hasFoods || hasExpired) && <SummaryCards summary={summary} />}

        <div className="uf-layout">
          <div className="uf-main">
            {!hasFoods && <UseFirstEmpty />}

            {hasFoods && (
              <>
                {summary.attention.records === 0 && <AllClearBanner listed={summary.listed} />}

                <UseFirstFilters
                  statuses={statusOptions}
                  status={status}
                  onStatus={setStatus}
                  storages={storageOptions}
                  storage={storage}
                  onStorage={setStorage}
                  categories={categoryOptions}
                  category={category}
                  onCategory={setCategory}
                  active={filtersActive}
                  onReset={resetFilters}
                />

                <p className="uf-results" role="status" aria-live="polite">
                  Showing {visibleEntries.length} of {foods.length} {foods.length === 1 ? "food" : "foods"}
                  {filtersActive ? " (filtered)" : ", closest to expiry first"}
                </p>

                {sections.length > 0 ? (
                  <div className="uf-sections" key={`${status}|${storage}|${category}`}>
                    {sections.map((section) => (
                      <UrgencySection key={section.key} section={section} forceOpen={status === section.status} onUpdateFood={handleUpdateFood} onFoodAction={handleFoodAction} />
                    ))}
                  </div>
                ) : (
                  <GlassCard className="uf-nomatch">
                    <EmptyState
                      icon="search"
                      title="No foods match these filters"
                      description="Try a different status, storage location or category."
                      action={
                        <Button variant="secondary" icon="refresh" onClick={resetFilters}>
                          Reset filters
                        </Button>
                      }
                    />
                  </GlassCard>
                )}
              </>
            )}
          </div>

          {(hasFoods || hasExpired) && (
            <aside className="uf-aside" aria-label="Expired foods and insights">
              {hasExpired && <ExpiredNotice ref={expiredRef} foods={expiredFoods} onFoodAction={handleFoodAction} />}
              {hasFoods && <InsightsPanel insights={insights} />}
            </aside>
          )}
        </div>
      </div>

      <ToastRegion toasts={toasts} onDismiss={dismiss} />
    </main>
  );
}

export default UseFirst;
