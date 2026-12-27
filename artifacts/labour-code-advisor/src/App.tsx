import { useEffect, useRef, type ReactNode } from 'react';
import { MotionConfig, motion } from 'framer-motion';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ClerkProvider, useSession } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { Route, Router as WouterRouter, Switch, useLocation } from 'wouter';
import { ErrorBoundary, type ErrorFallbackProps } from '@/components/error-boundary';
import { ContactDock, Footer } from '@/components/footer';
import { Header } from '@/components/header';
import About from '@/pages/about';
import Careers from '@/pages/careers';
import ToolPage from '@/pages/tool';
import ArticlePage from '@/pages/article';
import Contact from '@/pages/contact';
import EmployerOfRecord from '@/pages/employer-of-record';
import ForeignSubsidiaries from '@/pages/foreign-subsidiaries';
import Home from '@/pages/home';
import Insights from '@/pages/insights';
import NewLabourCodes from '@/pages/new-labour-codes';
import NotFound from '@/pages/not-found';
import PortalPage from '@/pages/portal';
import ClientWorkspace from '@/pages/client-workspace';
import BuyPage from '@/pages/buy';
import AgreementPage from '@/pages/agreement';
import OwnerWorkspace from '@/pages/owner-workspace';
import StaffWorkspace from '@/pages/staff-workspace';
import { PublishedCmsRoute } from '@/pages/cms-public-snapshot';
import { Redirects } from '@/components/redirects';
import { SiteTheme } from '@/components/site-theme';
import InvitationRedirect from '@/pages/invitation-redirect';
import Resources from '@/pages/resources';
import SignInPage from '@/pages/sign-in';
import { ForgotPasswordPage, ResetPasswordPage } from '@/pages/password';
import { SessionGuard } from '@/components/session-guard';
import InvitationSignUpPage from '@/pages/sign-up';
import ServicePage from '@/pages/service-detail';
import Services from '@/pages/services';

const queryClient = new QueryClient();
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY');
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: '#0f2a45',
    colorForeground: '#0f2a45',
    colorMutedForeground: '#5b6b7c',
    colorDanger: '#b42318',
    colorBackground: '#ffffff',
    colorInput: '#ffffff',
    colorInputForeground: '#0f2a45',
    colorNeutral: '#0f2a45',
    fontFamily: 'Inter, sans-serif',
    borderRadius: '12px',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-white rounded-2xl w-[420px] max-w-full overflow-hidden',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'font-display text-navy',
    headerSubtitle: 'text-body',
    socialButtonsBlockButtonText: 'hidden',
    formFieldLabel: 'text-navy font-semibold',
    footerActionLink: 'hidden',
    footerActionText: 'hidden',
    dividerText: 'text-soft',
    identityPreviewEditButton: 'text-rust',
    formFieldSuccessText: 'text-leaf',
    alertText: 'text-navy',
    logoBox: 'mb-4',
    logoImage: 'max-h-10',
    socialButtonsBlockButton: 'hidden',
    formButtonPrimary: 'bg-navy hover:bg-deep text-white',
    formFieldInput: 'border-line text-navy',
    footerAction: 'hidden',
    dividerLine: 'bg-line',
    alert: 'border-line',
    otpCodeFieldInput: 'border-line text-navy',
    formFieldRow: 'text-navy',
    main: 'text-navy',
  },
};

function ClerkApp() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: 'Welcome back',
            subtitle: 'Sign in to access your secure workspace',
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <SessionAudit />
      <SessionGuard />
      <Site />
    </ClerkProvider>
  );
}

function SessionAudit() {
  const { isLoaded, isSignedIn, session } = useSession();
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !session?.id) return;
    void fetch('/api/auth/session-audit', { method: 'POST', credentials: 'same-origin' })
      .then((response) => {
        if (!response.ok) throw new Error(`Session audit returned ${response.status}.`);
      })
      .catch((error: unknown) => console.error('The sign-in audit could not be recorded.', error));
  }, [isLoaded, isSignedIn, session?.id]);
  return null;
}

function stripBase(path: string) {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || '/'
    : path;
}

/** Scrolls to the top on a new page, or to the target when the link has a #hash. */
function useScrollOnNavigate() {
  const path = useRef(window.location.pathname);
  useEffect(() => {
    let timer = 0;
    const toHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (id) document.getElementById(id)?.scrollIntoView({ block: 'start' });
    };
    const onPush = () => {
      window.clearTimeout(timer);
      const changed = path.current !== window.location.pathname;
      path.current = window.location.pathname;
      if (window.location.hash) timer = window.setTimeout(toHash, 90);
      else if (changed || !window.location.search) window.scrollTo({ top: 0, behavior: 'instant' });
    };
    const onPop = () => { path.current = window.location.pathname; };
    timer = window.setTimeout(toHash, 150);
    window.addEventListener('pushState', onPush);
    window.addEventListener('popstate', onPop);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pushState', onPush);
      window.removeEventListener('popstate', onPop);
    };
  }, []);
}

