// Copyright [2026] [Banana.ch SA - Lugano Switzerland]
// 
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
// 
//     http://www.apache.org/licenses/LICENSE-2.0
// 
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

// @id = ch.banana.uni.import.sumup
// @api = 1.0
// @pubdate = 2026-12-11
// @publisher = Banana.ch SA
// @description = SumUp - Import movements .csv (Banana+ Advanced)
// @description.it = SumUp - Importa movimenti .csv (Banana+ Advanced)
// @description.en = SumUp - Import movements .csv (Banana+ Advanced)
// @description.de = SumUp - Bewegungen importieren .csv (Banana+ Advanced)
// @description.fr = SumUp - Importer mouvements .csv (Banana+ Advanced)
// @doctype = *
// @docproperties =
// @task = import.transactions
// @outputformat = tablewithheaders
// @inputdatasource = openfiledialog
// @inputencoding = utf-8
// @inputfilefilter = Text files (*.txt *.csv);;All files (*.*)
// @inputfilefilter.de = Text (*.txt *.csv);;Alle Dateien (*.*)
// @inputfilefilter.fr = Texte (*.txt *.csv);;Tous (*.*)
// @inputfilefilter.it = Testo (*.txt *.csv);;Tutti i files (*.*)
// @timeout = -1
// @includejs = import.utilities.js


// AccountsNames
const BANK_ACCOUNT = "bankaccount"
const SUMUP_IN = "sumupin"
const CASH_ACCOUNT = "cashaccount"
const SUMUP_FEE = "stripefee"

// Accounting types
const DOUBLE_ENTRY_TYPE = "100";
const INCOME_EXPENSES_TYPE = "110";

// Tables
const ACCOUNTS_TABLE = "Accounts"
const CATEGORIES_TABLE = "Categories"

//Columns
const CATEGORY_COLUMN = "Category"
const ACCOUNT_COLUMN = "Account"

// Operation types
const TRANSACTION_TYPE_PAYMENT = "payment";
const TRANSACTION_TYPE_PAYOUT = "payout";
const TRANSACTION_TYPE_REFUND = "refund";
const TRANSACTION_TYPE_CASH_PAYMENT = "cash_payment";
const TRANSACTION_TYPE_IGNORED_CANCELED_OR_FAILED = "ignored_canceled_or_failed";
const TRANSACTION_TYPE_IGNORED_MISSING_ID = "ignored_missing_id";
const TRANSACTION_TYPE_IGNORED_PENDING_PAYOUT = "ignored_pending_payout";
const TRANSACTION_TYPE_UNKNOWN = "unknown";

/**
 * Parse the data and return the data to be imported as a tab separated file.
 */
function exec(inData, isTest) {

   var importUtilities = new ImportUtilities(Banana.document);
   let userParam = {};
   let banDoc = Banana.document;

   if (!inData)
      return "";

   if (isTest !== true && !importUtilities.verifyBananaAdvancedVersion())
      return "";

   userParam = settingsDialog(banDoc);
   if (!userParam) {
      return "";
   }

   let transactions = processSumUpTransactions(inData, userParam, banDoc);
   if (!transactions) {
      importUtilities.getUnknownFormatError();
      return "";
   }

   return transactions;

}

function processSumUpTransactions(inData, userParam = {}, banDoc = {}) {
   let convertionParam = defineConversionParam(inData);
   let csvData = "";

   csvData = Banana.Converter.csvToArray(inData, convertionParam.separator, convertionParam.textDelim);
   let transactionsData = [];

   //Format 1
   let sumUpFormat1 = new SumupFormat1(banDoc, userParam);
   transactionsData = sumUpFormat1.getFormattedData(csvData, convertionParam);
   if (sumUpFormat1.match(transactionsData)) {
      return sumUpFormat1.processTransactions(transactionsData);
   }

   //Format 2
   let sumUpFormat2 = new SumupFormat2(banDoc, userParam);
   transactionsData = sumUpFormat2.getFormattedData(csvData, convertionParam);
   if (sumUpFormat2.match(transactionsData)) {
      return sumUpFormat2.processTransactions(transactionsData);
   }

   // Format3
   let sumUpFormat3 = new SumupFormat3(banDoc, userParam);
    transactionsData = sumUpFormat3.getFormattedData(csvData, convertionParam);
    if (sumUpFormat3.match(transactionsData)) {
        return sumUpFormat3.processTransactions(transactionsData);
    }

   // Format4
   let sumUpFormat4 = new SumupFormat4(banDoc, userParam);
   transactionsData = sumUpFormat4.getFormattedData(csvData, convertionParam);
   if (sumUpFormat4.match(transactionsData)) {
      return sumUpFormat4.processTransactions(transactionsData);
   }
}

