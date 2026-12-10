import { toast } from "sonner";

export async function enableDesktopNotifications(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    toast.info("Desktop notifications are unavailable in this browser.");
    return "unsupported";
  }

  try {
    const permission = Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();

    if (permission === "granted") {
      toast.success("Desktop notifications enabled.");
    } else if (permission === "denied") {
      toast.error("Desktop notifications are blocked in your browser settings.");
    } else {
      toast.info("Desktop notification permission was dismissed.");
    }
    return permission;
  } catch {
    toast.error("Could not enable desktop notifications.");
    return Notification.permission;
  }
}
