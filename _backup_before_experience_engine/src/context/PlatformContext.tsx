import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { AuthSessionUser, CategoryItem, PackagePlan, PlatformSettings } from '../types';
import { api, getAdminToken, getCustomerToken, setAdminToken, setCustomerToken } from '../services/apiClient';
import { testConnection } from '../services/firebaseClient';

interface PlatformContextValue {
  categories: CategoryItem[];
  packages: PackagePlan[];
  settings: PlatformSettings | null;
  bootstrapLoading: boolean;
  refreshBootstrap: () => Promise<void>;
  customerUser: AuthSessionUser | null;
  adminUser: AuthSessionUser | null;
  setCustomerSession: (token: string | null, user: AuthSessionUser | null) => void;
  setAdminSession: (token: string | null, user: AuthSessionUser | null) => void;
  logoutCustomer: () => void;
  logoutAdmin: () => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export function PlatformProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [packages, setPackages] = useState<PackagePlan[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [bootstrapLoading, setBootstrapLoading] = useState(true);
  const [customerUser, setCustomerUser] = useState<AuthSessionUser | null>(null);
  const [adminUser, setAdminUser] = useState<AuthSessionUser | null>(null);

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await api.getBootstrap();
      setCategories(res.categories || []);
      setPackages(res.packages || []);
      setSettings(res.settings || null);
    } catch (err) {
      console.warn('Bootstrap load issue:', err);
    } finally {
      setBootstrapLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
    // Run Firestore connection validation quietly as required for Firebase SDK wiring
    testConnection().catch(() => {});

    // Hydrate customer session if token present
    if (getCustomerToken()) {
      api
        .getCustomerDashboard()
        .then((res) => setCustomerUser(res.user))
        .catch(() => {
          setCustomerToken(null);
          setCustomerUser(null);
        });
    }

    // Hydrate admin session if token present
    if (getAdminToken()) {
      api
        .getAdminOverview()
        .then((res) => setAdminUser(res.user))
        .catch(() => {
          setAdminToken(null);
          setAdminUser(null);
        });
    }
  }, [refreshBootstrap]);

  const setCustomerSession = useCallback((token: string | null, user: AuthSessionUser | null) => {
    setCustomerToken(token);
    setCustomerUser(user);
  }, []);

  const setAdminSession = useCallback((token: string | null, user: AuthSessionUser | null) => {
    setAdminToken(token);
    setAdminUser(user);
  }, []);

  const logoutCustomer = useCallback(() => {
    setCustomerToken(null);
    setCustomerUser(null);
  }, []);

  const logoutAdmin = useCallback(() => {
    setAdminToken(null);
    setAdminUser(null);
  }, []);

  return (
    <PlatformContext.Provider
      value={{
        categories,
        packages,
        settings,
        bootstrapLoading,
        refreshBootstrap,
        customerUser,
        adminUser,
        setCustomerSession,
        setAdminSession,
        logoutCustomer,
        logoutAdmin,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error('usePlatform must be used within PlatformProvider');
  }
  return ctx;
}
