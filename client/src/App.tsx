import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import Documentation from "@/pages/Documentation";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Agents from "./pages/Agents";
import AgentForm from "./pages/AgentForm";
import AgentTest from "./pages/AgentTest";
import Analytics from "@/pages/Analytics";
import BudgetAlerts from "@/pages/BudgetAlerts";
import AgentDashboard from "@/pages/AgentDashboard";
import KnowledgeBases from "./pages/KnowledgeBases";
import KnowledgeDocuments from "./pages/KnowledgeDocuments";
import KnowledgeBaseForm from "./pages/KnowledgeBaseForm";
import MCPServers from "./pages/MCPServers";
import A2AServers from "./pages/A2AServers";
import Credentials from "./pages/Credentials";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/agents" component={Agents} />
      <Route path="/agents/new" component={AgentForm} />
      <Route path="/agents/:id" component={AgentForm} />
      <Route path="/agents/test/:id" component={AgentTest} />
      <Route path="/agents/dashboard/:id" component={AgentDashboard} />
      <Route path="/knowledge" component={KnowledgeBases} />
      <Route path="/knowledge/:id/documents" component={KnowledgeDocuments} />
      <Route path="/knowledge/new" component={KnowledgeBaseForm} />
      <Route path="/knowledge/:id" component={KnowledgeBaseForm} />
      <Route path="/mcp" component={MCPServers} />
      <Route path="/a2a" component={A2AServers} />
      <Route path={"/analytics"} component={Analytics} />
        <Route path="/budget-alerts" component={BudgetAlerts} />
      <Route path="/docs" component={Documentation} />
      <Route path="/credentials" component={Credentials} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
