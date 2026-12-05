import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_ANIMATIONS,
  loadAnimations,
  saveAnimations,
} from "../utils/animationSettings";

const AnimationsContext = createContext({
  animations: DEFAULT_ANIMATIONS,
  setAnimations: () => {},
});

export const useAnimations = () => useContext(AnimationsContext);

export const AnimationsProvider = ({ children }) => {
  const [animations, setState] = useState(DEFAULT_ANIMATIONS);

  useEffect(() => {
    let active = true;
    loadAnimations().then((saved) => {
      if (active) setState(saved);
    });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      animations,
      setAnimations: (next) => {
        setState(next);
        saveAnimations(next);
      },
    }),
    [animations],
  );

  return (
    <AnimationsContext.Provider value={value}>{children}</AnimationsContext.Provider>
  );
};
