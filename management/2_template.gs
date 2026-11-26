function doGet(e) {
  const page = e.parameter.page || 'dashboard';

  const pageTemplates = {
    'dashboard': '3_index',
    'inventory': '9_inventory',
    'suppliers': '5_suppliers',
    'customers': '7_customers',
    'purchases': '11_purchases',
    'sales': '13_sales',
    'receipts': '15_receipts',
    'payments': '17_payments'
  };

  const contentTemplate = pageTemplates[page] || '3_index';

  const template = HtmlService.createTemplateFromFile('1_template');

  template.contentTemplate = contentTemplate;
  template.getScriptUrl = getScriptUrl;
  template.currentPage = page; // <--- THIS IS THE NEW LINE

  return template.evaluate()
    .setTitle('Inventory Hub')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function getScriptUrl() {
  return ScriptApp.getService().getUrl();
}
