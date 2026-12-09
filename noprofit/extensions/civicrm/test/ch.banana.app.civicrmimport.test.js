// @id = ch.banana.app.civicrmimport.test
// @api = 1.0
// @pubdate = 2026-12-09
// @publisher = Banana.ch SA
// @description = <TEST ch.banana.app.civicrmimport.test>
// @task = app.command
// @doctype = *.*
// @docproperties =
// @outputformat = none
// @inputdataform = none
// @timeout = -1
// @includejs = ../ch.banana.app.civicrmimport.sbaa/ch.banana.app.functions.js
// @includejs = ../ch.banana.app.civicrmimport.sbaa/ch.banana.app.civicrmimport.js

// functions.js is included explicitly: the test must not depend on the
// nested @includejs declared inside ch.banana.app.civicrmimport.js.


// Register this test case to be executed
Test.registerTestCase(new TestImportFile());

// Define the test class, the name of the class is not important
function TestImportFile() {
}

// This method will be called at the beginning of the test case
TestImportFile.prototype.initTestCase = function () {
  this.testLogger = Test.logger;

  // Accounting files: the import must work with every supported file type
  this.fileAC2Path = [];
  this.fileAC2Path.push("file:script/../test/testcases/double-entry-accounting.ac2");
  this.fileAC2Path.push("file:script/../test/testcases/income-expenses-accounting.ac2");

  // CiviCRM CSV exports to import
  this.fileNameList = [];
  this.fileNameList.push("file:script/../test/testcases/Financial_Transactions_10_20250625104706.csv");
}

// This method will be called at the end of the test case
TestImportFile.prototype.cleanupTestCase = function () {
}

// This method will be called before every test method is executed
TestImportFile.prototype.init = function () {
}

// This method will be called after every test method is executed
TestImportFile.prototype.cleanup = function () {
}

/**
 * Imports every CSV file into every accounting file.
 * Each combination is written to its own result file, so that a difference
 * in the double-entry file does not hide behind the income-expenses one.
 */
TestImportFile.prototype.testImportFile = function () {

  for (var i = 0; i < this.fileNameList.length; i++) {
    var csvPath = this.fileNameList[i];
    var fileContent = this.readFile(csvPath);
    if (fileContent === null)
      continue;

    for (var j = 0; j < this.fileAC2Path.length; j++) {
      var ac2Path = this.fileAC2Path[j];
      var logger = this.testLogger.newLogger(this.baseName(csvPath) + "_" + this.baseName(ac2Path));
      try {
        this.importIntoDocument(logger, csvPath, fileContent, ac2Path);
      } finally {
        // Closed even if the import throws, so the result file is complete
        logger.close();
      }
    }
  }
}

/**
 * Imports a small synthetic CSV that covers the edge cases of the conversion.
 * Each row documents the behaviour it checks. When the result file changes,
 * compare it with these comments to decide whether the change is a fix or a
 * regression.
 *
 * Row  Date                  Amount  Type  ID   What it checks
 * 1    2025-06-25 10:47:06    50.00  BANK    9  time part removed from the date
 * 2    2025-06-25             20.00  BANK  100  ExternalReference sorted as text
 * 3    2025-06-25            -15.50  EXP    10  EXP goes to Expenses, sign removed
 * 4    2025-06-25            -30.00  BANK   11  negative amount that is not EXP (refund)
 * 5    24/06/2025             35.00  BANK    8  dd/mm/yyyy date, comma inside the description
 *
 * Notes on the expected result:
 * - ExternalReference is sorted as text, so the order is 8, 10, 100, 11, 9.
 *   This is intended: in the real CiviCRM exports the IDs come from the
 *   payment processors and are alphanumeric (PayPal, Stripe "ch_...").
 * - Row 4 is imported as a negative Income: a refund reduces the revenue
 *   instead of being recorded as an expense.
 */
TestImportFile.prototype.testEdgeCases = function () {

  var csv =
    '"Transaction Date","Item Description","Amount","Credit Account","Transaction ID (Unsplit)","Debit Account Type"\n' +
    '"2025-06-25 10:47:06","Membership fee","50.00","Member Dues","9","BANK"\n' +
    '"2025-06-25","Donation","20.00","Donations","100","BANK"\n' +
    '"2025-06-25","Bank fees","-15.50","Bank Charges","10","EXP"\n' +
    '"2025-06-25","Refund","-30.00","Member Dues","11","BANK"\n' +
    '"24/06/2025","Event ticket, adult","35.00","Event Fees","8","BANK"\n';

  var logger = this.testLogger.newLogger("edge_cases");
  try {
    this.importIntoDocument(logger, "edge_cases.csv", csv, this.fileAC2Path[0]);
  } finally {
    logger.close();
  }
}

/**
 * Opens the accounting file, runs the import and closes the file again.
 * Documents opened during a test must be closed before the test ends:
 * the finally block closes it even if the import throws an exception.
 */
TestImportFile.prototype.importIntoDocument = function (logger, csvPath, fileContent, ac2Path) {

  logger.addSection("Import " + this.baseName(csvPath) + " into " + this.baseName(ac2Path));

  var banDoc = Banana.application.openDocument(ac2Path);
  if (!banDoc) {
    logger.addFatalError("Cannot open accounting file: " + ac2Path);
    return;
  }

  try {
    this.runImport(logger, banDoc, ac2Path, fileContent);
  } finally {
    // Test.closeDocument is not available in every Banana version
    // (missing for example in BananaPlus 10.2.15): call it only if it exists
    if (typeof Test.closeDocument === "function")
      Test.closeDocument(banDoc);
  }
}