/**
 * SumUp Format 2
 * Data example:
 * E-Mail,Datum,Transaktions-ID,Zahlungsart,Status,Kartentyp,Letzte 4 Ziffern,Durchgeführt mit,Zahlungsmethode,Eingabemodus,Autorisierungscode,Beschreibung,Betrag inkl. MwSt.,Netto,Steuerbetrag,Trinkgeldbetrag,Gebühr,Auszahlung,Auszahlungsdatum,Auszahlungs-ID,Referenz
 * bar@test.ch,2025-01-31 19:56:55,T4SLAD3TU4,Umsatz,Erfolgreich,MASTERCARD,**** **** **** 0000,CREDIT,POS,CONTACTLESS,740559,"2 x Getränk 4.50.-, 1 x Snack 2,50.-",11.5,11.21,0.29,0.0,0.29,11.21,,,
 * ,2025-01-31 19:57:11,T4SLAD3TU4,Auszahlung,Gezahlt,,,,,,,,11.5,,,,0.29,11.21,2025-02-03,952982,
 * bar@test.ch,2025-01-31 18:45:43,TAAATLVFSDG,Umsatz,Erfolgreich,,,,CASH,N/A,,"1 x Snack 2,50.-",2.5,2.44,0.06,0.0,0.0,2.5,,,
 * bar@test.ch,2025-01-31 18:37:09,TFAZULKF26,Umsatz,Erfolgreich,MASTERCARD,**** **** **** 0000,CREDIT,POS,CONTACTLESS,603849,2 x Getränk 4.50.-,9.0,8.77,0.23,0.0,0.23,8.77,,,
 * ,2025-01-31 18:37:21,TFAZULKF26,Auszahlung,Gezahlt,,,,,,,,9.0,,,,0.23,8.77,2025-02-03,952982,
 * bar@test.ch,2025-01-31 18:37:00,TEG9E236RY,Umsatz,Abgebrochen,UNKNOWN,,UNKNOWN,N/A,N/A,,2 x Getränk 4.50.-,9.0,8.77,0.23,0.0,0.0,,,,
 * bar@test.ch,2025-01-31 18:27:49,TFGXAVY3UF,Umsatz,Erfolgreich,VISA,**** **** **** 0000,DEBIT,POS,CONTACTLESS,347185,"1 x Snack 2,50.-",2.5,2.44,0.06,0.0,0.04,2.46,,,
 * ,2025-01-31 18:28:01,TFGXAVY3UF,Auszahlung,Gezahlt,,,,,,,,2.5,,,,0.04,2.46,2025-02-03,952982,
 * bar@test.ch,2025-01-31 18:02:46,TAAATLUYM44,Umsatz,Erfolgreich,,,,CASH,N/A,,1 x Obst 1.-,1.0,0.93,0.07,0.0,0.0,1.0,,,
 * bar@test.ch,2025-01-31 17:59:12,TC6XLX3E7M,Umsatz,Erfolgreich,VISA,**** **** **** 0000,CREDIT,POS,CONTACTLESS,082724,1 x Getränk 4.50.-,4.5,4.39,0.11,0.0,0.11,4.39,,,
 * ,2025-01-31 17:59:21,TC6XLX3E7M,Auszahlung,Gezahlt,,,,,,,,4.5,,,,0.11,4.39,2025-02-03,952982,
 * 
 * Specifics:
 * We need to separate two types of transactions: Card and cash.
 * Bank Account → to record payments actually credited to the bank account (Zahlungsart = Auszahlung).
 * Cash Account → to record cash receipts (Zahlungsmethode = CASH).
 * Commission Account → to record fees charged by SumUp (Gebühr).
 * Revenue Account → to record receipts (Umsatz).
 * 
 * Example Bank Payout:
 * 01.01.2025	T4SLAD3TU4	Payment from client		3001	11.50
 * 01.01.2025	T4SLAD3TU4	Bank payout	1020		11.21
 * 01.01.2025	T4SLAD3TU4	SumUp Fee	4001		0.29
 * Example Cash payment
 * 01.01.2025	TAAATLVFSDG		1001	3001	2.50
 * 
 * Where:
 * 1020->Bank account
 * 3001->SumUp In
 * 4001->SumUp Fee
 * 1001->Cash account
 * 
 * We book the payouts (which could include refunds) and the cashed amounts.
 * we ignore the payments from the client that are not yet credited to the bank account,
 * so that dont have a payout.
 * 
 * 
*/
var SumupFormat2 = class SumupFormat2 extends ImportUtilities {

   constructor(banDocument, userParam) {
      super(banDocument, userParam);

      this.banDoc = banDocument;
      this.decimalSeparator = ".";
      this.params = userParam;
      this.texts = getTexts(banDocument);
      this.csvLanguage = "";

   }
   getFormattedData(csvData, convertionParam) {

      var columns = getHeaderData(csvData, convertionParam); //array
      var rows = getRowData(csvData, convertionParam); //array of array
      let form = [];

      let convertedColumns = [];

      convertedColumns = this.convertHeaderDe(columns);
      if (convertedColumns.length > 0) {
         //Load the form with data taken from the array. Create objects
         loadForm(form, convertedColumns, rows);

         return form;
      }

      convertedColumns = this.convertHeaderFr(columns);
      // Banana.console.log("Converted Columns FR: " + JSON.stringify(convertedColumns));
      if (convertedColumns.length > 0) {
         //Load the form with data taken from the array. Create objects
         loadForm(form, convertedColumns, rows);

         return form;
      }

      return [];
   }
   convertHeaderDe(columns) {
      let convertedColumns = [];
      for (var i = 0; i < columns.length; i++) {
         switch (columns[i]) {
            case "E-Mail":
               convertedColumns[i] = "Email";
               break;
            case "Datum":
               convertedColumns[i] = "Transaction Date";
               break;
            case "Transaktions-ID":
               convertedColumns[i] = "Transaction Id";
               break;
            case "Zahlungsart":
            case "Transaktionsart":
               convertedColumns[i] = "Payment type";
               break;
            case "Status":
               convertedColumns[i] = "Status";
               break;
            case "Kartentyp":
               convertedColumns[i] = "Card type";
               break;
            case "Letzte 4 Ziffern":
               convertedColumns[i] = "Last 4 digits";
               break;
            case "Durchgeführt mit":
               convertedColumns[i] = "Processed by";
               break;
            case "Zahlungsmethode":
               convertedColumns[i] = "Payment method";
               break;
            case "Eingabemodus":
               convertedColumns[i] = "Entry mode";
               break;
            case "Autorisierungscode":
               convertedColumns[i] = "Authorization code";
               break;
            case "Beschreibung":
               convertedColumns[i] = "Description";
               break;
            case "Betrag inkl. MwSt.":
               convertedColumns[i] = "Amount incl. VAT";
               break;
            case "Netto":
               convertedColumns[i] = "Net amount";
               break;
            case "Steuerbetrag":
               convertedColumns[i] = "Tax amount";
               break;
            case "Trinkgeldbetrag":
               convertedColumns[i] = "Tip amount";
               break;
            case "Gebühr":
               convertedColumns[i] = "Fee";
               break;
            case "Auszahlung":
               convertedColumns[i] = "Payout";
               break;
            case "Auszahlungsdatum":
               convertedColumns[i] = "Payout date";
               break;
            case "Auszahlungs-ID":
               convertedColumns[i] = "Payout ID";
               break;
            case "Referenz":
               convertedColumns[i] = "Reference";
               break;
            default:
               convertedColumns[i] = columns[i]; // Mantiene il valore originale se non è nella lista
               break;
         }
      }


      if (convertedColumns.indexOf("Transaction Date") < 0
         || convertedColumns.indexOf("Description") < 0
         || convertedColumns.indexOf("Net amount") < 0
         || convertedColumns.indexOf("Fee") < 0
         || convertedColumns.indexOf("Reference") < 0) {
         return [];
      }

      this.csvLanguage = "de";
      return convertedColumns;
   }

   convertHeaderFr(columns) {
      let convertedColumns = [];

      for (var i = 0; i < columns.length; i++) {
         switch (columns[i]) {
            case "Email":
               convertedColumns[i] = "Email";
               break;
            case "Date":
               convertedColumns[i] = "Transaction Date";
               break;
            case "Réf. transaction":
               convertedColumns[i] = "Transaction Id";
               break;
            case "Type de transaction":
               convertedColumns[i] = "Payment type";
               break;
            case "Status":
               convertedColumns[i] = "Status";
               break;
            case "Type de carte":
               convertedColumns[i] = "Card type";
               break;
            case "4 derniers chiffres":
               convertedColumns[i] = "Last 4 digits";
               break;
            case "Traiter en tant que":
               convertedColumns[i] = "Processed by";
               break;
            case "Méthode de paiement":
               convertedColumns[i] = "Payment method";
               break;
            case "Entry mode":
               convertedColumns[i] = "Entry mode";
               break;
            case "Auth code":
               convertedColumns[i] = "Authorization code";
               break;
            case "Description":
               convertedColumns[i] = "Description";
               break;
            case "Montant total":
               convertedColumns[i] = "Amount incl. VAT";
               break;
            case "Prix net":
               convertedColumns[i] = "Net amount";
               break;
            case "Tax amount":
               convertedColumns[i] = "Tax amount";
               break;
            case "Tip amount":
               convertedColumns[i] = "Tip amount";
               break;
            case "Frais":
               convertedColumns[i] = "Fee";
               break;
            case "Virement":
               convertedColumns[i] = "Payout";
               break;
            case "Date du virement":
               convertedColumns[i] = "Payout date";
               break;
            case "Payout ID":
               convertedColumns[i] = "Payout ID";
               break;
            case "Reference":
               convertedColumns[i] = "Reference";
               break;
            default:
               convertedColumns[i] = columns[i]; // Mantiene il valore originale se non è nella lista
               break;
         }
      }

      if (convertedColumns.indexOf("Transaction Date") < 0
         || convertedColumns.indexOf("Description") < 0
         || convertedColumns.indexOf("Net amount") < 0
         || convertedColumns.indexOf("Fee") < 0
         || convertedColumns.indexOf("Reference") < 0) {
         return [];
      }

      this.csvLanguage = "fr";
      return convertedColumns;
   }

   /** Return true if the transactions match this format */
   match(transactionsData) {
      if (transactionsData.length === 0)
         return false;

      for (var i = 0; i < transactionsData.length; i++) {
         var transaction = transactionsData[i];
         var formatMatched = true;

         if (formatMatched && transaction["Transaction Date"] && transaction["Transaction Date"].length >= 16 &&
            transaction["Transaction Date"].match(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/))
            formatMatched = true;
         else
            formatMatched = false;

         if (formatMatched && transaction["Transaction Id"])
            formatMatched = true;
         else
            formatMatched = false;

         if (formatMatched)
            return true;
      }

      return false;
   }

   processTransactions(transactionsData) {

      /** First we pre process the transactions, we build a custom structure to be able
       * to manage easily all the transactions type. */
      let processedDataCustom = this.buildTransactionsDataCustom(transactionsData);
      processedDataCustom = this.classifyGroupedTransactions(processedDataCustom);

      let accoutingType = this.banDoc.info("Base", "FileTypeGroup");
      let headers = [];
      let objectArrayToCsv = [];
      let processedTrans = {};

      if (accoutingType == INCOME_EXPENSES_TYPE) {
         processedTrans = this.mapTransactionsToImport(processedDataCustom, accoutingType);
         headers = ["Date", "DateValue", "ExternalReference", "Description", "Income", "Expenses", "Account", "Category", "Notes"];
      } else if (accoutingType == DOUBLE_ENTRY_TYPE) {
         processedTrans = this.mapTransactionsToImport(processedDataCustom, accoutingType);
         headers = ["Date", "DateValue", "ExternalReference", "Description", "AccountDebit", "AccountCredit", "Amount", "Notes"];
      }

      objectArrayToCsv = Banana.Converter.objectArrayToCsv(headers, processedTrans, ";");

      return objectArrayToCsv;
   }

   /**
    * Process and return the transactions data by grouping the entries by "Transaction Id".
    * @param {*} transactionsData array of objects
    * @returns custom object with transactions data.
    */
   buildTransactionsDataCustom(transactionsData) {
      const processedData = {};

      if (!Array.isArray(transactionsData)) {
         return processedData;
      }

      for (const entry of transactionsData) {
         if (!entry || typeof entry !== "object") {
            continue;
         }

         const operationId = entry["Transaction Id"];
         if (!operationId) {
            continue;
         }

         if (!processedData[operationId]) {
            processedData[operationId] = {
               operationId: operationId,
               transactions: []
            };
         }

         processedData[operationId].transactions.push(entry);
      }

      return processedData;
   }

   /**
    * Classifies the various operations
    * @param {*} processedData 
    */
   classifyGroupedTransactions(processedDataCustom) {
      if (!processedDataCustom || typeof processedDataCustom !== "object") {
         return processedDataCustom;
      }

      for (const operationId in processedDataCustom) {
         const operation = processedDataCustom[operationId];
         if (!operation || !Array.isArray(operation.transactions)) {
            continue;
         }

         for (const row of operation.transactions) {
            row.c_transactionType = this.getTransactionType(row);
         }
      }

      return processedDataCustom;
   }

   /**
    * Return the transaction type.
    * @param {*} row 
    * @returns 
    */
   getTransactionType(row) {
      const controlTerms = this.getControlTerms();
      if (!row || typeof row !== "object") {
         return TRANSACTION_TYPE_UNKNOWN;
      }

      const trType = row["Payment type"];
      const trStatus = row["Status"];
      const trPaymentMethod = row["Payment method"];
      const trId = row["Transaction Id"];

      if (!trId || trId.trim() === "") {
         Banana.console.debug("Skipping row with missing Transaction Id.");
         return TRANSACTION_TYPE_IGNORED_MISSING_ID;
      }

      if (this.isCanceledOrFailed(trStatus, controlTerms)) {
         Banana.console.debug("Skipping canceled/failed transaction: " + trId);
         return TRANSACTION_TYPE_IGNORED_CANCELED_OR_FAILED;
      }

      if (trType === controlTerms.paymentTypeTransaction
         && trStatus === controlTerms.paymentStatusSuccessful
         && (trPaymentMethod === controlTerms.paymentMethodPos
            || trPaymentMethod === controlTerms.paymentMethodEcom)) {
         return TRANSACTION_TYPE_PAYMENT;
      }

      if (trType === controlTerms.paymentTypePayout
         && (trStatus === controlTerms.paymentStatusPaid
            || (controlTerms.paymentStatusRefunded && trStatus === controlTerms.paymentStatusRefunded))) {
         return TRANSACTION_TYPE_PAYOUT;
      }

      if (trType === controlTerms.paymentTypeRefunded) {
         return TRANSACTION_TYPE_REFUND;
      }

      if (trType === controlTerms.paymentTypeTransaction
         && trStatus === controlTerms.paymentStatusSuccessful
         && trPaymentMethod === controlTerms.paymentMethodCash) {
         return TRANSACTION_TYPE_CASH_PAYMENT;
      }

      Banana.console.debug("Transaction type not recognised: " + trId);
      return TRANSACTION_TYPE_UNKNOWN;
   }

   isCanceledOrFailed(status, controlTerms) {
      return (controlTerms.paymentStatusFailed && status === controlTerms.paymentStatusFailed)
         || (controlTerms.paymentStatusCanceled && status === controlTerms.paymentStatusCanceled);
   }

   /**
    * Map transactions to be imported
    * @param {*} processedDataCustom 
    * @param {*} accoutingType 
    * @returns 
    */
   mapTransactionsToImport(processedDataCustom, accoutingType) {

      let transactionsMapped = [];

      if (processedDataCustom.length === 0)
         return transactionsMapped;

      for (const operationId in processedDataCustom) {
         const operation = processedDataCustom[operationId];
         if (!operation || !Array.isArray(operation.transactions)) {
            continue;
         }

         for (const row of operation.transactions) {
            const trType = row.c_transactionType;
            switch (trType) {
               case TRANSACTION_TYPE_PAYOUT:
                  const payoutRow = this.buildPayoutRow(row, operation);
                  this.mapBankPayoutTransactions(accoutingType, payoutRow, transactionsMapped);
                  break;
               case TRANSACTION_TYPE_REFUND:
                  const dateValue = this.getPayoutDateValue(operation);
                  this.mapRefundedTransaction(accoutingType, row, dateValue, transactionsMapped);
                  break;
               case TRANSACTION_TYPE_CASH_PAYMENT:
                  this.mapCashPaymentTransactions(accoutingType, row, transactionsMapped);
                  break;
               default:
                  break;
            }
         }
      }

      return transactionsMapped;
   }

   /**
    * Returns the "Payout date" from the payout row.
    * Mainly used for refund transactions, where this value is not present.
    */
   getPayoutDateValue(operation) {
      if (!operation || !Array.isArray(operation.transactions)) {
         return "";
      }

      const payoutRow = operation.transactions.find(
         row => row && row.c_transactionType === "payout"
      );

      return payoutRow ? payoutRow["Payout date"] || "" : "";
   }

   /**
    * For regular payouts we add Description and Payment method retrieved from the payment row.
    * For refund adjustments the payout row does not have fees and gross amount ah happen for 
    * normal payouts, in that case we return a merged row using the payment row's original Amount, 
    * Payout and Fee so that the accounting entry is created with the original sale values.
    */
   buildPayoutRow(payoutRow, operation) {
      const controlTerms = this.getControlTerms();
      if (!payoutRow || !operation || !Array.isArray(operation.transactions)) {
         return payoutRow;
      }

      const paymentRow = operation.transactions.find(row => row && row.c_transactionType === "payment") || null;
      const refundRow = operation.transactions.find(row => row && row.c_transactionType === "refund") || null;

      const paymentDescription = paymentRow ? paymentRow["Description"] || "" : "";
      const paymentMethod = paymentRow ? paymentRow["Payment method"] || "" : "";

      const mergedPayoutRow = Object.assign({}, payoutRow, {
         "Description": paymentDescription,
         "Payment method": paymentMethod
      });

      // Refund adjustment payout:
      // keep Description / Payment method from the payment row,
      // but use the original sale values for Amount / Payout / Fee.
      const trStatus = payoutRow["Status"];
      if (controlTerms.paymentStatusRefunded && trStatus === controlTerms.paymentStatusRefunded && paymentRow && refundRow) {
         return Object.assign({}, mergedPayoutRow, {
            "Amount incl. VAT": paymentRow["Amount incl. VAT"],
            "Payout": paymentRow["Payout"],
            "Fee": paymentRow["Fee"]
         });
      }

      return mergedPayoutRow;
   }

   mapCashPaymentTransactions(accoutingType, row, transactionsMapped) {
      if (accoutingType == DOUBLE_ENTRY_TYPE) {
         this.mapCashPaymentDoubleEntry(row, transactionsMapped);
      } else if (accoutingType == INCOME_EXPENSES_TYPE) {
         this.mapCashPaymentIncomeExpenses(row, transactionsMapped);
      }
   }

   mapCashPaymentDoubleEntry(row, transactionsMapped) {
      let trRow = initTrRowObjectStructure_DoubleEntry();
      trRow.Date = Banana.Converter.toInternalDateFormat(row["Transaction Date"], this.params.dateFormat);
      trRow.DateValue = Banana.Converter.toInternalDateFormat(row["Payout date"], this.params.dateFormat);
      trRow.ExternalReference = row["Transaction Id"];
      trRow.Description = row["Description"];
      trRow.AccountDebit = this.params.cashAccount;
      trRow.AccountCredit = this.params.sumUpIn;
      trRow.Amount = row["Amount incl. VAT"];
      trRow.Notes = row["Payment method"];

      transactionsMapped.push(trRow);
   }

   mapCashPaymentIncomeExpenses(row, transactionsMapped) {
      let trRow = initTrRowObjectStructure_IncomeExpenses();
      trRow.Date = Banana.Converter.toInternalDateFormat(row["Transaction Date"], this.params.dateFormat);
      trRow.DateValue = Banana.Converter.toInternalDateFormat(row["Payout date"], this.params.dateFormat);
      trRow.ExternalReference = row["Transaction Id"];
      trRow.Description = row["Description"];
      trRow.Income = row["Amount incl. VAT"];
      trRow.Expenses = "";
      trRow.Account = this.params.cashAccount;
      trRow.Category = this.params.sumUpIn;
      trRow.Notes = row["Payment method"];

      transactionsMapped.push(trRow);
   }

   mapBankPayoutTransactions(accoutingType, row, transactionsMapped) {

      if (accoutingType == DOUBLE_ENTRY_TYPE) {
         this.mapGrossPaymentDoubleEntry(row, transactionsMapped);
         this.mapPayoutDoubleEntry(row, transactionsMapped);
         this.mapFeeDoubleEntry(row, transactionsMapped);
      } else if (accoutingType == INCOME_EXPENSES_TYPE) {
         this.mapGrossPaymentIncomeExpenses(row, transactionsMapped);
         this.mapPayoutIncomeExpenses(row, transactionsMapped);
         this.mapFeeIncomeExpenses(row, transactionsMapped);
      }
   }

   mapGrossPaymentIncomeExpenses(row, transactionsMapped) {
      let trRow = initTrRowObjectStructure_IncomeExpenses();
      trRow.Date = Banana.Converter.toInternalDateFormat(row["Transaction Date"], this.params.dateFormat);
      trRow.DateValue = Banana.Converter.toInternalDateFormat(row["Payout date"], this.params.dateFormat);
      trRow.ExternalReference = row["Transaction Id"];
      trRow.Description = row["Description"];
      trRow.Income = row["Amount incl. VAT"];
      trRow.Expenses = "";
      trRow.Account = "";
      trRow.Category = this.params.sumUpIn;
      trRow.Notes = row["Payment method"];

      transactionsMapped.push(trRow);
   }

   mapPayoutIncomeExpenses(row, transactionsMapped) {
      let trRow = initTrRowObjectStructure_IncomeExpenses();
      trRow.Date = Banana.Converter.toInternalDateFormat(row["Transaction Date"], this.params.dateFormat);
      trRow.DateValue = Banana.Converter.toInternalDateFormat(row["Payout date"], this.params.dateFormat);
      trRow.ExternalReference = row["Transaction Id"];
      trRow.Description = this.texts.bankPayout;
      trRow.Income = row["Payout"];
      trRow.Expenses = "";
      trRow.Account = this.params.bankAccount;
      trRow.Category = "";
      trRow.Notes = row["Payout ID"];

      transactionsMapped.push(trRow);
   }

   mapFeeIncomeExpenses(row, transactionsMapped) {
      let trRow = initTrRowObjectStructure_IncomeExpenses();
      trRow.Date = Banana.Converter.toInternalDateFormat(row["Transaction Date"], this.params.dateFormat);
      trRow.DateValue = Banana.Converter.toInternalDateFormat(row["Payout date"], this.params.dateFormat);
      trRow.ExternalReference = row["Transaction Id"];
      trRow.Description = this.texts.fee;
      trRow.Income = "";
      trRow.Expenses = row["Fee"];
      trRow.Account = "";
      trRow.Category = this.params.sumUpFee;
      trRow.Notes = "";

      transactionsMapped.push(trRow);
   }

   mapGrossPaymentDoubleEntry(row, transactionsMapped) {
      let trRow = initTrRowObjectStructure_DoubleEntry();
      trRow.Date = Banana.Converter.toInternalDateFormat(row["Transaction Date"], this.params.dateFormat);
      trRow.DateValue = Banana.Converter.toInternalDateFormat(row["Payout date"], this.params.dateFormat);
      trRow.ExternalReference = row["Transaction Id"];
      trRow.Description = row["Description"];
      trRow.AccountDebit = "";
      trRow.AccountCredit = this.params.sumUpIn;
      trRow.Amount = row["Amount incl. VAT"];
      trRow.Notes = row["Payment method"];

      transactionsMapped.push(trRow);
   }

   mapPayoutDoubleEntry(row, transactionsMapped) {
      let trRow = initTrRowObjectStructure_DoubleEntry();
      trRow.Date = Banana.Converter.toInternalDateFormat(row["Transaction Date"], this.params.dateFormat);
      trRow.DateValue = Banana.Converter.toInternalDateFormat(row["Payout date"], this.params.dateFormat);
      trRow.ExternalReference = row["Transaction Id"];
      trRow.Description = this.texts.bankPayout;
      trRow.AccountDebit = this.params.bankAccount;
      trRow.AccountCredit = "";
      trRow.Amount = row["Payout"];
      trRow.Notes = row["Payout ID"];

      transactionsMapped.push(trRow);
   }

   mapFeeDoubleEntry(row, transactionsMapped) {
      let trRow = initTrRowObjectStructure_DoubleEntry();
      trRow.Date = Banana.Converter.toInternalDateFormat(row["Transaction Date"], this.params.dateFormat);
      trRow.DateValue = Banana.Converter.toInternalDateFormat(row["Payout date"], this.params.dateFormat);
      trRow.ExternalReference = row["Transaction Id"];
      trRow.Description = this.texts.fee;
      trRow.AccountDebit = this.params.sumUpFee;
      trRow.AccountCredit = "";
      trRow.Amount = row["Fee"];
      trRow.Notes = "";

      transactionsMapped.push(trRow);
   }

   mapRefundedTransaction(accoutingType, row, dateValue, transactionsMapped) {
      if (accoutingType == DOUBLE_ENTRY_TYPE) {
         this.mapRefundedDoubleEntry(row, dateValue, transactionsMapped);
      } else if (accoutingType == INCOME_EXPENSES_TYPE) {
         this.mapRefundedIncomeExpenses(row, dateValue, transactionsMapped);
      }
   }

   mapRefundedDoubleEntry(row, dateValue, transactionsMapped) {
      let trRow = initTrRowObjectStructure_DoubleEntry();
      trRow.Date = Banana.Converter.toInternalDateFormat(row["Transaction Date"], this.params.dateFormat);
      trRow.DateValue = Banana.Converter.toInternalDateFormat(dateValue, this.params.dateFormat);
      trRow.ExternalReference = row["Transaction Id"];
      trRow.Description = this.texts.refund;
      trRow.AccountDebit = this.params.sumUpIn;
      trRow.AccountCredit = this.params.bankAccount;
      trRow.Amount = Math.abs(row["Amount incl. VAT"]);
      trRow.Notes = row["Payment method"];
      transactionsMapped.push(trRow);
   }

   mapRefundedIncomeExpenses(row, dateValue, transactionsMapped) {
      let trRow = initTrRowObjectStructure_IncomeExpenses();
      trRow.Date = Banana.Converter.toInternalDateFormat(row["Transaction Date"], this.params.dateFormat);
      trRow.DateValue = Banana.Converter.toInternalDateFormat(dateValue, this.params.dateFormat);
      trRow.ExternalReference = row["Transaction Id"];
      trRow.Description = this.texts.refund;
      trRow.Income = "";
      trRow.Expenses = Math.abs(row["Amount incl. VAT"]);
      trRow.Account = this.params.bankAccount;
      trRow.Category = this.params.sumUpIn;
      trRow.Notes = row["Payment method"];
      transactionsMapped.push(trRow);
   }

   getControlTerms() {
      switch (this.csvLanguage) {
         case "de":
            return this.getControlTermsDE();
         case "fr":
            return this.getControlTermsFR();
         default:
            Banana.console.debug("*.csv headers language not recognized.");
            return {};
      }
   }

   getControlTermsDE() {
      let terms = {};
      terms.paymentStatusFailed = "Fehlgeschlagen";
      terms.paymentStatusCanceled = "Abgebrochen";
      terms.paymentStatusSuccessful = "Erfolgreich";
      terms.paymentStatusPaid = "Gezahlt";
      terms.paymentMethodPos = "POS";
      terms.paymentMethodCash = "CASH";
      terms.paymentTypeTransaction = "Umsatz";
      terms.paymentTypePayout = "Auszahlung";
      return terms;
   }

   getControlTermsEN() {
      let terms = {};
      terms.paymentStatusFailed = "";
      terms.paymentStatusCanceled = "";
      terms.paymentStatusSuccessful = "";
      terms.paymentStatusPaid = "";
      terms.paymentMethodPos = "";
      terms.paymentMethodCash = "";
      terms.paymentTypeTransaction = "";
      terms.paymentTypePayout = "";
      return terms;
   }

   getControlTermsIT() {
      let terms = {};
      terms.paymentStatusFailed = "";
      terms.paymentStatusCanceled = "";
      terms.paymentStatusSuccessful = "";
      terms.paymentStatusPaid = "";
      terms.paymentMethodPos = "";
      terms.paymentMethodCash = "";
      terms.paymentTypeTransaction = "";
      terms.paymentTypePayout = "";
      return terms;
   }

   getControlTermsFR() {
      let terms = {};
      terms.paymentStatusFailed = "";
      terms.paymentStatusCanceled = "";
      terms.paymentStatusSuccessful = "Accepté";
      terms.paymentStatusPaid = "Paid";
      terms.paymentStatusRefunded = "Refund adjustment";
      terms.paymentMethodPos = "POS";
      terms.paymentMethodCash = "";
      terms.paymentMethodEcom = "ECOM";
      terms.paymentTypeTransaction = "Sale";
      terms.paymentTypePayout = "Virement";
      terms.paymentTypeRefunded = "Remboursé";
      return terms;
   }
}

