'use client';

import { useState } from 'react';
import { Bell, Moon, Sun, AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from 'next-themes';
import { useRealtimeAlerts } from '@/hooks/useQueries';
import { formatDate } from '@/utils';

export function Navbar() {
  const { theme, setTheme } = useTheme();
  const { data: alerts = [], isLoading } = useRealtimeAlerts();
  const [isOpen, setIsOpen] = useState(false);

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-amber-500" />;
      default:
        return <Info className="h-4 w-4 text-blue-500" />;
    }
  };

  const hasUnread = alerts.length > 0;

  return (
    <div className="flex items-center justify-between border-b bg-background px-6 py-4 relative z-40">
      <div className="flex items-center gap-4 ml-auto">
        {/* Notifications */}
        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            onClick={() => setIsOpen(!isOpen)}
          >
            <Bell className="h-5 w-5" />
            {hasUnread && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-background animate-pulse" />
            )}
          </Button>

          {/* Dropdown Menu */}
          {isOpen && (
            <>
              {/* Click outside backdrop */}
              <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
              
              <div className="absolute right-0 mt-2 w-80 rounded-xl border bg-card p-4 shadow-xl z-50 text-card-foreground animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="flex items-center justify-between border-b pb-2 mb-3">
                  <h3 className="font-semibold text-sm">Recent System Alerts</h3>
                  {hasUnread && (
                    <span className="text-[10px] font-medium bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 px-2 py-0.5 rounded-full">
                      {alerts.length} New
                    </span>
                  )}
                </div>

                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {isLoading ? (
                    <div className="py-6 text-center text-xs text-muted-foreground">Loading alerts...</div>
                  ) : alerts.length === 0 ? (
                    <div className="py-6 text-center text-xs text-muted-foreground">No recent alerts.</div>
                  ) : (
                    alerts.map((alert: any) => (
                      <div key={alert.id} className="flex gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors text-left">
                        <div className="mt-0.5">{getSeverityIcon(alert.severity)}</div>
                        <div className="flex-1 space-y-0.5 min-w-0">
                          <p className="text-xs font-semibold truncate">{alert.title}</p>
                          <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                            {alert.message}
                          </p>
                          <span className="text-[9px] text-muted-foreground/80 block mt-1">
                            {alert.timestamp ? formatDate(alert.timestamp) : 'Just now'}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? (
            <Sun className="h-5 w-5" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
        </Button>
      </div>
    </div>
  );
}
