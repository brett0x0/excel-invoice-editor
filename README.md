# Percy's Wage Slip Editor

Browser-based editor for Percy wage slip XLSX files.

## Live

- [https://brett0x0.github.io/excel-invoice-editor/](https://brett0x0.github.io/excel-invoice-editor/)

## What It Does

- Opens an existing `.xlsx` wage slip in the browser
- Prefills invoice and period dates for the next slip
- Preserves the workbook layout and formatting as closely as possible
- Downloads the updated file with the next `wk_<number>.xlsx` name

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```