/**
 * SumUp Format 3
 * Nuovo formato di esportazione SumUp (2026), header di esempio:
 * Konto,Zeitstempel,Transaktionscode,Transaktionsart,Status,Referenz,Kartensystem,
 * Letzte 4 Ziffern der Karte,Kartentyp,Zahlungsmethode,Eingabemodus,Autorisierungscode,
 * Beschreibung,Betrag,Gebührenbetrag,Auszahlungsbetrag,Auszahlungsdatum,Auszahlungs-ID
 *
 * Stesso formato in italiano (stesse colonne, stesso ordine):
 * Conto,Timestamp,Codice transazione,Tipo transazione,Stato,Riferimento,Circuito carta,
 * Ultime 4 cifre carta,Finanziamento carta,Metodo di pagamento,Modalità di accesso,
 * Codice di autorizzazione,Descrizione,Importo transazione,Importo commissione,
 * Importo versamento,Data Pagamento,ID Pagamento
 *
 * La logica di classificazione/mapping delle transazioni (payment, payout, refund, cash)
 * è identica al Format 2, quindi viene ereditata senza modifiche.
 */
var SumupFormat3 = class SumupFormat3 extends SumupFormat2 {
    constructor(banDocument, userParam) {
        super(banDocument, userParam);
   }

   getFormattedData(csvData, convertionParam) {
      var columns = getHeaderData(csvData, convertionParam); //array
      var rows = getRowData(csvData, convertionParam); //array of array
      let form = [];
      let convertedColumns = [];

      convertedColumns = this.convertHeaderDe(columns);
      if (convertedColumns.length > 0) {
         loadForm(form, convertedColumns, rows);
         return form;
      }

      convertedColumns = this.convertHeaderIt(columns);
      if (convertedColumns.length > 0) {
         loadForm(form, convertedColumns, rows);
         return form;
      }

      return [];
   }

    /**
     * Converte l'header del nuovo formato DE.
     * Sovrascrive il convertHeaderDe di SumupFormat2 (non lo chiama con super,
     * perché le colonne obbligatorie e i nomi sorgente sono diversi).
     */
   convertHeaderDe(columns) {
      let convertedColumns = [];

      for (var i = 0; i < columns.length; i++) {
         switch (columns[i]) {
               case "Konto":
                  convertedColumns[i] = "Account";
                  break;
               case "Zeitstempel":
                  convertedColumns[i] = "Transaction Date";
                  break;
               case "Transaktionscode":
                  convertedColumns[i] = "Transaction Id";
                  break;
               case "Transaktionsart":
                  convertedColumns[i] = "Payment type";
                  break;
               case "Status":
                  convertedColumns[i] = "Status";
                  break;
               case "Referenz":
                  convertedColumns[i] = "Reference";
                  break;
               case "Kartensystem":
                  convertedColumns[i] = "Card brand";
                  break;
               case "Letzte 4 Ziffern der Karte":
                  convertedColumns[i] = "Last 4 digits";
                  break;
               case "Kartentyp":
                  convertedColumns[i] = "Card type";
                  break;
               case "Zahlungsmethode":
                  convertedColumns[i] = "Payment method";
                  break;
               case "Eingabemodus":
                  convertedColumns[i] = "Entry mode";
                  break;
               case "Autorisierungscode":
                  convertedColumns[i] = "Authorization code";
                  break;
               case "Beschreibung":
                  convertedColumns[i] = "Description";
                  break;
               case "Betrag":
                  convertedColumns[i] = "Amount incl. VAT";
                  break;
               case "Gebührenbetrag":
                  convertedColumns[i] = "Fee";
                  break;
               case "Auszahlungsbetrag":
                  convertedColumns[i] = "Payout";
                  break;
               case "Auszahlungsdatum":
                  convertedColumns[i] = "Payout date";
                  break;
               case "Auszahlungs-ID":
                  convertedColumns[i] = "Payout ID";
                  break;
               default:
                  convertedColumns[i] = columns[i]; // Mantiene il valore originale se non è nella lista
                  break;
         }
      }

      // Nota: "Net amount" NON è più richiesto, perché la colonna "Netto" non esiste
      // più in questo formato. Restano obbligatorie solo le colonne effettivamente
      // usate nella logica di elaborazione.
      if (convertedColumns.indexOf("Transaction Date") < 0
         || convertedColumns.indexOf("Transaction Id") < 0
         || convertedColumns.indexOf("Payment type") < 0
         || convertedColumns.indexOf("Description") < 0
         || convertedColumns.indexOf("Fee") < 0
         || convertedColumns.indexOf("Reference") < 0) {
         return [];
      }

      this.csvLanguage = "de";
      return convertedColumns;
   }

   /**
    * Converte l'header del nuovo formato IT (2026).
    */
   convertHeaderIt(columns) {
      let convertedColumns = [];

      for (var i = 0; i < columns.length; i++) {
         switch (columns[i]) {
               case "Conto":
                  convertedColumns[i] = "Account";
                  break;
               case "Timestamp":
                  convertedColumns[i] = "Transaction Date";
                  break;
               case "Codice transazione":
                  convertedColumns[i] = "Transaction Id";
                  break;
               case "Tipo transazione":
                  convertedColumns[i] = "Payment type";
                  break;
               case "Stato":
                  convertedColumns[i] = "Status";
                  break;
               case "Riferimento":
                  convertedColumns[i] = "Reference";
                  break;
               case "Circuito carta":
                  convertedColumns[i] = "Card brand";
                  break;
               case "Ultime 4 cifre carta":
                  convertedColumns[i] = "Last 4 digits";
                  break;
               case "Finanziamento carta":
                  convertedColumns[i] = "Card type";
                  break;
               case "Metodo di pagamento":
                  convertedColumns[i] = "Payment method";
                  break;
               case "Modalità di accesso":
                  convertedColumns[i] = "Entry mode";
                  break;
               case "Codice di autorizzazione":
                  convertedColumns[i] = "Authorization code";
                  break;
               case "Descrizione":
                  convertedColumns[i] = "Description";
                  break;
               case "Importo transazione":
                  convertedColumns[i] = "Amount incl. VAT";
                  break;
               case "Importo commissione":
                  convertedColumns[i] = "Fee";
                  break;
               case "Importo versamento":
                  convertedColumns[i] = "Payout";
                  break;
               case "Data Pagamento":
                  convertedColumns[i] = "Payout date";
                  break;
               case "ID Pagamento":
                  convertedColumns[i] = "Payout ID";
                  break;
               default:
                  convertedColumns[i] = columns[i]; // Mantiene il valore originale se non è nella lista
                  break;
         }
      }

      if (convertedColumns.indexOf("Transaction Date") < 0
         || convertedColumns.indexOf("Transaction Id") < 0
         || convertedColumns.indexOf("Payment type") < 0
         || convertedColumns.indexOf("Description") < 0
         || convertedColumns.indexOf("Fee") < 0
         || convertedColumns.indexOf("Reference") < 0) {
         return [];
      }

      this.csvLanguage = "it";
      return convertedColumns;
   }

   /**
    * Sovrascrive getControlTerms di SumupFormat2 per aggiungere l'italiano.
    */
   getControlTerms() {
      switch (this.csvLanguage) {
         case "de":
            return this.getControlTermsDE();
         case "it":
            return this.getControlTermsIT();
         default:
            Banana.console.debug("*.csv headers language not recognized.");
            return {};
      }
   }

   /**
     * Sovrascrive getTransactionType per gestire il nuovo status "Geplant"
     * sulle righe di payout: vengono ignorate esplicitamente (non è ancora
     * stato accreditato nulla in banca) invece di finire nel generico "unknown".
     */
   getTransactionType(row) {
      const controlTerms = this.getControlTerms();

      if (!row || typeof row !== "object") {
         return TRANSACTION_TYPE_UNKNOWN;
      }

      const trType = row["Payment type"];
      const trStatus = row["Status"];
      const trPaymentMethod = row["Payment method"];
      const trId = row["Transaction Id"];

      if (!trId || trId.trim() === "") {
         Banana.console.debug("Skipping row with missing Transaction Id.");
         return TRANSACTION_TYPE_IGNORED_MISSING_ID;
      }

      if (this.isCanceledOrFailed(trStatus, controlTerms)) {
         Banana.console.debug("Skipping canceled/failed transaction: " + trId);
         return TRANSACTION_TYPE_IGNORED_CANCELED_OR_FAILED;
      }

      // Payout pianificato ma non ancora accreditato: si ignora finché non
      // passa a "Gezahlt" in un export successivo.
      if (trType === controlTerms.paymentTypePayout
         && controlTerms.paymentStatusPending
         && trStatus === controlTerms.paymentStatusPending) {
         Banana.console.debug("Skipping planned payout not yet credited: " + trId);
         return TRANSACTION_TYPE_IGNORED_PENDING_PAYOUT;
      }

      if (trType === controlTerms.paymentTypeTransaction
         && trStatus === controlTerms.paymentStatusSuccessful
         && (trPaymentMethod === controlTerms.paymentMethodPos
               || trPaymentMethod === controlTerms.paymentMethodEcom)) {
         return TRANSACTION_TYPE_PAYMENT;
      }

      if (trType === controlTerms.paymentTypePayout
         && (trStatus === controlTerms.paymentStatusPaid
               || (controlTerms.paymentStatusRefunded && trStatus === controlTerms.paymentStatusRefunded))) {
         return TRANSACTION_TYPE_PAYOUT;
      }

      if (trType === controlTerms.paymentTypeRefunded) {
         return TRANSACTION_TYPE_REFUND;
      }

      if (trType === controlTerms.paymentTypeTransaction
         && trStatus === controlTerms.paymentStatusSuccessful
         && trPaymentMethod === controlTerms.paymentMethodCash) {
         return TRANSACTION_TYPE_CASH_PAYMENT;
      }

      Banana.console.debug("Transaction type not recognised: " + trId);
      return TRANSACTION_TYPE_UNKNOWN;
   }

   /**
   * Termini di controllo per il nuovo formato DE (2026).
   * Nota: "Zahlung" ha sostituito "Umsatz" come Payment type, ed è stato
   * aggiunto "Geplant" come status intermedio del payout.
   */
   getControlTermsDE() {
        let terms = {};
        terms.paymentStatusFailed = "Fehlgeschlagen";       // da confermare, non presente nel campione
        terms.paymentStatusCanceled = "Abgebrochen";        // da confermare, non presente nel campione
        terms.paymentStatusSuccessful = "Erfolgreich";
        terms.paymentStatusPaid = "Gezahlt";
        terms.paymentStatusPending = "Geplant";
        terms.paymentMethodPos = "POS";                     // da confermare col valore reale ("EAT" anonimizzato)
        terms.paymentMethodCash = "CASH";
        terms.paymentTypeTransaction = "Zahlung";
        terms.paymentTypePayout = "Auszahlung";
        return terms;
   }

   /**
   * Termini di controllo per il nuovo formato IT (2026).
   */
   getControlTermsIT() {
        let terms = {};
        terms.paymentStatusFailed = "Fallita";
        terms.paymentStatusCanceled = "Annullata";
        terms.paymentStatusSuccessful = "Riuscita";
        terms.paymentStatusPaid = "Pagato";
        terms.paymentStatusPending = "Pianificato";         // da confermare, non presente nel campione
        terms.paymentMethodPos = "POS";
        terms.paymentMethodCash = "CASH";                   // da confermare, non presente nel campione
        terms.paymentMethodEcom = "ECOM";
        terms.paymentTypeTransaction = "Pagamento";
        terms.paymentTypePayout = "Versamento";
        terms.paymentTypeRefunded = "Rimborso";             // da confermare, non presente nel campione
        return terms;
   }
}
/**
 * SumUp Format 4
 * Export SumUp (December 2026), separator ";", header:
 * Konto;Zeitstempel;Richtung;Referenz;Transaktionsart;Status;Kartensystem;Letzte 4 Ziffern der Karte;
 * Kartentyp;Zahlungsmethode;Eingabemodus;Autorisierungscode;Beschreibung;Währung;Betrag;Gebührenbetrag;Auszahlungs-ID
 *
 * Data example:
 * user@test.ch;2026-11-06 10:19:21;CREDIT;T1237CCFABC;Zahlung;Erfolgreich;VISA;0000;DEBIT;POS;CONTACTLESS;123456;1 x Getränk 4.50;CHF;4.50;0.07;PAYOUT 123456
 * user@test.ch;2026-11-06 10:25:02;CREDIT;T1237CCFABD;Zahlung;Erfolgreich;;;;CASH;;;1 x Snack 2.50;CHF;2.50;0.00;
 *
 * Differences from Format 3:
 * - there are no more payout rows ("Auszahlung"/"Gezahlt"): each row is a single payment;
 * - "Transaktionscode", "Auszahlungsbetrag" and "Auszahlungsdatum" no longer exist;
 * - "Referenz" is the transaction identifier; "Richtung" and "Währung" are new.
 *
 * Booking rules:
 * - POS/ECOM payment, successful, with "Auszahlungs-ID": paid out to the bank, booked as in Format 2/3
 *   (gross amount, bank payout = Betrag - Gebührenbetrag, fee); Auszahlungs-ID in the notes;
 * - POS/ECOM payment without "Auszahlungs-ID": not yet paid out, ignored;
 * - CASH payment, successful: cash receipt (no fee, no payout);
 * - failed/canceled rows: ignored.
 * The payout date is not available: DateValue is left empty. "Währung" and "Konto" are ignored.
 */
