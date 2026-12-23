# Changelog

All notable changes to the [Accounting Automatic Corrections](https://www.banana.ch/apps/en/node/9761) extension are documented in this file.

## 2026-12-23:
- Fixed: missing exercises no longer overwrite the student's first transaction; scores are now written even if the settings were never opened; Cancel in File Preparation no longer marks the file as a student file; teacher accounts are checked against the teacher's chart of accounts; currency points are ignored in files without multi-currency; criteria worth 0 points no longer generate notes (except accounts); extra student transactions are always shown in red; decimal comma accepted in scores; corrected German texts in the settings; unique ID for the "Delete the corrections" script.

## 2026-12-09
- Updated transactions in the testcases.
- Tests: ~2 minutes to run.

## 2026-01-14
- Added an option to calculate amount errors only when both debit and credit accounts are correct.
- Tests: ~28 minutes ro run (without added option).

## 2025-10-07
- Added a priority score for transaction matching.
- Added handling for the number of student transactions.
- Added tests for all parameter and file combinations (large test suite, ~6 minutes to run).
- Updated tests.

## 2025-08-19
- Updated texts in settings.
- Added support for decimal scores.

## 2025-07-29
- Added tests for new functionalities.

## 2025-07-02
- Added VAT and multi-currency checks.
- Added chart of accounts validation.
- Added the choice between preparing a student file or a teacher file.
- Modified all templates (deletion and creation of custom columns).

## 2025-02-27
- Added the File Preparation function.
- Modified XML column names and updated the Section column.
- Updated tests.
- Renamed the extension to *Accounting Automatic Corrections*.

## 2025-02-06
- Added tests.
- Modified settings and texts.
- Renamed the extension to *Accounting Teaching Assistant*.

## 2025-01-30
- Added the ability to set custom scores for date, debit account, credit account, and amount.
- Added an option to assign zero points if either accounting account is incorrect.
- Added an option to correct without assigning any score.
- Indicated how to distinguish the student file from the teacher file.
- Locked settings in the student file and added restrictions for workflows other than importing the teacher file into the student file.
- Added the ability to recalculate the total after the teacher modifies the score.
- Added a link to the documentation page.

## 2024-04-23
- Released the new BETA extension for correcting double-entry accounting exercises. 