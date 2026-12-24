import * as React from "react";

import { Button } from "../button";
import { useDataCardT } from "./i18n";
import type { DataCardActionsProps } from "./types";

interface DataCardContextValue {
  /** The form around the fields, which Save submits. */
  formId: string;
  editing: boolean;
  locked: boolean;
  hasEditableFields: boolean;
  canSave: boolean;
  startEditing: () => void;
  cancel: () => void;
}

export const DataCardContext = React.createContext<DataCardContextValue | null>(null);

/**
 * The standard buttons of a card that saves itself, for `DataCard`'s
 * `actions`: Edit when a field can be edited, then Cancel and Save while
 * editing. Save needs the hook's `onSave`; without it only Cancel is shown.
 *
 * Edit moves focus to the first editor; Cancel, Escape and a successful save
 * return it to Edit.
 *
 * @example
 * ```tsx
 * <DataCard
 *   value={details}
 *   title="Order details"
 *   actions={<DataCard.Actions editable={!shipping.isEditing} />}
 * />
 * ```
 */
export function DataCardActions({ editable = true, savable = true }: DataCardActionsProps) {
  const t = useDataCardT();
  const card = React.useContext(DataCardContext);
  if (!card) throw new Error("DataCard.Actions must be used within the actions of a DataCard");

  if (card.editing) {
    return (
      <>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={card.locked}
          onClick={card.cancel}
        >
          {t("cancel")}
        </Button>
        {card.canSave && (
          <Button
            type="submit"
            form={card.formId}
            size="sm"
            disabled={card.locked || !savable}
            data-slot="data-card-save"
          >
            {t("save")}
          </Button>
        )}
      </>
    );
  }

  if (!card.hasEditableFields) return null;

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={!editable}
      onClick={card.startEditing}
      data-slot="data-card-edit"
    >
      {t("edit")}
    </Button>
  );
}
