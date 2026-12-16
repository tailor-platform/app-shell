import { defineI18nLabels } from "@/hooks/i18n";

export const dataCardLabels = defineI18nLabels({
  en: {
    edit: "Edit",
    cancel: "Cancel",
    save: "Save",
    required: "This field is required.",
    noOptions: "No results.",
  },
  ja: {
    edit: "編集",
    cancel: "キャンセル",
    save: "保存",
    required: "この項目は必須です。",
    noOptions: "該当する項目がありません。",
  },
});

export const useDataCardT = dataCardLabels.useT;
