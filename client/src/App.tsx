import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Report from "./pages/Report";
import Screenshot from "./pages/Screenshot";
import { Redirect } from "wouter";
import Admin from "./pages/Admin";
import SharePage from "./pages/SharePage";
import Dashboard from "./pages/Dashboard";
import DashboardAnalyses from "./pages/DashboardAnalyses";
import DashboardHistory from "./pages/DashboardHistory";
import DashboardFavorites from "./pages/DashboardFavorites";
import DashboardSettings from './pages/DashboardSettings';
import DashboardRadar from './pages/DashboardRadar';
import QueueMonitor from './pages/admin/QueueMonitor';


function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/report/:ca" component={Report} />
      <Route path="/share/:contractAddress" component={SharePage} />
      <Route path="/history">{() => <Redirect to="/dashboard/history" />}</Route>
      <Route path="/favorites">{() => <Redirect to="/dashboard/favorites" />}</Route>
      <Route path="/screenshot/:ca" component={Screenshot} />
      <Route path="/admin" component={Admin} />
      <Route path="/admin/:page" component={Admin} />
      <Route path="/admin/queue-monitor" component={QueueMonitor} />
      
      {/* Dashboard routes */}
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/dashboard/analyses" component={DashboardAnalyses} />
      <Route path="/dashboard/history" component={DashboardHistory} />
      <Route path="/dashboard/favorites" component={DashboardFavorites} />
      <Route path="/dashboard/radar" component={DashboardRadar} />
      <Route path="/dashboard/settings" component={DashboardSettings} />

      <Route path="/404" component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="dark"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
