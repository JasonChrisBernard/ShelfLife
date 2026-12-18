import FoodCard from "./FoodCard";

/** The inventory in grid or list layout. Remounts per view so the layout change fades in. */
function FoodGrid({ foods, view, onDeleteFood, onUpdateFood, onFoodAction }) {
  return (
    <ul className={`food-grid food-grid--${view}`} key={view}>
      {foods.map((food, index) => (
        <li key={food._id} className="food-grid__item">
          <FoodCard food={food} view={view} index={index} onDeleteFood={onDeleteFood} onUpdateFood={onUpdateFood} onFoodAction={onFoodAction} />
        </li>
      ))}
    </ul>
  );
}

export default FoodGrid;
