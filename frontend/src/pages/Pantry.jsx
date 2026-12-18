import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

import AddFoodForm from "../components/AddFoodForm";
import PantryHeader from "../components/pantry/PantryHeader";
import PantryControls from "../components/pantry/PantryControls";
import FilterBar from "../components/pantry/FilterBar";
import FoodGrid from "../components/pantry/FoodGrid";
import ExpiredReview from "../components/pantry/ExpiredReview";
import PantryAside from "../components/pantry/PantryAside";
import { PantryLoadError, PantrySkeleton } from "../components/pantry/PantryStates";
import { Button, EmptyState, Icon, Modal, ToastRegion } from "../components/ui";
import { useToasts } from "../hooks/useToasts";
import {
  buildCategoryOptions,
  buildStatusOptions,
  filterExpired,
  filterFoods,
  hasActiveFilters,
  hasCreatedDates,
  sortFoods,
} from "../utils/pantryData";

import { getFoods, createFood, deleteFood, updateFood, getExpiredFoods, markFoodAction } from "../services/foodService";

import "./Pantry.css";

const VIEW_KEY = "shelflife.pantryView";

function readView() {
  try {
    return window.localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

// Data sources (unchanged API calls): GET /api/foods, GET /api/foods/expired, POST/PUT/DELETE /api/foods,
// POST /api/foods/:id/action. Search, filters, sorting and views are client-side only.
function Pantry() {
  const [foods, setFoods] = useState([]);
  const [expiredFoods, setExpiredFoods] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("All");
  const [sort, setSort] = useState("expiry");
  const [view, setView] = useState(readView);

  const [addOpen, setAddOpen] = useState(false);
  const [addError, setAddError] = useState("");

  const { toasts, push, dismiss } = useToasts();

  // The card handlers below stay the same function between renders, so typing in the search box does not redraw every card.
  const latest = useRef({ foods, expiredFoods });
  useEffect(() => {
    latest.current = { foods, expiredFoods };
  }, [foods, expiredFoods]);

  // =========================
  // LOAD ALL PANTRY DATA
  // =========================

  const fetchAll = () => Promise.all([getFoods(), getExpiredFoods()]);

  // Refresh after an action: keeps the current content on screen while the new data arrives.
  const refresh = useCallback(async () => {
    try {
      const [activeFoods, expired] = await Promise.all([getFoods(), getExpiredFoods()]);

      setFoods(activeFoods);
      setExpiredFoods(expired);
      return true;
    } catch (error) {
      console.error(error);
      setError("We couldn't refresh your pantry. Please try again.");
      return false;
    }
  }, []);

  // =========================
  // LOAD WHEN PAGE OPENS (and on Try again)
  // =========================

  useEffect(() => {
    let cancelled = false;

    fetchAll()
      .then(([activeFoods, expired]) => {
        if (cancelled) return;
        setFoods(activeFoods);
        setExpiredFoods(expired);
        setLoading(false);
      })
      .catch((error) => {
        console.error(error);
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

  // =========================
  // ADD FOOD
  // =========================

  const handleAddFood = async (foodData) => {
    try {
      setAddError("");
      await createFood(foodData);

      // Automatically get fresh data
      await refresh();
      setAddOpen(false);
      push(`Added ${foodData.name}.`);
      return true;
    } catch (error) {
      console.error(error);
      setAddError("Failed to add food.");
      return false;
    }
  };

  // =========================
  // DELETE FOOD
  // =========================

  const handleDeleteFood = useCallback(async (id) => {
    const name = latest.current.foods.find((food) => food._id === id)?.name;

    try {
      await deleteFood(id);

      // Remove immediately from the screen
      setFoods((previousFoods) => previousFoods.filter((food) => food._id !== id));

      // Then sync everything again with backend
      await refresh();
      push(name ? `Deleted ${name}.` : "Food deleted.");
      return true;
    } catch (error) {
      console.error(error);
      return "Failed to delete food.";
    }
  }, [push, refresh]);

  // =========================
  // UPDATE FOOD
  // =========================

  const handleUpdateFood = useCallback(async (id, foodData) => {
    try {
      await updateFood(id, foodData);

      // Automatically get fresh data
      await refresh();
      push(`Saved changes to ${foodData.name}.`);
      return true;
    } catch (error) {
      console.error(error);
      return "Failed to update food.";
    }
  }, [push, refresh]);

  // =========================
  // CONSUMED / WASTED
  // =========================

  const handleFoodAction = useCallback(async (id, actionData) => {
    const name = [...latest.current.foods, ...latest.current.expiredFoods].find((food) => food._id === id)?.name ?? "food";

    try {
      await markFoodAction(id, actionData);

      await refresh();
      push(actionData.action === "WASTED" ? `Recorded ${actionData.quantity} ${name} as wasted.` : `Recorded ${actionData.quantity} ${name} as consumed.`, actionData.action === "WASTED" ? "waste" : "success");
      return true;
    } catch (error) {
      console.error(error);

      return error.message || "Failed to update food.";
    }
  }, [push, refresh]);

  // =========================
  // VIEW, FILTERS, SORT (client-side only)
  // =========================

  const changeView = (next) => {
    setView(next);
    try {
      window.localStorage.setItem(VIEW_KEY, next);
    } catch {
      // the preference just will not persist
    }
  };

  const filtersActive = hasActiveFilters({ query, category, status });

  const visibleFoods = useMemo(() => sortFoods(filterFoods(foods, { query, category, status }), sort), [foods, query, category, status, sort]);
  const visibleExpired = useMemo(() => filterExpired(expiredFoods, { query, category }), [expiredFoods, query, category]);

  const categoryOptions = useMemo(() => buildCategoryOptions(foods, { query, status }, expiredFoods), [foods, expiredFoods, query, status]);

  const statusOptions = useMemo(() => buildStatusOptions(foods, expiredFoods, { query, category }), [foods, expiredFoods, query, category]);

  const resetFilters = () => {
    setQuery("");
    setCategory("all");
    setStatus("All");
  };

  const showExpired = status === "All" || status === "Expired";
  const showActive = status !== "Expired";
  const nothingAtAll = foods.length === 0 && expiredFoods.length === 0;

  if (loading) {
    return (
      <main className="pantry-main-page">
        <PantrySkeleton />
      </main>
    );
  }

  if (loadFailed) {
    return (
      <main className="pantry-main-page">
        <div className="pantry">
          <PantryLoadError onRetry={retryLoad} />
        </div>
      </main>
    );
  }

  return (
    <main className="pantry-main-page">
      <div className="pantry">
        <PantryHeader records={foods.length} expired={expiredFoods.length} onManual={() => setAddOpen(true)} />

        {error && (
          <div className="pantry-alert" role="alert">
            <Icon name="alert" size={20} />
            <p>{error}</p>
            <button type="button" className="pantry-alert__close" aria-label="Dismiss message" onClick={() => setError("")}>
              <Icon name="x" size={16} />
            </button>
          </div>
        )}

        <div className="pantry-layout">
          <div className="pantry-main">
            {nothingAtAll ? (
              <div className="pantry-empty ui-glass">
                <EmptyState
                  icon="pantry"
                  title="Your pantry is empty"
                  description="Scan a barcode or product, or add food manually, to start tracking expiry dates."
                  action={
                    <div className="pantry-empty__actions">
                      <Button as={Link} to="/scan" icon="scan">
                        Scan food
                      </Button>
                      <Button variant="secondary" icon="pencil" onClick={() => setAddOpen(true)}>
                        Add food manually
                      </Button>
                    </div>
                  }
                />
              </div>
            ) : (
              <>
                <PantryControls
                  query={query}
                  onQuery={setQuery}
                  sort={sort}
                  onSort={setSort}
                  showAdded={hasCreatedDates(foods)}
                  view={view}
                  onView={changeView}
                />

                <FilterBar
                  categories={categoryOptions}
                  category={category}
                  onCategory={setCategory}
                  statuses={statusOptions}
                  status={status}
                  onStatus={setStatus}
                  active={filtersActive}
                  onReset={resetFilters}
                />

                {showActive && (
                  <section className="pantry-section" aria-label="Pantry foods">
                    <h2 className="ui-sr-only">Foods</h2>
                    <p className="pantry-results" role="status" aria-live="polite">
                      Showing {visibleFoods.length} of {foods.length} {foods.length === 1 ? "food" : "foods"}
                      {filtersActive ? " (filtered)" : ""}
                    </p>

                    {visibleFoods.length > 0 ? (
                      <FoodGrid foods={visibleFoods} view={view} onDeleteFood={handleDeleteFood} onUpdateFood={handleUpdateFood} onFoodAction={handleFoodAction} />
                    ) : foods.length === 0 ? (
                      <div className="pantry-empty ui-glass">
                        <EmptyState
                          icon="pantry"
                          title="No active foods"
                          description="Everything in your pantry has expired. Review it below, or add new food."
                          action={
                            <Button as={Link} to="/scan" icon="scan">
                              Scan food
                            </Button>
                          }
                        />
                      </div>
                    ) : (
                      <div className="pantry-empty ui-glass">
                        <EmptyState
                          icon="search"
                          title="No foods match your filters"
                          description={
                            query.trim()
                              ? `Nothing matches "${query.trim()}" with the current filters. Try a different word or reset the filters.`
                              : status !== "All"
                                ? `No foods with "${status}" status${category !== "all" ? " in this category" : ""}.`
                                : "No foods in this category."
                          }
                          action={
                            <Button variant="secondary" icon="refresh" onClick={resetFilters}>
                              Reset filters
                            </Button>
                          }
                        />
                      </div>
                    )}
                  </section>
                )}

                {showExpired && (expiredFoods.length > 0 || status === "Expired") && (
                  <ExpiredReview foods={visibleExpired} total={expiredFoods.length} onFoodAction={handleFoodAction} />
                )}
              </>
            )}
          </div>

          <PantryAside foods={foods} expired={expiredFoods} onManual={() => setAddOpen(true)} />
        </div>
      </div>

      <Modal
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          setAddError("");
        }}
        title="Add food manually"
      >
        <section className="add-food-section food-form">
          {addError && (
            <p className="form-error" role="alert">
              {addError}
            </p>
          )}
          <AddFoodForm hideHeading onAddFood={handleAddFood} />
        </section>
      </Modal>

      <ToastRegion toasts={toasts} onDismiss={dismiss} />
    </main>
  );
}

export default Pantry;
