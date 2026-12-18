import AddFoodMenu from "./AddFoodMenu";

/** Page header: title, context, real counts and the Add Food action. */
function PantryHeader({ records, expired, onManual }) {
  return (
    <header className="pantry-header">
      <div className="pantry-header__text">
        <h1 className="pantry-header__title">My Pantry</h1>
        <p className="pantry-header__subtitle">Track your food, manage expiry and reduce waste.</p>
        <p className="pantry-header__counts" aria-label="Inventory count">
          <strong>{records}</strong> {records === 1 ? "food" : "foods"} in your pantry
          {expired > 0 && (
            <>
              <span aria-hidden="true"> · </span>
              <span className="pantry-header__expired">{expired} expired to review</span>
            </>
          )}
        </p>
      </div>
      <AddFoodMenu onManual={onManual} />
    </header>
  );
}

export default PantryHeader;
