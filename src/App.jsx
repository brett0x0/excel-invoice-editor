import { AnimatePresence, motion as Motion, MotionConfig } from 'framer-motion';
import { Coffee, FileText } from 'lucide-react';
import { useState } from 'react';
import { FileUpload } from './components/FileUpload';
import { InvoiceForm } from './components/InvoiceForm';

let xlsxPopulatePromise;

const LEGACY_TEMPLATE = 'legacy';
const WEEKLY_TEMPLATE = 'weekly';

const loadXlsxPopulate = async () => {
  if (!xlsxPopulatePromise) {
    xlsxPopulatePromise = import('xlsx-populate/browser/xlsx-populate');
  }

  const module = await xlsxPopulatePromise;
  return module.default ?? module;
};

const padDatePart = (value) => String(value).padStart(2, '0');
const formatDateParts = (year, month, day) => `${year}-${padDatePart(month)}-${padDatePart(day)}`;
const isValidDate = (value) => value instanceof Date && !Number.isNaN(value.getTime());
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const parseInputDate = (value) => {
  const match = String(value).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), 12, 0, 0));
  return isValidDate(date) ? date : null;
};

const getLocalDateString = (date = new Date()) => (
  formatDateParts(date.getFullYear(), date.getMonth() + 1, date.getDate())
);

const addDaysToDateString = (value, days) => {
  const date = parseInputDate(value);
  if (!date) return '';

  date.setUTCDate(date.getUTCDate() + days);
  return formatDateParts(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
};

const getDefaultDates = () => {
  const start = getLocalDateString();
  return {
    invoiceDate: start,
    periodStart: start,
    periodEnd: addDaysToDateString(start, 4),
  };
};

const toExcelSerial = (value) => {
  const date = parseInputDate(value);
  if (!date) return null;

  return Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / MS_PER_DAY) + 25569);
};

const formatDateForSheetText = (value) => {
  const date = parseInputDate(value);
  if (!date) return '';

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
};

const formatDateForDescription = (value) => {
  const date = parseInputDate(value);
  if (!date) return '';

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
};

const parseNumericInput = (value) => {
  const parsed = Number.parseFloat(String(value).trim());
  return Number.isFinite(parsed) ? parsed : null;
};

const formatNumberForLine = (value) => {
  if (!Number.isFinite(value)) return '';
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, '');
};

const getWorkbookFileName = (invoiceNumber, originalName) => {
  const cleanInvoiceNumber = String(invoiceNumber).trim();
  const extensionMatch = originalName?.match(/(\.[^.]+)$/);
  const extension = extensionMatch ? extensionMatch[1] : '.xlsx';
  const wkMatch = originalName?.match(/^wk_\d+(\.[^.]+)?$/i);

  if (wkMatch) {
    return `wk_${cleanInvoiceNumber}${extension}`;
  }

  return `wk_${cleanInvoiceNumber}.xlsx`;
};

const setSharedStringCounts = (workbook) => {
  const sharedStringsNode = workbook?._sharedStrings?._node;
  const strings = workbook?._sharedStrings?._stringArray;
  if (!sharedStringsNode?.attributes || !Array.isArray(strings)) return;

  sharedStringsNode.attributes.count = strings.length;
  sharedStringsNode.attributes.uniqueCount = strings.length;
};

const ensureWorksheetDimension = (worksheet, ref) => {
  const root = worksheet?._node;
  if (!root?.children || !ref) return;

  const existing = root.children.find((child) => child?.name === 'dimension');
  if (existing) {
    existing.attributes = { ...(existing.attributes || {}), ref };
    return;
  }

  const dimensionNode = {
    name: 'dimension',
    attributes: { ref },
    children: [],
  };

  const sheetPrIndex = root.children.findIndex((child) => child?.name === 'sheetPr');
  root.children.splice(sheetPrIndex >= 0 ? sheetPrIndex + 1 : 0, 0, dimensionNode);
};

const syncWeeklyTableMetadata = async (workbook, headerValue) => {
  const tableFile = workbook?._zip?.file('xl/tables/table1.xml');
  if (!tableFile || !headerValue) return;

  const currentXml = await tableFile.async('string');
  const escapedHeader = headerValue
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const nextXml = currentXml.replace(
    /(<tableColumn[^>]*id="1"[^>]*name=")([^"]*)(")/,
    `$1${escapedHeader}$3`
  );

  workbook._zip.file('xl/tables/table1.xml', nextXml);
};