var SumupFormat4 = class SumupFormat4 extends SumupFormat2 {
   constructor(banDocument, userParam) {
      super(banDocument, userParam);
   }

   getFormattedData(csvData, convertionParam) {
      var columns = getHeaderData(csvData, convertionParam); //array
      var rows = getRowData(csvData, convertionParam); //array of array
      let form = [];
      let convertedColumns = [];

      convertedColumns = this.convertHeaderDe(columns);
      if (convertedColumns.length > 0) {
         loadForm(form, convertedColumns, rows);
         return form;
      }

      return [];
   }

   convertHeaderDe(columns) {
      let convertedColumns = [];

      for (var i = 0; i < columns.length; i++) {
         switch (columns[i]) {
            case "Konto":
               convertedColumns[i] = "Account";
               break;
            case "Zeitstempel":
               convertedColumns[i] = "Transaction Date";
               break;
            case "Richtung":
               convertedColumns[i] = "Direction";
               break;
            case "Referenz":
               convertedColumns[i] = "Transaction Id";
               break;
            case "Transaktionsart":
               convertedColumns[i] = "Payment type";
               break;
            case "Status":
               convertedColumns[i] = "Status";
               break;
            case "Kartensystem":
               convertedColumns[i] = "Card brand";
               break;
            case "Letzte 4 Ziffern der Karte":
               convertedColumns[i] = "Last 4 digits";
               break;
            case "Kartentyp":
               convertedColumns[i] = "Card type";
               break;
            case "Zahlungsmethode":
               convertedColumns[i] = "Payment method";
               break;
            case "Eingabemodus":
               convertedColumns[i] = "Entry mode";
               break;
            case "Autorisierungscode":
               convertedColumns[i] = "Authorization code";
               break;
            case "Beschreibung":
               convertedColumns[i] = "Description";
               break;
            case "Währung":
               convertedColumns[i] = "Currency";
               break;
            case "Betrag":
               convertedColumns[i] = "Amount incl. VAT";
               break;
            case "Gebührenbetrag":
               convertedColumns[i] = "Fee";
               break;
            case "Auszahlungs-ID":
               convertedColumns[i] = "Payout ID";
               break;
            default:
               convertedColumns[i] = columns[i]; // Keeps the original value if not in the list
               break;
         }
      }

      if (convertedColumns.indexOf("Transaction Date") < 0
         || convertedColumns.indexOf("Direction") < 0
         || convertedColumns.indexOf("Transaction Id") < 0
         || convertedColumns.indexOf("Payment type") < 0
         || convertedColumns.indexOf("Payment method") < 0
         || convertedColumns.indexOf("Description") < 0
         || convertedColumns.indexOf("Amount incl. VAT") < 0
         || convertedColumns.indexOf("Fee") < 0
         || convertedColumns.indexOf("Payout ID") < 0) {
         return [];
      }

      this.csvLanguage = "de";
      return convertedColumns;
   }

   getControlTerms() {
      switch (this.csvLanguage) {
         case "de":
            return this.getControlTermsDE();
         default:
            Banana.console.debug("*.csv headers language not recognized.");
            return {};
      }
   }

   getControlTermsDE() {
      let terms = {};
      terms.paymentStatusFailed = "Fehlgeschlagen";
      terms.paymentStatusCanceled = "Abgebrochen"; // not present in the sample
      terms.paymentStatusSuccessful = "Erfolgreich";
      terms.paymentMethodPos = "POS";
      terms.paymentMethodCash = "CASH";
      terms.paymentMethodEcom = "ECOM"; // not present in the sample
      terms.paymentTypeTransaction = "Zahlung";
      terms.directionCredit = "CREDIT";
      return terms;
   }

   getTransactionType(row) {
      const controlTerms = this.getControlTerms();

      if (!row || typeof row !== "object") {
         return TRANSACTION_TYPE_UNKNOWN;
      }

      const trType = row["Payment type"];
      const trStatus = row["Status"];
      const trPaymentMethod = row["Payment method"];
      const trDirection = row["Direction"];
      const trId = row["Transaction Id"];
      const payoutId = row["Payout ID"] ? row["Payout ID"].trim() : "";

      if (!trId || trId.trim() === "") {
         Banana.console.debug("Skipping row with missing Transaction Id.");
         return TRANSACTION_TYPE_IGNORED_MISSING_ID;
      }

      if (this.isCanceledOrFailed(trStatus, controlTerms)) {
         Banana.console.debug("Skipping canceled/failed transaction: " + trId);
         return TRANSACTION_TYPE_IGNORED_CANCELED_OR_FAILED;
      }

      if (trType !== controlTerms.paymentTypeTransaction
         || trStatus !== controlTerms.paymentStatusSuccessful
         || trDirection !== controlTerms.directionCredit) {
         Banana.console.debug("Transaction type not recognised: " + trId);
         return TRANSACTION_TYPE_UNKNOWN;
      }

      if (trPaymentMethod === controlTerms.paymentMethodPos
         || trPaymentMethod === controlTerms.paymentMethodEcom) {
         if (!payoutId) {
            // Not yet paid out to the bank: it will be imported with a later export.
            Banana.console.debug("Skipping payment not yet paid out: " + trId);
            return TRANSACTION_TYPE_IGNORED_PENDING_PAYOUT;
         }
         return TRANSACTION_TYPE_PAYOUT;
      }

      if (trPaymentMethod === controlTerms.paymentMethodCash) {
         return TRANSACTION_TYPE_CASH_PAYMENT;
      }

      Banana.console.debug("Transaction type not recognised: " + trId);
      return TRANSACTION_TYPE_UNKNOWN;
   }

   mapTransactionsToImport(processedDataCustom, accoutingType) {
      let transactionsMapped = [];

      for (const operationId in processedDataCustom) {
         const operation = processedDataCustom[operationId];
         if (!operation || !Array.isArray(operation.transactions)) {
            continue;
         }

         for (const row of operation.transactions) {
            switch (row.c_transactionType) {
               case TRANSACTION_TYPE_PAYOUT:
                  this.mapBankPayoutTransactions(accoutingType, this.buildPayoutRow(row), transactionsMapped);
                  break;
               case TRANSACTION_TYPE_CASH_PAYMENT:
                  this.mapCashPaymentTransactions(accoutingType, row, transactionsMapped);
                  break;
               default:
                  break;
            }
         }
      }

      return transactionsMapped;
   }

   /**
    * The payment row is also the payout row: the paid out amount is computed
    * as Amount - Fee, the payout date is not available.
    */
   buildPayoutRow(row) {
      const amount = row["Amount incl. VAT"] || "0";
      const fee = row["Fee"] || "0";
      return Object.assign({}, row, {
         "Payout": Banana.SDecimal.subtract(amount, fee),
         "Payout date": ""
      });
   }
}

