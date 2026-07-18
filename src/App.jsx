import { useEffect, useState } from "react";

const storage = globalThis.chrome?.storage?.local;

function App() {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    storage?.get({ enabled: true }).then(({ enabled: savedValue }) => {
      setEnabled(savedValue);
    });
  }, []);

  const toggleExtension = async () => {
    const nextValue = !enabled;
    setEnabled(nextValue);
    await storage?.set({ enabled: nextValue });
  };

  return (
    <main className="popup">
      <div className="brand" aria-hidden="true">
        P
      </div>
      <div>
        <p className="eyebrow">Extensión de Chrome</p>
        <h1>PinSpanish</h1>
        <p className="description">
          Tu proyecto React está listo para empezar.
        </p>
      </div>

      <button
        className={enabled ? "toggle toggle--enabled" : "toggle"}
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={toggleExtension}
      >
        <span>{enabled ? "Activada" : "Desactivada"}</span>
        <span className="toggle__track" aria-hidden="true">
          <span className="toggle__thumb" />
        </span>
      </button>
    </main>
  );
}

export default App;
