import React from "react";

function useStableValue<T>(value: T, delay = 500): T {
  // ===== State Hooks =====
  const [stableValue, setStableValue] = React.useState(value);

  // ===== Effect Hooks =====
  React.useEffect(() => {
    const handler = setTimeout(() => setStableValue(value), delay);
    return (): void => clearTimeout(handler);
  }, [value, delay]);

  // ===== Return =====
  return stableValue;
}

export default useStableValue;