/**
 * SumUp Format 1
 * Format example:
 * Data transazione,Codice transazione,Tipo transazione,Riferimento,Causale pagamento,employees.list.columns.status,Importo di fatturazione in uscita,Importo di fatturazione in entrata,Valuta della carta,Importo transazione in uscita,Importo transazione in entrata,Valuta della transazione,Tasso di cambio,Commissione,Saldo disponibile
 * 23/12/2023 09:02,CD4MQ4JRRM,Pagamento online,Test,Test,Approvato,12.08,0.00,EUR,12.08,0.00,EUR,1.00,0.00,4352.16
 * 22/12/2023 13:40,C9E6QPVQW3,Pagamento da SumUp,Test,Test,Pagamento in entrata,0.00,34.35,EUR,0.00,34.35,EUR,1.00,0.00,4364.24
 * 19/12/2023 13:31,CDWM4ZYZXN,Pagamento da SumUp,Test,Test,Pagamento in entrata,0.00,34.32,EUR,0.00,34.32,EUR,1.00,0.00,4329.89
 * 19/12/2023 11:28,CDVYJLP55W,Bonifico bancario in entrata,Test,Test,Approvato,0.00,35.00,EUR,0.00,35.00,EUR,1.00,0.00,4295.57
 * 12/12/2023 13:32,CD27XM6M7G,Pagamento da SumUp,Test,Test,Pagamento in entrata,0.00,53.93,EUR,0.00,53.93,EUR,1.00,0.00,4260.57
 * 08/12/2023 12:18,CD272EWGRR,Bonifico bancario in entrata,Test,Test,Approvato,0.00,75.00,EUR,0.00,75.00,EUR,1.00,0.00,4206.64
 * 07/12/2023 12:44,CDWMXXKEWN,Bonifico bancario in uscita,Test,Test,Approvato,400.00,0.00,EUR,400.00,0.00,EUR,1.00,0.00,4131.64
 * 07/12/2023 09:31,CO3ZNNW5M6,Prelievo allo sportello ATM,Test,Test,Approvato,300.00,0.00,EUR,300.00,0.00,EUR,1.00,0.00,4531.64
 * 
 * We treat this format as a bank statement as it contains both inflows and outflows, fees are set to 0 and there
 * is no information about net or gross amounts.Moreover, looking at the data, seems be transactions related to a bank account.
*/
var SumupFormat1 = class SumupFormat1 extends ImportUtilities {

   constructor(banDocument, userParam) {
      super(banDocument, userParam);

      this.banDoc = banDocument;
      this.decimalSeparator = ".";
      this.params = userParam;
      this.texts = getTexts(banDocument);

   }

   getFormattedData(csvData, convertionParam) {
      var columns = getHeaderData(csvData, convertionParam); //array
      var rows = getRowData(csvData, convertionParam); //array of array
      let form = [];

      columns = this.convertHeaderIt(columns);

      //Load the form with data taken from the array. Create objects
      loadForm(form, columns, rows);

      return form;
   }
   convertHeaderIt(columns) {
      let convertedColumns = [];
      for (var i = 0; i < columns.length; i++) {
         switch (columns[i]) {
            case "Data transazione":
               convertedColumns[i] = "Transaction Date";
               break;
            case "Codice transazione":
               convertedColumns[i] = "Transaction Code";
               break;
            case "Tipo transazione":
               convertedColumns[i] = "Transaction Type";
               break;
            case "Riferimento":
               convertedColumns[i] = "Reference";
               break;
            case "Causale pagamento":
               convertedColumns[i] = "Payment Reason";
               break;
            case "employees_list_columns_status":
               convertedColumns[i] = "Status";
               break;
            case "Importo di fatturazione in uscita":
               convertedColumns[i] = "Billing Amount Out";
               break;
            case "Importo di fatturazione in entrata":
               convertedColumns[i] = "Billing Amount In";
               break;
            case "Valuta della carta":
               convertedColumns[i] = "Card Currency";
               break;
            case "Importo transazione in uscita":
               convertedColumns[i] = "Transaction Amount Out";
               break;
            case "Importo transazione in entrata":
               convertedColumns[i] = "Transaction Amount In";
               break;
            case "Importo":
               convertedColumns[i] = "Amount";
               break;
            case "Valuta della transazione":
               convertedColumns[i] = "Transaction Currency";
               break;
            case "Tasso di cambio":
               convertedColumns[i] = "Exchange Rate";
               break;
            case "Commissione":
               convertedColumns[i] = "Fee";
               break;
            case "Saldo disponibile":
               convertedColumns[i] = "Available Balance";
               break;
            default:
               convertedColumns[i] = columns[i]; // Mantiene il valore originale se non è nella lista
               break;
         }
      }

      // Verifica la presenza delle colonne necessarie per l'elaborazione
      if (convertedColumns.indexOf("Transaction Date") < 0
         || convertedColumns.indexOf("Transaction Code") < 0
         || convertedColumns.indexOf("Reference") < 0) {
         return [];
      }

      return convertedColumns;
   }

   /** Return true if the transactions match this format */
   match(transactionsData) {
      if (transactionsData.length === 0)
         return false;

      for (var i = 0; i < transactionsData.length; i++) {
         var transaction = transactionsData[i];
         var formatMatched = true;

         const transactionDate = transaction["Transaction Date"];

         if (formatMatched && transactionDate &&
            (transactionDate.match(/^[0-9]+\/[0-9]+\/[0-9]+\s[0-9]+\:[0-9]+$/) || // d/m/yyyy h:mm
               transactionDate.match(/^\d{2}\/\d{2}\/\d{2},\s\d{2}:\d{2}$/) || // dd/mm/yy, hh:mm
               transactionDate.match(/^\d{4}-\d{2}-\d{2}$/))) // ISO format: YYYY-MM-DD
            formatMatched = true;
         else
            formatMatched = false;

         if (formatMatched && transaction["Transaction Code"])
            formatMatched = true;
         else
            formatMatched = false;

         if (formatMatched)
            return true;
      }

      return false;
   }

   processTransactions(transactionsData) {
      let accoutingType = this.banDoc.info("Base", "FileTypeGroup");
      let headers = [];
      let objectArrayToCsv = [];
      let processedTrans = {};

      if (accoutingType == INCOME_EXPENSES_TYPE) {
         processedTrans = this.getprocessedTransactions(transactionsData, accoutingType);
         headers = ["Date", "ExternalReference", "Description", "Income", "Expenses", "Account", "Category", "Notes"];
      } else if (accoutingType == DOUBLE_ENTRY_TYPE) {
         processedTrans = this.getprocessedTransactions(transactionsData, accoutingType);
         headers = ["Date", "ExternalReference", "Description", "AccountDebit", "AccountCredit", "Amount", "Notes"];
      }

      objectArrayToCsv = Banana.Converter.objectArrayToCsv(headers, processedTrans, ";");

      return objectArrayToCsv;
   }

   getprocessedTransactions(transactionsData, accoutingType) {

      let transactionsMapped = [];

      if (transactionsData.length === 0)
         return transactionsMapped;

      for (let row of transactionsData) {
         this.mapTransactions(accoutingType, row, transactionsMapped);
      }

      return transactionsMapped;
   }

   mapTransactions(accoutingType, row, transactionsMapped) {
      if (accoutingType == DOUBLE_ENTRY_TYPE) {
         this.mapTransactionsDoubleEntry(row, transactionsMapped);
      } else if (accoutingType == INCOME_EXPENSES_TYPE) {
         this.mapTransactionsIncomeExpenses(row, transactionsMapped);
      }
   }

   mapTransactionsDoubleEntry(row, transactionsMapped) {
      let trRow = initTrRowObjectStructure_DoubleEntry();
      trRow.Date = Banana.Converter.toInternalDateFormat(row["Transaction Date"], this.params.dateFormat);
      trRow.ExternalReference = row["Transaction Code"];
      trRow.Description = this.getDescription(row);
      const amount = this.getAmountToSave(row);
      const isIncome = amount && amount.indexOf("-") < 0;
      if (isIncome) {
         trRow.AccountDebit = this.params.bankAccount;
         trRow.AccountCredit = this.params.sumUpIn;
         trRow.Amount = amount;
      } else {
         trRow.AccountDebit = this.params.sumUpIn;
         trRow.AccountCredit = this.params.bankAccount;
         trRow.Amount = amount.replace("-", "");
      }
      transactionsMapped.push(trRow);
   }

   mapTransactionsIncomeExpenses(row, transactionsMapped) {
      let trRow = initTrRowObjectStructure_IncomeExpenses();
      trRow.Date = Banana.Converter.toInternalDateFormat(row["Transaction Date"], this.params.dateFormat);
      trRow.ExternalReference = row["Transaction Code"];
      trRow.Description = this.getDescription(row);
      const amount = this.getAmountToSave(row);
      const isIncome = amount && amount.indexOf("-") < 0;
      if (isIncome) {
         trRow.Income = amount;
         trRow.Expenses = "";
         trRow.Category = this.params.sumUpIn;
      } else {
         trRow.Income = "";
         trRow.Expenses = amount.replace("-", "");
         trRow.Category = this.params.sumUpIn;
      }
      transactionsMapped.push(trRow);
   }

   getDescription(row) {
      if (!row)
         return "";

      const { "Transaction Type": type, "Reference": ref } = row;

      function clean(value) {
         return value.trim().replace(/\s+/g, " ");
      }

      return [type, ref].filter(value => typeof value === "string" && value.trim() !== "")
         .map(clean)
         .join(", ");
   }

   /**
    * Returns the transaction amount to save, normalized as a signed value.
    *
    * Supported formats:
    * 1. Split columns:
    *    - "Transaction Amount In"
    *    - "Transaction Amount Out"
    *    Income is returned as positive, expense as negative.
    *
    * 2. Single column:
    *    - "Amount"
    *    Returned as is.
    */
   getAmountToSave(row) {
      const hasAmountIn = row.hasOwnProperty("Transaction Amount In");
      const hasAmountOut = row.hasOwnProperty("Transaction Amount Out");
      const hasAmount = row.hasOwnProperty("Amount");

      if (hasAmountIn && hasAmountOut) {
         const amountIn = row["Transaction Amount In"];
         const amountOut = row["Transaction Amount Out"];

         const isAmountInZero = Banana.SDecimal.isZero(amountIn);
         const isAmountOutZero = Banana.SDecimal.isZero(amountOut);

         if (!isAmountInZero && isAmountOutZero)
            return amountIn;

         if (isAmountInZero && !isAmountOutZero)
            return Banana.SDecimal.invert(amountOut);

         Banana.console.debug("Invalid split amount format");
         return "";
      }

      if (hasAmount) {
         return String(row["Amount"]).trim();
      }

      Banana.console.debug("Amount type undefined");
      return "";
   }
}

