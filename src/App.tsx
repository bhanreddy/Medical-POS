import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Provider, useSelector, useDispatch } from 'react-redux';
import { store, type RootState } from './state/store';
import { HydrationService } from './state/hydration';
import { AuthService } from './services/authService';
import { uiSlice } from './state/slices';
import { ErrorBoundary } from './utils/errorBoundary';

import { NAV_ITEMS } from './config/navigation';

import { AppShell } from './components/layout/AppShell';
import { Button } from './components/ui/Button';
import { Input } from './components/ui/Input';
import { Badge } from './components/ui/Badge';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { BillingScreen } from './components/Billing/BillingScreen';
import { InventoryScreen } from './components/Inventory/InventoryScreen';
import { ExpiryAlertsScreen } from './components/Inventory/ExpiryAlertsScreen';
import { PurchaseScreen } from './components/Purchase/PurchaseScreen';
import { ExpenseScreen } from './components/Expenses/ExpenseScreen';

import { ReportsScreen } from './components/Reports/ReportsScreen';
import { SettingsScreen } from './components/Settings/SettingsScreen';
import { Dashboard } from './components/Dashboard/Dashboard';

/**
 * ENTERPRISE LOGIN SCREEN
 */
function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'ONLINE' | 'OFFLINE'>('ONLINE');
  const [error, setError] = useState('');

  const dispatch = useDispatch();
  const { isLoading } = useSelector((state: RootState) => state.ui);

  const handleLogin = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    dispatch(uiSlice.actions.setLoading(true));

    try {
      if (mode === 'ONLINE') {
        await AuthService.loginOnline(username, password);
      } else {
        await AuthService.loginOffline(username, password);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication Failed');
    } finally {
      dispatch(uiSlice.actions.setLoading(false));
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6 select-none font-sans">
      <div className="w-full max-w-md bg-surface border border-border rounded-xl shadow-2xl p-8 animate-slideIn">
        <div className="mb-8">
          <Badge variant="primary">Terminal 01</Badge>
          <h2 className="text-3xl font-black text-foreground-strong mt-2 tracking-tighter uppercase italic">MedPOS Pro</h2>
          <p className="text-muted text-sm font-medium mt-1">Authorized access only. Terminal secured.</p>
        </div>

        <div className="flex gap-2 p-1 bg-surface-elevated rounded-lg mb-8">
          <button
            onClick={() => setMode('ONLINE')}
            className={`flex-1 py-2 text-xs font-black uppercase tracking-widest rounded-md transition-all ${mode === 'ONLINE' ? 'bg-primary text-on-primary shadow-lg' : 'text-muted hover:text-foreground'}`}
          >
            Online
          </button>
          <button
            onClick={() => setMode('OFFLINE')}
            className={`flex-1 py-2 text-xs font-black uppercase tracking-widest rounded-md transition-all ${mode === 'OFFLINE' ? 'bg-primary text-on-primary shadow-lg' : 'text-muted hover:text-foreground'}`}
          >
            Offline
          </button>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <Input
            label="Operator ID"
            placeholder="Enter username..."
            value={username}
            onChange={e => setUsername(e.target.value)}
            autoFocus
            required
            autoComplete="username"
          />
          <Input
            label="Access Pin"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            error={error}
          />

          <Button
            type="submit"
            className="w-full h-14"
            isLoading={isLoading}
          >
            LOGIN AUTHORIZED
          </Button>
        </form>

        <div className="mt-8 pt-8 border-t border-border text-center">
          <p className="text-[10px] text-muted font-bold uppercase tracking-[0.2em]">Debug Credentials</p>
          <p className="text-sm text-muted mt-1 tabular-nums">admin / admin123</p>
        </div>
      </div>
    </div>
  );
}

const NotFoundScreen = ({ path }: { path: string }) => {
  return (
    <div className="h-full flex flex-col gap-4 animate-slideIn select-none">
      <h2 className="text-billing-total font-black text-foreground-strong tracking-tighter uppercase italic leading-none">Not Found</h2>
      <p className="text-muted text-sm font-black uppercase tracking-widest">No screen is wired for: {path}</p>
    </div>
  );
};



/**
 * MAIN APP CONTAINER
 */
function MainApp() {
  const [pathname, setPathname] = useState(() => window.location.pathname || '/');

  const activeItem = useMemo(() => NAV_ITEMS.find(item => item.path === pathname) ?? null, [pathname]);
  const activeNavId = activeItem?.id;

  useEffect(() => {
    HydrationService.hydrateAll();
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (pathname !== '/') return;
    const dashboardItem = NAV_ITEMS.find(item => item.id === 'dashboard');
    if (!dashboardItem) return;
    window.history.replaceState({}, '', dashboardItem.path);
    setPathname(dashboardItem.path);
  }, [pathname]);

  const navigateById = useCallback((id: string, options?: { replace?: boolean }) => {
    const item = NAV_ITEMS.find(navItem => navItem.id === id);
    if (!item) {
      throw new Error(`Unknown navigation id: ${id}`);
    }

    if (options?.replace) {
      window.history.replaceState({}, '', item.path);
    } else {
      window.history.pushState({}, '', item.path);
    }

    setPathname(item.path);
  }, []);

  // GLOBAL KEYBOARD NAVIGATION
  const keyboardShortcuts = useMemo(() => {
    const shortcuts: Record<string, () => void> = {};
    for (const item of NAV_ITEMS) {
      shortcuts[item.key] = () => {
        // CONTEXT OVERRIDE: Inventory F6
        if (pathname === '/inventory' && item.key === 'F6') {
          return; // Allow local InventoryScreen handler to take over
        }
        navigateById(item.id);
      };
    }
    shortcuts['Escape'] = () => navigateById('dashboard');
    shortcuts['Ctrl+K'] = () => console.log('OPEN COMMAND PALETTE');
    return shortcuts;
  }, [navigateById, pathname]);

  useKeyboardShortcuts(keyboardShortcuts);

  const renderScreen = () => {
    switch (activeNavId) {
      case 'dashboard': return <Dashboard onNavigateById={navigateById} />;
      case 'billing': return <BillingScreen />;
      case 'inventory': return <InventoryScreen />;
      case 'purchase': return <PurchaseScreen />;
      case 'expense': return <ExpenseScreen />;

      case 'reports': return <ReportsScreen />;
      case 'expiry_alerts': return <ExpiryAlertsScreen />;
      case 'settings': return <SettingsScreen />;
      default: return <NotFoundScreen path={pathname} />;
    }
  };

  return (
    <AppShell activeNavId={activeNavId} onNavigate={navigateById}>
      {renderScreen()}
    </AppShell>
  );
}

function Root() {
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);
  const [isRestoring, setIsRestoring] = useState(true);

  useEffect(() => {
    const init = async () => {
      await AuthService.restoreSession();
      setIsRestoring(false);
    };
    init();
  }, []);

  if (isRestoring) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-muted font-black uppercase tracking-widest text-xs">Decrypting Terminal Data...</p>
      </div>
    );
  }

  return isAuthenticated ? <MainApp /> : <LoginScreen />;
}

function App() {
  return (
    <Provider store={store}>
      <ErrorBoundary>
        <Root />
      </ErrorBoundary>
    </Provider>
  )
}

export default App;
