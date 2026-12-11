import { configureStore, type UnknownAction } from "@reduxjs/toolkit";
import { appApi } from "@/lib/services/api";

type ApiState = ReturnType<typeof appApi.reducer>;

// Avoid Redux's combineReducers shape probe (which calls Math.random() on each
// store creation and trips Next.js cacheComponents prerender validation).
const rootReducer = (
  state: { [appApi.reducerPath]: ApiState } | undefined,
  action: UnknownAction
) => {
  const prevApiState = state?.[appApi.reducerPath];
  const nextApiState = appApi.reducer(prevApiState, action);
  if (state && nextApiState === prevApiState) return state;
  return {
    [appApi.reducerPath]: nextApiState,
  };
};

export const makeStore = () =>
  configureStore({
    reducer: rootReducer,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(appApi.middleware),
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
