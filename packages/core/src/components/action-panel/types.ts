import type { ReactNode } from "react";

// ============================================================================
// ACTION ITEM
// ============================================================================

/**
 * A single action row in the ActionPanel (icon + label, triggered by onClick).
 * For navigation, call useNavigate() inside onClick (e.g. navigate("/path")).
 */
export interface ActionItem {
  /** Unique key for React */
  key: string;
  /** Visible label */
  label: string;
  /** Icon: any component or SVG; rendered in a fixed-size slot (e.g. 16px) */
  icon: ReactNode;
  /**
   * Called immediately, or after confirmation when `confirmation` is provided.
   * For confirmed actions, return the Promise: fulfillment closes the dialog;
   * throwing or rejecting keeps it open and displays Error.message (a localized fallback for other errors).
   * For navigation, use useNavigate() inside the callback.
   */
  onClick?: () => void | Promise<void>;
  /** Optional confirmation before executing onClick. Ignored when onClick is absent. */
  confirmation?: ConfirmationDialogOptions;
  /** Optional; disable the row */
  disabled?: boolean;
  /** When true, show loading indicator in the row and make it non-interactive */
  loading?: boolean;
  /**
   * Visual variant. Use "danger" for dangerous actions like delete.
   * "destructive" is a deprecated name for "danger".
   */
  variant?: "default" | "danger" | "destructive";
}

/** Options for a confirmation dialog. */
export interface ConfirmationDialogOptions {
  /** Question identifying the action and its target. */
  title: string;
  /** Consequences of confirming; use text or inline JSX, not form controls. */
  description: ReactNode;
  /** Confirm button label; defaults to the action's label. */
  confirmLabel?: string;
  /** Dismiss button label; defaults to localized "Cancel". */
  cancelLabel?: string;
}

// ============================================================================
// COMPONENT PROPS
// ============================================================================

/**
 * Props for the ActionPanel component.
 */
export interface ActionPanelProps {
  /** Card title */
  title: string;
  /** List of actions to render */
  actions: ActionItem[];
  /**
   * Content shown with consistent padding when actions is empty. Defaults to a localized "No actions available" message.
   * Strings use the default body text styling; other React nodes render unchanged.
   * Pass null to hide the empty content and its additional vertical spacing while keeping the card and title.
   */
  emptyContent?: ReactNode;
  /** Additional CSS classes for the card container */
  className?: string;
}
