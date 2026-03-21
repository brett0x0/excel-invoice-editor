# Percy's Wage Slip Editor

**Final Release v1.0**

A secure, browser-based tool designed to edit the `wk_50.xlsx` wage slip template while maintaining formatting and mobile compatibility.

## Features

-   **Mobile Compatible**: Generates iOS-readable `.xlsx` files and handles iPhone safe areas correctly.
-   **Secure**: All processing happens 100% in your browser. No files are ever uploaded to a server.
-   **Preserves Formatting**: Keeps your original Excel styles, merged cells, and layouts intact.
-   **Template Aware**: Supports the current `wk_50.xlsx` layout and preserves the filename numbering pattern.

## Usage

1.  Open the [Live Application](https://brett0x0.github.io/excel-invoice-editor/).
2.  Drag and drop your current wage slip workbook (for example `wk_50.xlsx`).
3.  Edit the details (hours, rate, dates).
4.  Click **Save & Download**.
5.  Receive a correctly named file (for example `wk_51.xlsx`) ready for iPhone or desktop.

## Technical Details

-   **Framework**: React + Vite
-   **Excel Engine**: `xlsx-populate` (Browser Polyfills enabled)
-   **Styling**: TailwindCSS + mobile-first glass UI
-   **Deployment**: GitHub Pages (Automated CI/CD)

---
*Powered by Coffee* ☕
