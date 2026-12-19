import { LanguageProvider } from './context/LanguageContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { InitialDataProvider } from './context/InitialDataContext.jsx';

/** Same provider tree on the server and in the browser (required for hydration). */
export default function Providers({ initialData, children }) {
  return (
    <InitialDataProvider value={initialData}>
      <LanguageProvider initialLang={initialData?.lang}>
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </LanguageProvider>
    </InitialDataProvider>
  );
}