const prepareWorkbookForDownload = async (workbook, formData) => {
  setSharedStringCounts(workbook);

  const worksheet = workbook?.sheet?.(0);
  if (!worksheet) return;

  if (formData.template === WEEKLY_TEMPLATE) {
    ensureWorksheetDimension(worksheet, 'B1:U20');
    await syncWeeklyTableMetadata(workbook, worksheet.cell('B15').value());
  }
};

const detectTemplate = (worksheet) => {
  const invoiceLabel = String(worksheet.cell('B1').value() ?? '');
  const hoursLabel = String(worksheet.cell('B16').value() ?? '');

  if (/Invoice:\s*\d+/i.test(invoiceLabel) && /hours@\s*£?/i.test(hoursLabel)) {
    return WEEKLY_TEMPLATE;
  }

  return LEGACY_TEMPLATE;
};

const readWeeklyTemplate = (worksheet) => {
  const defaults = getDefaultDates();
  const invoiceMatch = String(worksheet.cell('B1').value() ?? '').match(/(\d+)/);
  const hoursRateMatch = String(worksheet.cell('B16').value() ?? '').match(/([\d.]+)\s*hours@\s*£?\s*([\d.]+)/i);

  return {
    template: WEEKLY_TEMPLATE,
    invoiceNumber: invoiceMatch ? String(Number.parseInt(invoiceMatch[1], 10) + 1) : '1',
    invoiceDate: defaults.invoiceDate,
    periodStart: defaults.periodStart,
    periodEnd: defaults.periodEnd,
    hours: hoursRateMatch?.[1] ?? '',
    rate: hoursRateMatch?.[2] ?? '',
  };
};

const readLegacyTemplate = (worksheet) => {
  const defaults = getDefaultDates();
  const getValue = (cellAddress) => {
    const value = worksheet.cell(cellAddress).value();
    return value === undefined || value === null ? '' : value;
  };

  const invoiceNumber = Number.parseInt(getValue('E1'), 10) || 0;

  return {
    template: LEGACY_TEMPLATE,
    invoiceNumber: String(invoiceNumber + 1),
    invoiceDate: defaults.invoiceDate,
    periodStart: defaults.periodStart,
    periodEnd: defaults.periodEnd,
    hours: String(getValue('C15') ?? ''),
    rate: String(getValue('D15') ?? ''),
  };
};

const validateFormData = (formData) => {
  const invoiceNumber = Number.parseInt(String(formData.invoiceNumber).trim(), 10);
  if (!Number.isInteger(invoiceNumber) || invoiceNumber <= 0) {
    return 'Invoice number must be a whole number greater than 0.';
  }

  const invoiceDate = parseInputDate(formData.invoiceDate);
  const periodStart = parseInputDate(formData.periodStart);
  const periodEnd = parseInputDate(formData.periodEnd);

  if (!invoiceDate || !periodStart || !periodEnd) {
    return 'Enter valid invoice and period dates before saving.';
  }

  if (periodStart.getTime() > periodEnd.getTime()) {
    return 'Period start must be on or before period end.';
  }

  const hours = parseNumericInput(formData.hours);
  if (hours === null || hours < 0) {
    return 'Hours worked must be a valid number of 0 or more.';
  }

  const rate = parseNumericInput(formData.rate);
  if (rate === null || rate < 0) {
    return 'Hourly rate must be a valid number of 0 or more.';
  }

  return '';
};

