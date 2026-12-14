import js from "@eslint/js";
import globals from "globals";
import { defineConfig } from "eslint/config";

export default defineConfig([
  {
    ignores: ["node_modules/**", "assets/**"],
  },
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "script",
      globals: {
        ...globals.browser,
        API: "readonly",
        all_categories: "writable",
        all_companies: "writable",
        jobsContainer: "readonly",
        closeCustomerModal: "readonly",
        closeAddCustomerModal: "readonly",
        closeCvModal: "readonly",
        closeEmployeeModal: "readonly",
        closeAddEmployeeModal: "readonly",
        closeJobsModal: "readonly",
      },
    },
    rules: {
      ...js.configs.recommended.rules,
      "no-redeclare": "off",

      // Ignore existing code issues
      "no-empty": "off",
      "no-unused-vars": "off",
      "no-useless-assignment": "off",
    },
  },
]);