import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface BudgetAlert {
  id: number;
  agentId: number;
  limitUsd: number;
  period: string;
  notifyOwner: boolean;
  pauseAgent: boolean;
}

interface AlertTrigger {
  id: number;
  budgetAlertId: number;
  currentSpend: number;
  triggeredAt: Date;
}

/**
 * Hook for real-time budget alert notifications
 * Polls for new alerts every 30 seconds
 */
export function useBudgetAlerts() {
  const [lastCheck, setLastCheck] = useState<Date>(new Date());
  const [shownAlerts, setShownAlerts] = useState<Set<number>>(new Set());

  // Mutation to check for triggered alerts
  const checkAlertsMutation = trpc.budget.checkAlerts.useMutation();

  // Poll for alerts every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      checkAlertsMutation.mutate();
    }, 30000); // 30 seconds

    // Check immediately on mount
    checkAlertsMutation.mutate();

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const data = checkAlertsMutation.data;
    if (!data || !data.alerts || data.alerts.length === 0) return;

    // Show toast notifications for new triggers
    data.alerts.forEach((alert: any) => {
      const alertKey = `${alert.alertId}-${alert.actualCost}`;
      if (shownAlerts.has(alertKey as any)) return;

      toast.error(
        `⚠️ ${alert.alertName}`,
        {
          description: `Gasto: $${alert.actualCost.toFixed(4)} (limite: $${alert.threshold.toFixed(4)})`,
          duration: 10000,
          action: {
            label: "Ver Detalhes",
            onClick: () => {
              window.location.href = "/budget-alerts";
            },
          },
        }
      );

      // Mark as shown
      setShownAlerts((prev) => new Set(prev).add(alertKey as any));
    });
  }, [checkAlertsMutation.data, shownAlerts]);

  return {
    activeAlerts: checkAlertsMutation.data?.alerts || [],
    alertCount: checkAlertsMutation.data?.alerts?.length || 0,
    isChecking: checkAlertsMutation.isPending,
  };
}
