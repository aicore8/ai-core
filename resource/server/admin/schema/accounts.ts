import { spec } from "@aicore8/lib/shared";
import type { FileSpec, TabSpec } from "@aicore8/shared";
import { bool, text } from "./specs";

/** Money account types: their records file (`data/accounts.json`; `accounts` = the types at start, never deleted) and tab. */

export const accountsFile = (accounts: string[]): FileSpec => ({
  kind: "records",
  sync: "admin",
  labelPath: "label",
  locked: accounts,
  newRecord: { start: 0, allowNegative: false, debtLimit: 0 },
  sections: {
    label: text(48),
    start: spec.int(0, 100_000_000),
    allowNegative: bool,
    debtLimit: { ...spec.int(0, 1_000_000_000), optional: true },
  },
});

export const accountsTab: TabSpec = {
  id: "accounts",
  file: "accounts",
  icon: "wallet",
  label: "ADMIN_TAB_ACCOUNTS",
  desc: "ADMIN_TAB_ACCOUNTS_DESC",
  createLabel: "ADMIN_NEW_ACCOUNT",
  deleteLabel: "ADMIN_DELETE_ACCOUNT",
  cards: [
    {
      icon: "wallet",
      title: "ADMIN_C_ACCOUNT",
      fields: [
        {
          widget: "text",
          path: "label",
          label: "ADMIN_F_NAME",
          placeholder: "ADMIN_PH_ACCOUNT",
        },
        {
          widget: "number",
          path: "start",
          label: "ADMIN_F_START",
          hint: "ADMIN_H_START",
          min: 0,
          step: 100,
          unit: "$",
        },
        {
          widget: "switch",
          path: "allowNegative",
          label: "ADMIN_F_NEGATIVE",
          hint: "ADMIN_H_NEGATIVE",
        },
        {
          widget: "number",
          path: "debtLimit",
          label: "ADMIN_F_DEBT_LIMIT",
          hint: "ADMIN_H_DEBT_LIMIT",
          min: 0,
          step: 100,
          unit: "$",
          showIf: { path: "allowNegative", values: [true] },
        },
      ],
    },
  ],
};