function initTrRowObjectStructure_DoubleEntry() {
   let trRow = {};

   trRow.Date = "";
   trRow.DateValue = "";
   trRow.ExternalReference = "";
   trRow.Description = "";
   trRow.AccountDebit = "";
   trRow.AccountCredit = "";
   trRow.Amount = "";
   trRow.Notes = "";

   return trRow;
}

function initTrRowObjectStructure_IncomeExpenses() {
   let trRow = {};

   trRow.Date = "";
   trRow.DateValue = "";
   trRow.ExternalReference = "";
   trRow.Description = "";
   trRow.Income = "";
   trRow.Expenses = "";
   trRow.Account = "";
   trRow.Category = "";
   trRow.Notes = "";

   return trRow;
}


function settingsDialog(banDoc) {

   let dialogParam = {};
   let savedDlgParam = Banana.document.getScriptSettings("sumupImportDlgParams");
   if (savedDlgParam.length > 0) {
      let parsedParam = JSON.parse(savedDlgParam);
      if (parsedParam) {
         dialogParam = parsedParam;
      }
   }

   //Verify Params.
   verifyParam(dialogParam);
   //Settings dialog
   var dialogTitle = 'Settings';
   var pageAnchor = 'sumupImportDlgParams';
   var convertedParam = {};

   convertedParam = convertParam(banDoc, dialogParam);
   if (!Banana.Ui.openPropertyEditor(dialogTitle, convertedParam, pageAnchor))
      return false;
   for (var i = 0; i < convertedParam.data.length; i++) {
      // Read values to dialogparam (through the readValue function)
      if (typeof (convertedParam.data[i].readValue) == "function")
         convertedParam.data[i].readValue();
   }
   //set the parameters
   let paramToString = JSON.stringify(dialogParam);
   Banana.document.setScriptSettings("sumupImportDlgParams", paramToString);
   return dialogParam;
}

