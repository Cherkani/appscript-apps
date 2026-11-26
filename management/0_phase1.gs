function phase1SetupSheetStructure() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheetDefinitions = [
    {
      name: 'Dimensions',
      rangeName: 'RANGEDIMENSIONS',
      headers: [
        'State',
        'City',
        'Item Type',
        'Item Category',
        'Item Subcategory',
        'PMT Status',
        'Shipping Status',
        'PMT Mode'
      ]
    },
    {
      name: 'Suppliers',
      rangeName: 'RANGESUPPLIERS',
      headers: [
        'Supplier ID',
        'Supplier Name',
        'Supplier Contact',
        'Supplier Email',
        'State',
        'City',
        'Supplier Address',
        'Total Purchases',
        'Total Payments',
        'Balance Payable'
      ]
    },
    {
      name: 'Customers',
      rangeName: 'RANGECUSTOMERS',
      headers: [
        'Customer ID',
        'Customer Name',
        'Customer Contact',
        'Customer Email',
        'State',
        'City',
        'Customer Address',
        'Total Sales',
        'Total Receipts',
        'Balance Receivable'
      ]
    },
    {
      name: 'InventoryItems',
      rangeName: 'RANGEINVENTORYITEMS',
      headers: [
        'Item ID',
        'Item Type',
        'Item Category',
        'Item Subcategory',
        'Item Name',
        'QTY Purchased',
        'QTY Sold',
        'Remaining QTY',
        'Reorder Level',
        'Reorder Required'
      ]
    },
    {
      name: 'PurchaseOrders',
      rangeName: 'RANGEPO',
      headers: [
        'Date',
        'PO ID',
        'Supplier ID',
        'Bill Num',
        'Total Amount',
        'Total Paid',
        'PO Balance',
        'PMT Status',
        'Shipping Status'
      ]
    },
    {
      name: 'PurchaseDetails',
      rangeName: 'RANGEPD',
      headers: [
        'Date',
        'PO ID',
        'Detail ID',
        'Supplier ID',
        'Bill Num',
        'Item ID',
        'QTY Purchased',
        'Unit Cost',
        'Cost Excl Tax',
        'Tax Rate',
        'Total Tax',
        'Cost Incl Tax',
        'Shipping Fees',
        'Total Purchase Price'
      ]
    },
    {
      name: 'SalesOrders',
      rangeName: 'RANGESO',
      headers: [
        'SO Date',
        'SO ID',
        'Customer ID',
        'Invoice Num',
        'Total SO Amount',
        'Total Received',
        'SO Balance',
        'Receipt Status',
        'Shipping Status'
      ]
    },
    {
      name: 'SalesDetails',
      rangeName: 'RANGESD',
      headers: [
        'SO Date',
        'SO ID',
        'Detail ID',
        'Customer ID',
        'Invoice Num',
        'Item ID',
        'QTY Sold',
        'Unit Price',
        'Price Excl Tax',
        'Tax Rate',
        'Total Tax',
        'Price Incl Tax',
        'Shipping Fees',
        'Total Sales Price'
      ]
    },
    {
      name: 'Receipts',
      rangeName: 'RANGERECEIPTS',
      headers: [
        'Trx Date',
        'Trx ID',
        'Customer ID',
        'SO ID',
        'Invoice Num',
        'PMT Mode',
        'Amount Received'
      ]
    },
    {
      name: 'Payments',
      rangeName: 'RANGEPAYMENTS',
      headers: [
        'Trx Date',
        'Trx ID',
        'Supplier ID',
        'PO ID',
        'Bill Num',
        'PMT Mode',
        'Amount Paid'
      ]
    }
  ];

  sheetDefinitions.forEach(def => {
    const sheet = getOrCreateSheet_(ss, def.name);
    ensureSheetSize_(sheet, def.headers.length, 1000);
    sheet.getRange(1, 1, 1, def.headers.length).setValues([def.headers]);
    sheet.setFrozenRows(1);
    resetNamedRange_(ss, def.rangeName, sheet.getRange(1, 1, 1000, def.headers.length));
  });
}

function getOrCreateSheet_(ss, name) {
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function ensureSheetSize_(sheet, columnCount, rowCount) {
  const maxCols = sheet.getMaxColumns();
  if (maxCols < columnCount) {
    sheet.insertColumnsAfter(maxCols, columnCount - maxCols);
  }

  const maxRows = sheet.getMaxRows();
  if (maxRows < rowCount) {
    sheet.insertRowsAfter(maxRows, rowCount - maxRows);
  }
}

function resetNamedRange_(ss, name, range) {
  if (ss.getRangeByName(name)) {
    ss.removeNamedRange(name);
  }
  ss.setNamedRange(name, range);
}
