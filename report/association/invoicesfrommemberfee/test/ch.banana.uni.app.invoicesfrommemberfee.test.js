// @id = ch.banana.uni.app.invoicesfrommemberfee.test
// @api = 1.0
// @pubdate = 2026-12-03
// @publisher = Banana.ch SA
// @description = [Test] Create invoice transactions, from account
// @task = app.command
// @doctype = *.*
// @docproperties =
// @outputformat = none
// @inputdataform = none
// @timeout = -1
// @includejs = ../ch.banana.uni.app.invoicesfrommemberfee.js

// Register this test case to be executed
Test.registerTestCase(new TestCreateInvoiceTransactions());

// Define the test class, the name of the class is not important
function TestCreateInvoiceTransactions() {
}

// This method will be called at the beginning of the test case
TestCreateInvoiceTransactions.prototype.initTestCase = function() {
    this.testLogger = Test.logger;
    this.progressBar = Banana.application.progressBar;
}

// This method will be called at the end of the test case
TestCreateInvoiceTransactions.prototype.cleanupTestCase = function() {}

// This method will be called before every test method is executed
TestCreateInvoiceTransactions.prototype.init = function() {}

// This method will be called after every test method is executed
TestCreateInvoiceTransactions.prototype.cleanup = function() {}

// Every method with the prefix 'test' are executed automatically as test method
// You can defiend as many test methods as you need

TestCreateInvoiceTransactions.prototype.testImport = function() {
 
    this.testLogger.addKeyValue("InvoiceFromMembership", "Document Change Invoices from Membership Fee");

    let fileAC2 = "file:script/../test/testcases/membership_fee_invoice_creator_test_file.ac2";
    let banDoc = Banana.application.openDocument(fileAC2);

    let parentLogger = this.testLogger;    

    this.testLogger = parentLogger.newLogger(Banana.IO.fileCompleteBaseName(fileAC2));
    
    if (banDoc) {
        var isTest = {};

        isTest.useLastSettings = true;

        let docChangeObj = exec(banDoc, isTest);

        //set test date
        if (docChangeObj && docChangeObj.data) {
            for (let dataUnit of docChangeObj.data.document.dataUnits) {
                for (let rowList of dataUnit.data.rowLists) {
                    for (let row of rowList.rows) {
                        if (row.fields && row.fields.Date)
                            row.fields.Date = "2026-12-03";
                    }
                }
            }
        }

        var reportName = "FILENAME: " + this.fileAC2;
        this.testLogger.addJson(reportName, JSON.stringify(docChangeObj));
    } else {
        this.testLogger.addFatalError("File not found: " + fileAC2);
    }
    this.testLogger.close();
}
