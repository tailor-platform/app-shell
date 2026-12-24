import { defineI18nLabels } from "@/hooks/i18n";

export const useT = defineI18nLabels({
  en: {
    notifications: "Notifications",
    notificationsUnread: (props: { count: number }) => `Notifications, ${props.count} unread`,
    unread: "Unread",
    markAllRead: "Mark all as read",
    viewAll: "View all notifications",
    empty: "No notifications",
    loading: "Loading notifications",
    loadFailed: "Couldn't load notifications.",
    refreshFailed: "Couldn't refresh notifications. Showing previously loaded items.",
    retry: "Retry",
    markReadFailed: "Couldn't mark the notification as read.",
    markAllReadFailed: "Couldn't mark all notifications as read.",
  },
  ja: {
    notifications: "通知",
    notificationsUnread: (props: { count: number }) => `通知、未読${props.count}件`,
    unread: "未読",
    markAllRead: "すべて既読にする",
    viewAll: "すべての通知を見る",
    empty: "通知はありません",
    loading: "通知を読み込み中",
    loadFailed: "通知を読み込めませんでした。",
    refreshFailed: "通知を更新できませんでした。前回取得した通知を表示しています。",
    retry: "再試行",
    markReadFailed: "通知を既読にできませんでした。",
    markAllReadFailed: "すべての通知を既読にできませんでした。",
  },
}).useT;
