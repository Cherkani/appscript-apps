function smokeFillDummyData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const dimensionRows = [
    ['Casablanca-Settat', 'Casablanca', 'Electronics', 'Computers', 'Laptops', 'Pending', 'Pending', 'Bank Transfer'],
    ['Rabat-Salé-Kénitra', 'Rabat', 'Office Supplies', 'Stationery', 'Notebooks', 'Paid', 'Shipped', 'Cash'],
    ['Marrakesh-Safi', 'Marrakesh', 'Furniture', 'Chairs', 'Ergonomic', 'Partial Payment', 'Processing', 'Card'],
    ['Tanger-Tetouan-Al Hoceima', 'Tangier', 'Electronics', 'Accessories', 'Headsets', 'Pending', 'Processing', 'Cheque']
  ];

  const supplierRows = [
    ['SUP001', 'Atlas Supply', 'Hicham El Amrani', 'h.elamrani@atlas.ma', 'Casablanca-Settat', 'Casablanca', '45 Bd Zerktouni', 14500, 6200, 8300],
    ['SUP002', 'Maghreb Wholesale', 'Salma Ben Ali', 's.benali@maghreb.ma', 'Rabat-Salé-Kénitra', 'Rabat', '12 Av Mohammed V', 9100, 9100, 0],
    ['SUP003', 'Sahara Furnishings', 'Youssef Karim', 'y.karim@sahara.ma', 'Marrakesh-Safi', 'Marrakesh', 'Rue Ibn Tachfine', 5200, 2000, 3200]
  ];

  const customerRows = [
    ['CUST001', 'Atlas Retail', 'Nadia Fassi', 'n.fassi@atlasretail.ma', 'Casablanca-Settat', 'Casablanca', '201 Bd Anfa', 10400, 5200, 5200],
    ['CUST002', 'Medina Traders', 'Omar Sabri', 'omar@medinatraders.ma', 'Marrakesh-Safi', 'Marrakesh', '77 Souk Semmarine', 6100, 6100, 0],
    ['CUST003', 'Tangier Tech', 'Khalid Benjelloun', 'k.benjelloun@ttech.ma', 'Tanger-Tetouan-Al Hoceima', 'Tangier', '10 Av Hassan II', 4200, 1400, 2800]
  ];

  const inventoryRows = [
    ['ITEM001', 'Electronics', 'Computers', 'Laptops', 'Atlas ProBook', 60, 18, 42, 12, 'No'],
    ['ITEM002', 'Office Supplies', 'Stationery', 'Notebooks', 'Sahara Notebook Set', 180, 75, 105, 40, 'No'],
    ['ITEM003', 'Furniture', 'Chairs', 'Ergonomic', 'Kasbah Chair', 35, 12, 23, 8, 'No'],
    ['ITEM004', 'Electronics', 'Accessories', 'Headsets', 'Rif Wireless Headset', 90, 30, 60, 20, 'No']
  ];

  const purchaseOrderRows = [
    [new Date('2024-08-01'), 'PO10001', 'SUP001', 'BILL-001', 4200, 1600, 2600, 'Partial Payment', 'Processing'],
    [new Date('2024-08-10'), 'PO10002', 'SUP002', 'BILL-002', 3500, 3500, 0, 'Paid', 'Shipped'],
    [new Date('2024-08-14'), 'PO10003', 'SUP003', 'BILL-003', 2800, 1200, 1600, 'Partial Payment', 'Pending']
  ];

  const purchaseDetailRows = [
    [new Date('2024-08-01'), 'PO10001', 'PD10001', 'SUP001', 'BILL-001', 'ITEM001', 10, 260, 2600, 0.1, 260, 2860, 60, 2920],
    [new Date('2024-08-01'), 'PO10001', 'PD10002', 'SUP001', 'BILL-001', 'ITEM004', 12, 55, 660, 0.1, 66, 726, 30, 756],
    [new Date('2024-08-10'), 'PO10002', 'PD10003', 'SUP002', 'BILL-002', 'ITEM002', 60, 35, 2100, 0.08, 168, 2268, 40, 2308],
    [new Date('2024-08-14'), 'PO10003', 'PD10004', 'SUP003', 'BILL-003', 'ITEM003', 8, 260, 2080, 0.1, 208, 2288, 35, 2323]
  ];

  const salesOrderRows = [
    [new Date('2024-08-05'), 'SO20001', 'CUST001', 'INV-001', 3300, 1400, 1900, 'Partial Receipt', 'Processing'],
    [new Date('2024-08-12'), 'SO20002', 'CUST002', 'INV-002', 2500, 2500, 0, 'Received', 'Shipped'],
    [new Date('2024-08-16'), 'SO20003', 'CUST003', 'INV-003', 1800, 600, 1200, 'Partial Receipt', 'Pending']
  ];

  const salesDetailRows = [
    [new Date('2024-08-05'), 'SO20001', 'SD20001', 'CUST001', 'INV-001', 'ITEM001', 4, 620, 2480, 0.1, 248, 2728, 60, 2788],
    [new Date('2024-08-05'), 'SO20001', 'SD20002', 'CUST001', 'INV-001', 'ITEM002', 20, 12, 240, 0.08, 19.2, 259.2, 15, 274.2],
    [new Date('2024-08-12'), 'SO20002', 'SD20003', 'CUST002', 'INV-002', 'ITEM003', 6, 420, 2520, 0.1, 252, 2772, 80, 2852],
    [new Date('2024-08-16'), 'SO20003', 'SD20004', 'CUST003', 'INV-003', 'ITEM004', 10, 95, 950, 0.1, 95, 1045, 25, 1070]
  ];

  const receiptRows = [
    [new Date('2024-08-06'), 'RT30001', 'CUST001', 'SO20001', 'INV-001', 'Bank Transfer', 1400],
    [new Date('2024-08-12'), 'RT30002', 'CUST002', 'SO20002', 'INV-002', 'Card', 2500],
    [new Date('2024-08-16'), 'RT30003', 'CUST003', 'SO20003', 'INV-003', 'Cheque', 600]
  ];

  const paymentRows = [
    [new Date('2024-08-07'), 'PT40001', 'SUP001', 'PO10001', 'BILL-001', 'Bank Transfer', 1600],
    [new Date('2024-08-11'), 'PT40002', 'SUP002', 'PO10002', 'BILL-002', 'Cash', 3500],
    [new Date('2024-08-15'), 'PT40003', 'SUP003', 'PO10003', 'BILL-003', 'Card', 1200]
  ];

  writeRows_(ss, 'RANGEDIMENSIONS', dimensionRows);
  writeRows_(ss, 'RANGESUPPLIERS', supplierRows);
  writeRows_(ss, 'RANGECUSTOMERS', customerRows);
  writeRows_(ss, 'RANGEINVENTORYITEMS', inventoryRows);
  writeRows_(ss, 'RANGEPO', purchaseOrderRows);
  writeRows_(ss, 'RANGEPD', purchaseDetailRows);
  writeRows_(ss, 'RANGESO', salesOrderRows);
  writeRows_(ss, 'RANGESD', salesDetailRows);
  writeRows_(ss, 'RANGERECEIPTS', receiptRows);
  writeRows_(ss, 'RANGEPAYMENTS', paymentRows);
}

function writeRows_(ss, rangeName, rows) {
  const range = ss.getRangeByName(rangeName);
  if (!range) {
    throw new Error('Named range ' + rangeName + ' not found. Run phase1SetupSheetStructure first.');
  }

  const sheet = range.getSheet();
  const headerRow = range.getRow();
  const startRow = headerRow + 1;
  const startCol = range.getColumn();
  const columnCount = range.getNumColumns();

  if (rows.length === 0) {
    return;
  }

  const clearRowCount = range.getNumRows() - 1;
  if (clearRowCount > 0) {
    sheet.getRange(startRow, startCol, clearRowCount, columnCount).clearContent();
  }

  const normalizedRows = rows.map(row => {
    const copy = row.slice(0, columnCount);
    while (copy.length < columnCount) {
      copy.push('');
    }
    return copy;
  });

  sheet.getRange(startRow, startCol, normalizedRows.length, columnCount).setValues(normalizedRows);
}
