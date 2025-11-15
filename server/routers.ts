import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { agentsRouter } from "./routers/agents";
import { credentialsRouter } from "./routers/credentials";
import { knowledgeRouter } from "./routers/knowledge";
import { mcpRouter } from "./routers/mcp";
import { a2aRouter } from "./routers/a2a";
import { analyticsRouter } from "./routers/analytics";
import { budgetRouter } from "./routers/budget";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // AgentCore routers
  agents: agentsRouter,
  credentials: credentialsRouter,
  knowledge: knowledgeRouter,
  mcp: mcpRouter,
  a2a: a2aRouter,
  analytics: analyticsRouter,
  budget: budgetRouter,
});

export type AppRouter = typeof appRouter;
