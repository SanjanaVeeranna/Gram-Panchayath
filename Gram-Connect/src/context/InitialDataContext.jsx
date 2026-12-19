import { createContext, useContext } from 'react';

// Data fetched on the server before rendering (e.g. { complaints, lang }).
const InitialDataContext = createContext({});

export const InitialDataProvider = InitialDataContext.Provider;
export const useInitialData = () => useContext(InitialDataContext) || {};