function PageError({ resetError }: ErrorFallbackProps) {
  return (
    <section className="wrap flex min-h-[60dvh] flex-col items-start justify-center py-20">
      <h1 className="h2">This page did not load properly</h1>
      <p className="mt-3 text-[17px] text-body">Please try again. If it keeps happening, call or message us.</p>
      <button type="button" onClick={resetError} className="btn btn-navy mt-6">Try again</button>
    </section>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location} FallbackComponent={PageError}>{children}</ErrorBoundary>;
}

function Site() {
  const [location] = useLocation();
  useScrollOnNavigate();
  const authPage = location.startsWith('/sign-in') || location.startsWith('/sign-up') || location.startsWith('/portal') || location.startsWith('/agreement/') || location === '/forgot-password' || location === '/reset-password';
  return (
    <div className="min-h-[100dvh]">
      <SiteTheme publicPage={!authPage} />
      {!authPage && <Header />}
      <main id="main" tabIndex={-1} className="!outline-none">
        <RoutedErrorBoundary>
          <motion.div key={location} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
            <Redirects />
            <PublishedCmsRoute>
            <Switch>
              <Route path="/" component={Home} />
              <Route path="/sign-in/*?" component={SignInPage} />
              <Route path="/sign-up/*?" component={InvitationSignUpPage} />
              <Route path="/forgot-password" component={ForgotPasswordPage} />
              <Route path="/reset-password" component={ResetPasswordPage} />
              <Route path="/buy" component={BuyPage} />
              <Route path="/agreement/:token" component={AgreementPage} />
              <Route path="/services" component={Services} />
              <Route path="/services/:slug" component={ServicePage} />
              <Route path="/employer-of-record" component={EmployerOfRecord} />
              <Route path="/foreign-subsidiaries" component={ForeignSubsidiaries} />
              <Route path="/new-labour-codes" component={NewLabourCodes} />
              <Route path="/about" component={About} />
              <Route path="/contact" component={Contact} />
              <Route path="/insights" component={Insights} />
              <Route path="/insights/:slug" component={ArticlePage} />
              <Route path="/resources" component={Resources} />
              <Route path="/resources/:slug" component={ToolPage} />
              <Route path="/careers" component={Careers} />
              <Route path="/portal/admin" component={OwnerWorkspace} />
              <Route path="/portal/admin/leads" component={OwnerWorkspace} />
              <Route path="/portal/admin/agreements" component={OwnerWorkspace} />
              <Route path="/portal/admin/clients" component={OwnerWorkspace} />
              <Route path="/portal/admin/tickets" component={OwnerWorkspace} />
              <Route path="/portal/admin/tasks" component={OwnerWorkspace} />
              <Route path="/portal/admin/time" component={OwnerWorkspace} />
              <Route path="/portal/admin/cms/pages" component={OwnerWorkspace} />
              <Route path="/portal/admin/cms/pages/:id" component={OwnerWorkspace} />
              <Route path="/portal/admin/cms/menus" component={OwnerWorkspace} />
              <Route path="/portal/admin/cms/service-pages" component={OwnerWorkspace} />
              <Route path="/portal/admin/cms/insights" component={OwnerWorkspace} />
              <Route path="/portal/admin/cms/seo" component={OwnerWorkspace} />
              <Route path="/portal/admin/users" component={OwnerWorkspace} />
              <Route path="/portal/admin/email-templates" component={OwnerWorkspace} />
              <Route path="/portal/admin/appearance" component={OwnerWorkspace} />
              <Route path="/portal/admin/audit" component={OwnerWorkspace} />
              <Route path="/portal/staff" component={StaffWorkspace} />
              <Route path="/portal/staff/tasks" component={StaffWorkspace} />
              <Route path="/portal/staff/tickets" component={StaffWorkspace} />
              <Route path="/portal/staff/clients" component={StaffWorkspace} />
              <Route path="/portal/staff/time" component={StaffWorkspace} />
              <Route path="/portal/staff/requests" component={StaffWorkspace} />
              <Route path="/portal/staff/help" component={StaffWorkspace} />
              <Route path="/portal/client" component={ClientWorkspace} />
              <Route path="/portal/client/tickets" component={ClientWorkspace} />
              <Route path="/portal/client/tickets/:id" component={ClientWorkspace} />
              <Route path="/portal/client/documents" component={ClientWorkspace} />
              <Route path="/portal/client/users" component={ClientWorkspace} />
              <Route path="/portal/entry" component={InvitationRedirect} />
              <Route path="/portal/:role" component={PortalPage} />
              <Route component={NotFound} />
            </Switch>
            </PublishedCmsRoute>
          </motion.div>
        </RoutedErrorBoundary>
      </main>
      {!authPage && <Footer />}
      {!authPage && <ContactDock />}
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <WouterRouter base={basePath}>
          <ClerkApp />
        </WouterRouter>
      </MotionConfig>
    </QueryClientProvider>
  );
}

export default App;