/**
 * Checks the same preconditions as exec() and runs the import in test mode.
 */
TestImportFile.prototype.runImport = function (logger, banDoc, ac2Path, fileContent) {

  // The file type is part of the result: if a test file is replaced with
  // one of another type, the difference shows up immediately
  logger.addKeyValue("FileTypeGroup", banDoc.info("Base", "FileTypeGroup"));
  logger.addKeyValue("FileTypeNumber", banDoc.info("Base", "FileTypeNumber"));

  // Same check performed by exec() before importing
  if (!banDoc.table("Transactions")) {
    logger.addFatalError("Table Transactions not found in: " + ac2Path);
    return;
  }

  var importCsv = new ImportCSV(banDoc, true);
  var result = importCsv.result(fileContent);

  this.logImportResult(logger, result);
}

/**
 * Writes a summary of the imported data followed by the data itself.
 * The summary makes the most common problems visible at a glance:
 * a column name that does not match the CSV header produces empty or
 * "undefined" values, and the counters below are no longer zero.
 */
TestImportFile.prototype.logImportResult = function (logger, result) {

  if (!result || typeof result !== "string") {
    logger.addFatalError("The import returned no data");
    return;
  }
  if (result === "@Cancel") {
    logger.addFatalError("The import was cancelled");
    return;
  }

  // Remove the final line break, otherwise it would be read as an empty row
  var text = result.replace(/[\r\n]+$/, "");
  var rows = Banana.Converter.csvToArray(text, "\t", '"');
  if (!rows || rows.length < 1) {
    logger.addFatalError("The import result cannot be read");
    return;
  }

  var header = rows[0];
  var summary = {
    transactions: 0,
    emptyRows: 0,
    totalIncome: "0",
    totalExpenses: "0",
    withoutDate: 0,
    withoutDescription: 0,
    withoutAmount: 0,
    negativeIncome: 0,
    undefinedValues: 0,
    references: []
  };

  for (var i = 1; i < rows.length; i++) {
    var row = rows[i];

    if (this.isEmptyRow(row)) {
      summary.emptyRows++;
      continue;
    }

    summary.transactions++;

    var date = this.field(row, header, "Date");
    var description = this.field(row, header, "Description");
    var income = this.field(row, header, "Income");
    var expenses = this.field(row, header, "Expenses");

    if (!date) summary.withoutDate++;
    if (!description) summary.withoutDescription++;
    if (!income && !expenses) summary.withoutAmount++;
    if (income.indexOf("-") === 0) summary.negativeIncome++;
    if (income) summary.totalIncome = Banana.SDecimal.add(summary.totalIncome, income);
    if (expenses) summary.totalExpenses = Banana.SDecimal.add(summary.totalExpenses, expenses);

    for (var c = 0; c < row.length; c++) {
      if (row[c] === "undefined") {
        summary.undefinedValues++;
        break;
      }
    }

    summary.references.push(this.field(row, header, "ExternalReference"));
  }

  logger.addSubSection("Summary");
  logger.addKeyValue("Columns", header.join(", "));
  logger.addKeyValue("Transactions", summary.transactions);
  logger.addKeyValue("Total Income", summary.totalIncome);
  logger.addKeyValue("Total Expenses", summary.totalExpenses);
  logger.addKeyValue("Rows without date", summary.withoutDate);
  logger.addKeyValue("Rows without description", summary.withoutDescription);
  logger.addKeyValue("Rows without amount", summary.withoutAmount);
  logger.addKeyValue("Rows with negative income", summary.negativeIncome);
  logger.addKeyValue("Rows with undefined values", summary.undefinedValues);
  logger.addKeyValue("Empty rows", summary.emptyRows);
  logger.addKeyValue("ExternalReference order", summary.references.join(", "));

  logger.addSubSection("Imported transactions");
  logger.addCsv("Transactions", text, header, "\t");
}

/**
 * Reads a file and returns its content, or null if it cannot be read.
 * getLocalFile() always returns an object and read() does not report
 * errors: the only reliable check is errorString.
 */
TestImportFile.prototype.readFile = function (path) {

  var file = Banana.IO.getLocalFile(path);
  var content = file.read();

  if (file.errorString) {
    this.testLogger.addFatalError("Cannot read file " + path + ": " + file.errorString);
    return null;
  }
  if (!content || !content.trim()) {
    this.testLogger.addFatalError("File is empty: " + path);
    return null;
  }

  return content;
}

// Returns the value of a column, treating missing and "undefined" values as empty
TestImportFile.prototype.field = function (row, header, columnName) {
  var index = header.indexOf(columnName);
  if (index < 0 || index >= row.length)
    return "";
  var value = row[index];
  if (value === undefined || value === null || value === "undefined")
    return "";
  return String(value).trim();
}

TestImportFile.prototype.isEmptyRow = function (row) {
  for (var i = 0; i < row.length; i++) {
    if (row[i] && String(row[i]).trim())
      return false;
  }
  return true;
}

// Returns the file name without folder and extension, used to name the result files
TestImportFile.prototype.baseName = function (path) {
  var name = String(path).replace(/^.*[\/\\]/, "");
  return name.replace(/\.[^.]*$/, "");
}