function initParam() {
   var params = {};

   params.dateFormat = "yyyy-mm-dd";
   params.bankAccount = ""; // Bank account
   params.sumUpIn = ""; // Revenues account.
   params.cashAccount = ""; // Cash account
   params.sumUpFee = ""; // Costs account.

   return params;

}

function convertParam(banDoc, userParam) {
   var paramList = {};
   let texts = getTexts(banDoc);
   var defaultParam = initParam();
   paramList.version = '1.0';
   paramList.data = [];

   var param = {};
   param.name = 'dateformat';
   param.title = texts.dateFormat;
   param.type = 'string';
   param.value = userParam.dateFormat ? userParam.dateFormat : '';
   param.defaultvalue = defaultParam.dateFormat;
   param.readValue = function () {
      userParam.dateFormat = this.value;
   }
   paramList.data.push(param);

   var param = {};
   param.name = BANK_ACCOUNT;
   param.title = texts.sumUpAccount;
   param.type = 'string';
   param.value = userParam.bankAccount ? userParam.bankAccount : '';
   param.defaultvalue = defaultParam.bankAccount;
   param.readValue = function () {
      userParam.bankAccount = this.value;
   }
   paramList.data.push(param);

   var param = {};
   param.name = SUMUP_IN;
   param.title = texts.sumUpIn;
   param.type = 'string';
   param.value = userParam.sumUpIn ? userParam.sumUpIn : '';
   param.defaultvalue = defaultParam.sumUpIn;
   param.readValue = function () {
      userParam.sumUpIn = this.value;
   }
   paramList.data.push(param);

   var param = {};
   param.name = CASH_ACCOUNT;
   param.title = texts.sumUpCash;
   param.type = 'string';
   param.value = userParam.cashAccount ? userParam.cashAccount : '';
   param.defaultvalue = defaultParam.cashAccount;
   param.readValue = function () {
      userParam.cashAccount = this.value;
   }
   paramList.data.push(param);

   var param = {};
   param.name = SUMUP_FEE;
   param.title = texts.sumUpFee;
   param.type = 'string';
   param.value = userParam.sumUpFee ? userParam.sumUpFee : '';
   param.defaultvalue = defaultParam.sumUpFee;
   param.readValue = function () {
      userParam.sumUpFee = this.value;
   }
   paramList.data.push(param);

   return paramList;
}

