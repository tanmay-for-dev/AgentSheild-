import React, { useCallback, useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { DashboardPage } from './pages/DashboardPage';
import { AccountDashboard } from './pages/AccountDashboard';
import { AboutPage } from './pages/AboutPage';
import { DocsPage } from './pages/DocsPage';
import {
  DashboardTab,
  DocSlug,
  RoutePath,
  SessionActivityLog,
} from './types/security';
import { sessionSecurityStore } from './services/sessionSecurityStore';
import { getDocItem, isValidDocSlug } from './data/docsNavigation';

function parseLocationFromPath(pathname: string): {
  route: RoutePath;
  docSlug: DocSlug;
  dashboardTab: DashboardTab;
} {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/how-it-works') {
    return {
      route: '/how-it-works',
      docSlug: 'quickstart',
      dashboardTab: 'overview',
    };
  }
  if (normalized === '/playground') {
    return {
      route: '/playground',
      docSlug: 'quickstart',
      dashboardTab: 'overview',
    };
  }
  if (normalized === '/dashboard' || normalized === '/dashboard/overview') {
    return {
      route: '/dashboard',
      docSlug: 'quickstart',
      dashboardTab: 'overview',
    };
  }
  if (normalized === '/dashboard/logs') {
    return {
      route: '/dashboard',
      docSlug: 'quickstart',
      dashboardTab: 'logs',
    };
  }
  if (normalized === '/dashboard/agent') {
    return {
      route: '/dashboard',
      docSlug: 'quickstart',
      dashboardTab: 'agent',
    };
  }
  if (normalized === '/about') {
    return {
      route: '/about',
      docSlug: 'quickstart',
      dashboardTab: 'overview',
    };
  }
  if (normalized === '/docs') {
    return {
      route: '/docs',
      docSlug: 'quickstart',
      dashboardTab: 'overview',
    };
  }
  if (normalized.startsWith('/docs/')) {
    const rawSlug = normalized.slice('/docs/'.length);
    return {
      route: '/docs',
      docSlug: isValidDocSlug(rawSlug) ? rawSlug : 'quickstart',
      dashboardTab: 'overview',
    };
  }
  return { route: '/', docSlug: 'quickstart', dashboardTab: 'overview' };
}

const PAGE_TITLES: Record<Exclude<RoutePath, '/docs'>, string> = {
  '/': 'FlowerRoot — Security for AI Agents',
  '/how-it-works': 'FlowerRoot — How It Works',
  '/playground': 'FlowerRoot — Security Playground',
  '/dashboard': 'FlowerRoot — Security Dashboard',
  '/about': 'FlowerRoot — About Project',
};

export default function App() {
  const [demoDashboard, setDemoDashboard] = useState(false);
  const [{ route, docSlug, dashboardTab }, setLocationState] = useState<{
    route: RoutePath;
    docSlug: DocSlug;
    dashboardTab: DashboardTab;
  }>(() => parseLocationFromPath(window.location.pathname));

  const [sessionLogs, setSessionLogs] = useState<SessionActivityLog[]>(() =>
    sessionSecurityStore.loadLogs()
  );

  useEffect(() => {
    if (route === '/docs') {
      const article = getDocItem(docSlug);
      document.title = `FlowerRoot Docs — ${article.title}`;
    } else {
      document.title = PAGE_TITLES[route];
    }
  }, [route, docSlug]);

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '');
    if (hash) {
      window.setTimeout(() => {
        const target = document.getElementById(hash);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    }
  }, [route, docSlug]);

  useEffect(() => {
    const onPopState = () => {
      setLocationState(parseLocationFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback(
    (nextRoute: RoutePath, hash?: string, nextDocSlug?: DocSlug) => {
      const targetSlug = nextDocSlug ?? 'quickstart';
      const basePath =
        nextRoute === '/docs' ? `/docs/${targetSlug}` : nextRoute;
      const url = hash ? `${basePath}#${hash}` : basePath;

      if (window.location.pathname + window.location.hash !== url) {
        window.history.pushState({}, '', url);
      }

      setLocationState({
        route: nextRoute,
        docSlug: targetSlug,
        dashboardTab: 'overview',
      });

      if (hash) {
        window.setTimeout(() => {
          const target = document.getElementById(hash);
          if (target) {
            target.scrollIntoView({ behavior: 'smooth' });
          }
        }, 60);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  const handleSelectDashboardTab = useCallback((nextTab: DashboardTab) => {
    const targetPath =
      nextTab === 'overview' ? '/dashboard' : `/dashboard/${nextTab}`;

    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }

    setLocationState({
      route: '/dashboard',
      docSlug: 'quickstart',
      dashboardTab: nextTab,
    });
  }, []);

  const handleRecordSessionLogs = useCallback(
    (newLogs: SessionActivityLog[]) => {
      if (newLogs.length === 0) return;
      const updated = sessionSecurityStore.appendLogs(newLogs);
      setSessionLogs(updated);
    },
    []
  );

  const handleClearSessionLogs = useCallback(() => {
    const cleared = sessionSecurityStore.clearLogs();
    setSessionLogs(cleared);
  }, []);

  if (route === '/dashboard') {
    if (!demoDashboard) return <AccountDashboard onHome={() => navigate('/')} onDemo={() => setDemoDashboard(true)} />;
    return (
      <><button className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#005D42] px-4 py-3 text-white shadow-lg" onClick={() => setDemoDashboard(false)}>Back to my workspace</button>
      <DashboardPage
        logs={sessionLogs}
        activeTab={dashboardTab}
        onSelectTab={handleSelectDashboardTab}
        onClearSession={handleClearSessionLogs}
        onNavigate={navigate}
      />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-zinc-900">
      <Navbar activeRoute={route} onNavigate={navigate} />

      <main className="flex-1">
        {route === '/' && <HomePage onNavigate={navigate} />}

        {route === '/how-it-works' && (
          <HowItWorksPage onNavigate={navigate} />
        )}

        {route === '/playground' && (
          <PlaygroundPage
            onRecordSessionLogs={handleRecordSessionLogs}
            onNavigate={navigate}
          />
        )}

        {route === '/about' && (
          <AboutPage onNavigate={navigate} />
        )}

        {route === '/docs' && (
          <DocsPage activeSlug={docSlug} onNavigate={navigate} />
        )}
      </main>

      <Footer
        onNavigate={navigate}
        showCta={route === '/'}
      />
    </div>
  );
}