function App() {
  const [file, setFile] = useState(null);
  const [workbook, setWorkbook] = useState(null);
  const [formData, setFormData] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileUpload = async (uploadedFile) => {
    if (!/\.xlsx$/i.test(uploadedFile.name)) {
      setErrorMessage('Use an .xlsx workbook. Older .xls files are not supported by this editor.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage('');

    try {
      const XlsxPopulate = await loadXlsxPopulate();
      const arrayBuffer = await uploadedFile.arrayBuffer();
      const wb = await XlsxPopulate.fromDataAsync(arrayBuffer);
      const worksheet = wb.sheet(0);
      const template = detectTemplate(worksheet);
      const data = template === WEEKLY_TEMPLATE
        ? readWeeklyTemplate(worksheet)
        : readLegacyTemplate(worksheet);

      setWorkbook(wb);
      setFile(uploadedFile);
      setFormData(data);
    } catch (error) {
      console.error("Error reading file:", error);
      setErrorMessage('Error reading file. Please use the current wk_50.xlsx template or another supported .xlsx workbook.');
      setWorkbook(null);
      setFile(null);
      setFormData(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleChange = (field, value) => {
    setErrorMessage('');
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!workbook || !formData) return false;

    const validationError = validateFormData(formData);
    if (validationError) {
      setErrorMessage(validationError);
      return false;
    }

    setIsProcessing(true);
    setErrorMessage('');

    const worksheet = workbook.sheet(0);
    const invoiceNumber = Number.parseInt(String(formData.invoiceNumber).trim(), 10);
    const invoiceDate = toExcelSerial(formData.invoiceDate);
    const periodStart = toExcelSerial(formData.periodStart);
    const periodEnd = toExcelSerial(formData.periodEnd);
    const hours = parseNumericInput(formData.hours);
    const rate = parseNumericInput(formData.rate);
    const total = hours * rate;

    try {
      if (formData.template === WEEKLY_TEMPLATE) {
        worksheet.cell('B1').value(`Invoice: ${invoiceNumber}`);
        worksheet.cell('B2').value(formatDateForSheetText(formData.invoiceDate));
        worksheet.cell('B15').value(
          `Confirmation of hours worked From ${formatDateForSheetText(formData.periodStart)} - ${formatDateForSheetText(formData.periodEnd)}`
        );
        worksheet.cell('B16').value(`${formatNumberForLine(hours)} hours@ £${rate.toFixed(2)}`);
        worksheet.cell('C16').value(total);
        worksheet.cell('C19').value(total);
      } else {
        worksheet.cell('E1').value(invoiceNumber);
        worksheet.cell('E2').value(invoiceDate).style('numberFormat', 'DD/MM/YYYY');
        worksheet.cell('E3').value(periodStart).style('numberFormat', 'DD/MM/YYYY');
        worksheet.cell('E4').value(periodEnd).style('numberFormat', 'DD/MM/YYYY');
        worksheet.cell('C15').value(hours);
        worksheet.cell('D15').value(rate);
        worksheet.cell('E15').value(total);
        worksheet.cell('E26').value(total);
        worksheet.cell('E27').value(total);
        worksheet.cell('A15').value(periodEnd).style('numberFormat', 'DD/MM/YYYY');
        worksheet.cell('B15').value(
          `Hours worked (${formatDateForDescription(formData.periodStart)}–${formatDateForDescription(formData.periodEnd)})`
        );
      }

      await prepareWorkbookForDownload(workbook, formData);

      const blob = await workbook.outputAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;

      const downloadName = getWorkbookFileName(invoiceNumber, file?.name);

      anchor.download = downloadName;
      document.body.appendChild(anchor);
      anchor.click();
      setTimeout(() => {
        document.body.removeChild(anchor);
        URL.revokeObjectURL(url);
      }, 1000);
      return true;
    } catch (error) {
      console.error('Error saving file:', error);
      setErrorMessage('Error saving the workbook. Reload the template and try again.');
      return false;
    } finally {
      setIsProcessing(false);
    }
  };

  const resetForm = () => {
    setErrorMessage('');
    setFormData(null);
    setWorkbook(null);
    setFile(null);
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className="min-h-screen px-4 py-6 sm:px-6 md:p-24 flex flex-col items-center justify-center relative bg-transparent">
        <div className="bg-gradient" />

        <div className="max-w-2xl w-full">
          <header className="text-center mb-8 md:mb-12">
            <div className="inline-block p-4 rounded-2xl bg-indigo-500/10 mb-6 border border-indigo-500/20 backdrop-blur-sm shadow-xl shadow-indigo-500/10">
              <FileText className="w-12 h-12 text-indigo-400" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4 tracking-tight text-white drop-shadow-sm">Percy's Wage Slip Editor</h1>
            <p className="text-slate-400 text-base md:text-lg">Upload your Slip</p>
          </header>

          <AnimatePresence mode="wait">
            {!formData ? (
              <Motion.div
                key="upload"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
                className="glass-card"
              >
                <FileUpload
                  errorMessage={errorMessage}
                  isProcessing={isProcessing}
                  onFileUpload={handleFileUpload}
                />
              </Motion.div>
            ) : (
              <Motion.div
                key="form"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                <InvoiceForm
                  data={formData}
                  errorMessage={errorMessage}
                  isSaving={isProcessing}
                  onChange={handleChange}
                  onSave={handleSave}
                  onCancel={resetForm}
                  fileName={file?.name}
                />
              </Motion.div>
            )}
          </AnimatePresence>
        </div>

        <footer className="mt-10 md:mt-12 text-slate-500 text-sm font-medium flex items-center justify-center gap-2">
          <span>Powered by coffee</span>
          <Coffee className="w-4 h-4 text-amber-600" />
        </footer>
      </main>
    </MotionConfig>
  );
}

export default App;
