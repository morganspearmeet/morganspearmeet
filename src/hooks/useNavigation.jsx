import { createContext, useContext, useCallback, useReducer, useEffect } from "react";

const NavContext = createContext(null);

// État initial : tab courant + stack de pages par tab
const initialState = {
  tab: "carte",
  stacks: {
    carte:      [{ page: "carte",      props: {} }],
    chasser:    [{ page: "chasser",    props: {} }],
    carnet:     [{ page: "carnet",     props: {} }],
    communaute: [{ page: "communaute", props: {} }],
    profil:     [{ page: "profil",     props: {} }],
  },
};

function reducer(state, action) {
  switch (action.type) {
    case "SWITCH_TAB":
      return { ...state, tab: action.tab };
    case "NAVIGATE": {
      const stack = [...(state.stacks[state.tab] || [])];
      stack.push({ page: action.page, props: action.props || {} });
      return { ...state, stacks: { ...state.stacks, [state.tab]: stack } };
    }
    case "GO_BACK": {
      const stack = [...(state.stacks[state.tab] || [])];
      if (stack.length > 1) stack.pop();
      return { ...state, stacks: { ...state.stacks, [state.tab]: stack } };
    }
    case "RESET_TAB":
      return {
        ...state,
        stacks: {
          ...state.stacks,
          [state.tab]: [{ page: state.tab, props: {} }],
        },
      };
    default:
      return state;
  }
}

export function NavProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const switchTab = useCallback((tab) => dispatch({ type: "SWITCH_TAB", tab }), []);
  const navigate  = useCallback((page, props) => dispatch({ type: "NAVIGATE", page, props }), []);
  const goBack    = useCallback(() => dispatch({ type: "GO_BACK" }), []);
  const resetTab  = useCallback(() => dispatch({ type: "RESET_TAB" }), []);

  const stack       = state.stacks[state.tab] || [];
  const currentPage = stack[stack.length - 1];
  const canGoBack   = stack.length > 1;

  // Bouton Back Android
  useEffect(() => {
    const handler = (e) => {
      if (canGoBack) { e.preventDefault(); goBack(); }
    };
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, [canGoBack, goBack]);

  return (
    <NavContext.Provider value={{ tab: state.tab, currentPage, canGoBack, switchTab, navigate, goBack, resetTab }}>
      {children}
    </NavContext.Provider>
  );
}

export function useNavigation() {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error("useNavigation doit être dans NavProvider");
  return ctx;
}
