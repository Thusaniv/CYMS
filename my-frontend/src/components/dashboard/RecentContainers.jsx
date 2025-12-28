import { motion } from "framer-motion";
import { Badge } from "../ui/badge";
import { ArrowDownToLine, ArrowUpFromLine, Clock } from "lucide-react";
import { cn } from "../../lib/utils";

export function RecentContainers({ data = [] }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
      className="stat-card"
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Recent Activity</h3>
          <p className="text-sm text-muted-foreground">Today's container movements</p>
        </div>
        <Badge variant="secondary" className="text-xs">
          Live
          <span className="ml-1.5 w-1.5 h-1.5 bg-success rounded-full animate-pulse-soft" />
        </Badge>
      </div>

      <div className="space-y-3">
        {data.length === 0 ? (
          <div className="flex items-center justify-center h-32">
            <p className="text-muted-foreground">No recent activity</p>
          </div>
        ) : (
          data.map((container, index) => (
            <motion.div
              key={container.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.4 + index * 0.05 }}
              className={cn(
                "flex items-center justify-between p-3 rounded-lg border transition-colors",
                container.status === "overstayed"
                  ? "bg-destructive/5 border-destructive/20"
                  : "bg-muted/30 border-border/50 hover:bg-muted/50"
              )}
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  "p-2 rounded-lg",
                  container.type === "in"
                    ? "bg-success/10 text-success"
                    : "bg-primary/10 text-primary"
                )}>
                  {container.type === "in" ? (
                    <ArrowDownToLine className="w-4 h-4" />
                  ) : (
                    <ArrowUpFromLine className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{container.containerNo}</p>
                  <p className="text-xs text-muted-foreground">{container.customer}</p>
                </div>
              </div>
              <div className="text-right">
                <Badge
                  variant={container.status === "overstayed" ? "destructive" : "secondary"}
                  className="text-xs"
                >
                  {container.size}
                </Badge>
                <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  {container.time}
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </motion.div>
  );
}