function verifyParam(dialogParam) {

   let defaultParam = initParam();

   if (!dialogParam.dateFormat) {
      dialogParam.dateFormat = defaultParam.dateFormat;
   }
   if (!dialogParam.bankAccount) {
      dialogParam.bankAccount = defaultParam.bankAccount;
   }
   if (!dialogParam.cashAccount) {
      dialogParam.cashAccount = defaultParam.cashAccount;
   }
   if (!dialogParam.sumUpIn) {
      dialogParam.sumUpIn = defaultParam.sumUpIn;
   }
   if (!dialogParam.sumUpFee) {
      dialogParam.sumUpFee = defaultParam.sumUpFee;
   }
}

function validateParams(params) {

   let banDoc = Banana.document;

   if (!banDoc)
      return false;

   let texts = getTexts(banDoc);
   for (var i = 1; i < params.data.length; i++) { // We skip the first one as it is the date format.
      if (!params.data[i].value) {
         params.data[i].errorMsg = texts.accountMissing;
         return false;
      } else if (!accountExists(banDoc, params.data[i].value)) {
         params.data[i].errorMsg = texts.accountErrorMsg + ": " + params.data[i].value;
         return false;
      }
   }
   return true;
}

function accountExists(banDoc, account) {
   let accoutingType = banDoc.info("Base", "FileTypeGroup");

   if (banDoc && account) {
      let accountsTable = banDoc.table(ACCOUNTS_TABLE);
      if (!accountsTable)
         return false;
      //check in the chart of accounts.
      for (var i = 0; i < accountsTable.rowCount; i++) {
         var tRow = accountsTable.row(i);
         // Check if the account is present in the chart of accounts.
         if (account == tRow.value(ACCOUNT_COLUMN)) {
            return true;
         }
      }
      //check also in the category table
      if (accoutingType == INCOME_EXPENSES_TYPE) {
         let categoriesTable = banDoc.table(CATEGORIES_TABLE);
         for (var i = 0; i < categoriesTable.rowCount; i++) {
            var tRow = categoriesTable.row(i);
            // Check if the account is present in the chart of accounts.
            if (account == tRow.value(CATEGORY_COLUMN)) {
               return true;
            }
         }
      }
   }
   return false;

}

function getTexts(banDocument) {

   let lang = getLang(banDocument);

   if (lang == "")
      return lang;

   switch (lang) {
      case 'de':
         return getTextsDe();
      case 'it':
         return getTextsIt();
      case 'fr':
         return getTextsFr();
      case 'en':
      default:
         return getTextsEn();
   }
}

function getTextsDe() {
   let texts = {};

   texts.dateFormat = "Datumsformat";
   texts.bankPayout = "Bankauszahlung";
   texts.sumUpAccount = "Bankkonto";
   texts.sumUpIn = "SumUp-Ertragskonto";
   texts.sumUpCash = "Kassenkonto";
   texts.sumUpFee = "SumUp-Gebührenkonto";
   texts.accountMissing = "Fehlendes Konto";
   texts.accountErrorMsg = "Dieses Konto existiert nicht in Ihrem Kontenplan";
   texts.net = "Netto";
   texts.fee = "Gebühr";
   texts.refund = "Rückerstattung";


   return texts;
}

function getTextsIt() {
   let texts = {};

   texts.dateFormat = "Formato data";
   texts.bankPayout = "Pagamento alla banca";
   texts.sumUpAccount = "Conto bancario";
   texts.sumUpIn = "Conto entrate Sumup";
   texts.sumUpCash = "Conto cassa";
   texts.sumUpFee = "Conto commissione SumUp";
   texts.accountMissing = "Conto mancante";
   texts.accountErrorMsg = "Questo conto non esiste nel tuo piano dei conti";
   texts.net = "Netto";
   texts.fee = "Commissione";
   texts.refund = "Rimborso";


   return texts;
}

function getTextsFr() {
   let texts = {};

   texts.dateFormat = "Format de date";
   texts.bankPayout = "Paiement bancaire";
   texts.sumUpAccount = "Compte bancaire";
   texts.sumUpIn = "Compte des recettes SumUp";
   texts.sumUpCash = "Compte de caisse";
   texts.sumUpFee = "Compte des frais SumUp";
   texts.accountMissing = "Compte manquant";
   texts.accountErrorMsg = "Ce compte n'existe pas dans votre plan comptable";
   texts.net = "Net";
   texts.fee = "Frais";
   texts.refund = "Remboursement";

   return texts;
}

function getTextsEn() {
   let texts = {};

   texts.dateFormat = "Date format";
   texts.bankPayout = "Bank payout";
   texts.sumUpAccount = "Bank account";
   texts.sumUpIn = "SumUp income account";
   texts.sumUpCash = "Cash account";
   texts.sumUpFee = "SumUp fee account";
   texts.accountMissing = "Missing account";
   texts.accountErrorMsg = "This account does not exists in your chart of accounts";
   texts.net = "Net";
   texts.fee = "Fee";
   texts.refund = "Refund";

   return texts;
}

function getLang(banDocument) {
   let lang = 'en';
   if (banDocument)
      lang = banDocument.locale;
   else if (Banana.application.locale)
      lang = Banana.application.locale;
   if (lang.length > 2)
      lang = lang.substr(0, 2);
   return lang;
}


function defineConversionParam(inData) {

   var inData = Banana.Converter.csvToArray(inData);
   var header = String(inData[0]);
   var convertionParam = {};
   /** SPECIFY THE SEPARATOR AND THE TEXT DELIMITER USED IN THE CSV FILE */
   convertionParam.format = "csv"; // available formats are "csv", "html"
   //get text delimiter
   convertionParam.textDelim = '"';
   // get separator
   if (header.indexOf(';') >= 0) {
      convertionParam.separator = ';';
   } else {
      convertionParam.separator = ',';
   }

   /** SPECIFY AT WHICH ROW OF THE CSV FILE IS THE HEADER (COLUMN TITLES)
   We suppose the data will always begin right away after the header line */
   convertionParam.headerLineStart = 0;
   convertionParam.dataLineStart = 1;

   /** SPECIFY THE COLUMN TO USE FOR SORTING
   If sortColums is empty the data are not sorted */
   convertionParam.sortColums = ["Date", "Doc"];
   convertionParam.sortDescending = false;

   return convertionParam;
}

function getHeaderData(csvData, convertionParam) {
   var headerData = csvData[convertionParam.headerLineStart];
   // we make a copy of the array
   let headerDataCopy = [...headerData];
   for (var i = 0; i < headerDataCopy.length; i++) {

      headerDataCopy[i] = headerDataCopy[i].trim();

      if (!headerDataCopy[i]) {
         headerDataCopy[i] = i;
      }
   }
   return headerDataCopy;
}

function getRowData(csvData, convertionParam) {
   var rowData = [];
   for (var i = convertionParam.dataLineStart; i < csvData.length; i++) {
      rowData.push(csvData[i]);
   }
   return rowData;
}

//The purpose of this function is to load all the data (titles of the columns and rows) and create a list of objects.
//Each object represents a row of the csv file
function loadForm(form, columns, rows) {
   var obj = new Object;

   for (var j = 0; j < rows.length; j++) {
      var obj = {};

      for (var i = 0; i < columns.length; i++) {
         obj[columns[i]] = rows[j][i];
      }
      form.push(obj);
   }
}