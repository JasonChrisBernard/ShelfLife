import { Icon } from "./ui";

function AddFoodScanner({
  selectedMode,
  onSelectMode,
  disabled = false,
}) {
  const scannerModes = [
    {
      id: "product",
      icon: "package",
      title: "Product",
      description:
        "Scan a food product and let AI identify it.",
    },
    {
      id: "expiry",
      icon: "calendar",
      title: "Expiry",
      description:
        "Scan an expiry or best-before date.",
    },
    {
      id: "barcode",
      icon: "barcode",
      title: "Barcode",
      description:
        "Scan a product barcode.",
    },
  ];

  return (
    <div className="scanner-mode-list">
      {scannerModes.map((mode) => (
        <button
          key={mode.id}
          disabled={disabled}
          className={
            selectedMode === mode.id
              ? "scanner-mode-card active"
              : "scanner-mode-card"
          }
          type="button"
          aria-pressed={selectedMode === mode.id}
          onClick={() => onSelectMode(mode.id)}
        >
          <span className="scanner-mode-icon">
            <Icon name={mode.icon} size={18} />
          </span>

          <div>
            <h3>{mode.title}</h3>
            <p>{mode.description}</p>
          </div>
        </button>
      ))}
    </div>
  );
}

export default AddFoodScanner;
