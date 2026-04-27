import { Bell } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useNotificationsStore, type Notification } from "@/stores/notifications";

const RTF = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

const RANGES: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 60 * 60 * 24 * 365],
  ["month", 60 * 60 * 24 * 30],
  ["week", 60 * 60 * 24 * 7],
  ["day", 60 * 60 * 24],
  ["hour", 60 * 60],
  ["minute", 60],
  ["second", 1],
];

function formatRelative(receivedAt: number): string {
  const diffSeconds = Math.round((receivedAt - Date.now()) / 1000);
  const abs = Math.abs(diffSeconds);
  for (const [unit, sec] of RANGES) {
    if (abs >= sec || unit === "second") {
      return RTF.format(Math.round(diffSeconds / sec), unit);
    }
  }
  return RTF.format(diffSeconds, "second");
}

interface ItemRowProps {
  item: Notification;
  onClick: () => void;
}

function ItemRow({ item, onClick }: ItemRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-start gap-3 rounded-md p-3 text-left transition-colors",
        "hover:bg-accent hover:text-accent-foreground",
        item.read ? "opacity-70" : "bg-muted/40",
      )}
    >
      <span
        className={cn(
          "mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full",
          item.read ? "bg-transparent" : "bg-primary",
        )}
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate text-sm font-medium">{item.title}</span>
          <span className="shrink-0 text-xs text-muted-foreground">
            {formatRelative(item.receivedAt)}
          </span>
        </span>
        {item.body && (
          <span className="mt-1 line-clamp-2 block text-xs text-muted-foreground">{item.body}</span>
        )}
      </span>
    </button>
  );
}

export function NotificationsDrawer() {
  const [open, setOpen] = useState(false);
  const items = useNotificationsStore((s) => s.items);
  const unreadCount = useNotificationsStore((s) => s.unreadCount);
  const markRead = useNotificationsStore((s) => s.markRead);
  const markAllRead = useNotificationsStore((s) => s.markAllRead);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Notifications" className="relative">
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -right-1 -top-1 h-4 min-w-[1rem] justify-center px-1 text-[10px]"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col gap-0 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Notifications</SheetTitle>
          <SheetDescription className="sr-only">Recent notifications.</SheetDescription>
        </SheetHeader>
        <div className="mt-4 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
          </span>
          <Button variant="ghost" size="sm" onClick={markAllRead} disabled={unreadCount === 0}>
            Mark all read
          </Button>
        </div>
        <div className="-mx-2 mt-2 flex-1 space-y-1 overflow-auto">
          {items.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
              No notifications yet.
            </div>
          ) : (
            items.map((item) => (
              <ItemRow key={item.id} item={item} onClick={() => markRead(item.id)} />
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default NotificationsDrawer;
