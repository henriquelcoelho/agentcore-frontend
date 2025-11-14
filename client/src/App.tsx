import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Agents from "./pages/Agents";
import AgentDetail from "./pages/AgentDetail";
import KnowledgeBases from "./pages/KnowledgeBases";
import KnowledgeBaseDetail from "./pages/KnowledgeBaseDetail";
import MCPServers from "./pages/MCPServers";
import A2AServers from "./pages/A2AServers";
import Credentials from "./pages/Credentials";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/agents" component={Agents} />
      <Route path="/agents/:id" component={AgentDetail} />
      <Route path="/knowledge" component={KnowledgeBases} />
      <Route path="/knowledge/:id" component={KnowledgeBaseDetail} />
      <Route path="/mcp" component={MCPServers} />
      <Route path="/a2a" component={A2AServers} />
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
