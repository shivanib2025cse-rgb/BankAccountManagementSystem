# Bank Account Management System (NovaBank)
### Full-Stack DBMS & OOP System with Modern Web Frontend & REST Backend

A complete, production-ready full-stack banking platform built with **Java (JDK 21/27)**, **PostgreSQL (Supabase)**, and a **Modern Responsive Web Frontend (HTML5/CSS3/Vanilla ES6+)**. The project combines enterprise DBMS principles (Stored Procedures, Triggers, Views, Transactions) with core OOP design (Inheritance, Polymorphism, Abstraction, Encapsulation) and provides both a **Web UI Dashboard** and a **Console CLI**.

**🔗 Live demo:** https://bankaccountmanagementsystem.onrender.com/  
*(Hosted on Render's free plan, so the first load after a quiet spell can take 30–60 seconds.)*

**Demo sign-in:** `alice` / `Alice@12345` (customer) or `admin` / `Admin@12345` (admin)

---

## 🚀 Quick Start (One-Click Launch)

### Option 1: Run the Modern Web Dashboard (Recommended)
Double-click `run_server.bat` in Windows Explorer or run from PowerShell:
```powershell
.\run_server.bat
```
*(Or in PowerShell: `.\run_server.ps1`)*

- Automatically compiles all Java classes.
- Launches the embedded HTTP server on `http://localhost:8080`.
- Automatically opens your default web browser to the modern dashboard!
- Automatically connects to the Supabase PostgreSQL database, or activates seamless In-Memory Simulation if the database is offline.

### Option 2: Run the Classic Console CLI
Double-click `run_cli.bat` or run:
```powershell
.\run_cli.bat
```
*(Or compile manually: `javac -cp "lib/postgresql-42.7.4.jar;." *.java` followed by `java -cp ".;lib/postgresql-42.7.4.jar" Main`)*

---

## 🏛 Architecture & System Design

```
+--------------------------------------------------------------------------------+
|                        FRONTEND (Web Client - Single Page App)                 |
|  - Modern Fintech UI Dashboard (Dark / Light Theme Toggle)                    |
|  - Real-time Account Overview, Passbook Modal, Mini-Statement Viewer          |
|  - Transfer Portal (sp_transfer_funds), Loan Application (trg_check_loan)      |
|  - Branch Performance Analytics (GROUP BY aggregation charts)                 |
+--------------------------------------------------------------------------------+
                                       |
                                       | JSON REST API / Static Assets (Port 8080)
                                       v
+--------------------------------------------------------------------------------+
|                     BACKEND (Java SE HttpServer & REST Controllers)            |
|  BankServer.java: High-performance embedded HTTP server with thread pool      |
|  JsonUtil.java: Lightweight zero-dependency JSON serializer & parser          |
+--------------------------------------------------------------------------------+
                                       |
                                       v
+--------------------------------------------------------------------------------+
|                         SERVICE & RESILIENCE LAYER                             |
|  BankDataService.java: Auto-detects the PostgreSQL database or runs resilient  |
|                        In-Memory Simulation initialized with schema.sql seed.  |
+--------------------------------------------------------------------------------+
                                       |
                                       v
+--------------------------------------------------------------------------------+
|                           DOMAIN OOP MODEL & DAO                               |
|  - Account.java (Abstract Base Class)                                         |
|    |-- SavingsAccount.java (Min balance Rs. 1000, 4% interest per annum)       |
|    \-- CurrentAccount.java (Overdraft limit Rs. 10,000, 0% interest)          |
|  - Customer.java, Branch.java, Loan.java, Transaction.java                     |
|  - BankDAO.java: Executes JDBC statements, transactions, calls procedures      |
|  - DBConnection.java: Manages JDBC connections to PostgreSQL (Supabase)        |
+--------------------------------------------------------------------------------+
                                       |
                                       v
+--------------------------------------------------------------------------------+
|                    POSTGRESQL RELATIONAL DATABASE (SUPABASE)                   |
|  - Tables: customer, branch, account, transactions, loan                       |
|  - Triggers: trg_log_transaction (auto audit), trg_check_loan (validation)    |
|  - Stored Functions: sp_transfer_funds (ACID), sp_mini_statement               |
|  - View: customer_account_view (JOIN query)                                   |
+--------------------------------------------------------------------------------+
```

---

## 🌐 REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Returns server health and database connection status |
| `POST` | `/api/health` | Triggers a database reconnect test |
| `GET` | `/api/stats` | Returns aggregated KPI metrics for the dashboard |
| `GET` | `/api/accounts` | Lists all accounts with joined customer & branch info |
| `GET` | `/api/accounts/{accNo}` | Returns detailed passbook info for an account |
| `POST` | `/api/accounts` | Opens new account (`SAVINGS` or `CURRENT`) |
| `POST` | `/api/accounts/{accNo}/status` | Updates account status (`ACTIVE`, `FROZEN`, `CLOSED`) |
| `POST` | `/api/accounts/{accNo}/deposit` | Deposits cash; DB trigger auto-records ledger |
| `POST` | `/api/accounts/{accNo}/withdraw` | Polymorphic withdrawal with rule validation |
| `POST` | `/api/accounts/{accNo}/interest` | Calculates & applies annual interest dynamically |
| `GET` | `/api/accounts/{accNo}/statement`| Fetches last 10 transactions via `sp_mini_statement` |
| `POST` | `/api/transfer` | Executes atomic fund transfer via `sp_transfer_funds` |
| `GET` | `/api/fds` | Lists all fixed deposits with projected yields |
| `POST` | `/api/fds` | Opens fixed deposit with quarterly compounding |
| `POST` | `/api/fds/{id}/close` | Premature or maturity liquidation of fixed deposit |
| `GET` | `/api/loans` | Lists all loan applications with applicant & branch info |
| `POST` | `/api/loans` | Submits loan application; validated by `trg_check_loan` |
| `POST` | `/api/loans/{id}/status` | Manager approval or rejection of loan application |
| `POST` | `/api/loans/{id}/pay` | Pays loan EMI / installment from selected account |
| `GET` | `/api/customers` | Lists all registered customers |
| `POST` | `/api/customers` | Registers a new customer |
| `GET` | `/api/customers/{id}/portfolio` | Comprehensive Customer 360° Financial Portfolio |
| `POST` | `/api/customers/{id}/update` | Updates customer contact & KYC profile |
| `GET` | `/api/branches` | Lists all bank branches with IFSC codes |
| `POST` | `/api/branches` | Adds a new bank branch |
| `GET` | `/api/branches/report` | Returns SQL `GROUP BY` aggregate branch report |
| `GET` | `/api/transactions` | Returns recent bank-wide audit transactions |
| `GET` | `/api/transactions/csv` | Exports transaction ledger directly as downloadable CSV |

---

## 🛠 Tech Stack & Setup Guide

### 1. Prerequisites
- **JDK 17 or later** (Embedded Oracle JDK 27 is also included in `lib/oracleJdk-27`)
- **A Supabase project** (free tier is enough). Supabase runs PostgreSQL.
- **PostgreSQL JDBC driver**: download `postgresql-42.7.4.jar` from https://jdbc.postgresql.org/download/ and put it in the `lib/` folder

### 2. Database Setup (Supabase)
1. In Supabase, open **SQL Editor → New query**, paste all of `schema.sql` and click **Run**. This creates the tables, view, triggers, functions and sample data. Running it again resets everything.
2. Click **Connect** in the Supabase dashboard and choose **Session pooler** to get the host and user name.
3. Set these environment variables before starting the application (the app has no checked-in credential defaults):
   ```powershell
   $env:DB_URL = "jdbc:postgresql://aws-0-ap-south-1.pooler.supabase.com:5432/postgres?sslmode=require"
   $env:DB_USER = "postgres.YOUR_PROJECT_REF"
   $env:DB_PASSWORD = "YOUR_DATABASE_PASSWORD"
   ```

The original MySQL version of the schema is kept in `schema_mysql.sql` for reference.

### 3. Compilation & Execution
Simply run:
```powershell
.\run_server.bat
```
The server will start on port `8080` and the browser will open automatically.

### 4. Deploying Online (Render)
The repo includes a `Dockerfile`, so it can be deployed as a Docker web service:
1. On [render.com](https://render.com), choose **New → Web Service** and select this repository.
2. Set **Language** to **Docker** and pick the **Free** instance type.
3. Add the environment variables `DB_URL`, `DB_USER` and `DB_PASSWORD` (same values as above).
4. Click **Deploy Web Service**. Render builds the app and gives you a public URL.

Every push to `main` redeploys the app automatically.

---

## 🖥 Sample Console Run

```text
=================================================
   WELCOME TO BANK ACCOUNT MANAGEMENT SYSTEM    
=================================================

---------------- MAIN MENU ----------------
1.  Add Customer
2.  Add Branch
3.  Open Account (Savings / Current)
4.  Deposit
5.  Withdraw
6.  Transfer Funds (Stored Procedure)
7.  Mini Statement (Stored Procedure)
8.  View Account Details (View / Join Query)
9.  Apply for Loan (Trigger Validation)
10. View Customer Loans
11. Add Yearly Interest (Polymorphism)
12. Branch Report (Group By Aggregate Query)
0.  Exit
-------------------------------------------
Enter your choice (0-12): 8
Enter Account No: 1001

================ ACCOUNT DETAILS ================
Account No     : 1001
Account Type   : SAVINGS
Current Balance: Rs. 5000.00
Date Opened    : 2026-10-07
Customer ID    : 1
Customer Name  : Alice Smith
Phone          : 9876543210
Email          : alice@example.com
Branch ID      : 1
Branch Name    : Main Branch
IFSC Code      : BANK0001001
==================================================

Enter your choice (0-12): 6
Enter Source Account No: 1001
Enter Target Account No: 1002
Enter Transfer Amount (Rs.): 1000.00

[RESULT] SUCCESS: Fund transfer completed successfully.

Enter your choice (0-12): 9
Enter Customer ID: 999
Enter Branch ID: 1
Enter Loan Type (e.g., PERSONAL, HOME, CAR): HOME
Enter Loan Amount (Rs.): 50000.00
Enter Annual Interest Rate (%): 8.5

[LOAN APPLICATION REJECTED BY TRIGGER]
Reason: Loan rejection: Customer has no active account in the bank.
```

---

## 📐 Textual UML Class Diagram

```text
                       +-----------------------------------+
                       |         <<abstract>>              |
                       |             Account               |
                       +-----------------------------------+
                       | - accountNo : int                 |
                       | - customerId : int                |
                       | - branchId : int                  |
                       | - balance : double                |
                       | - openedOn : LocalDate            |
                       +-----------------------------------+
                       | + deposit(amount: double) : void  |
                       | + withdraw(amount: double)* : void|
                       | + calculateInterest()* : double   |
                       | + getType()* : String             |
                       +-----------------------------------+
                                         ^
                                         |
               +-------------------------+-------------------------+
               |                                                   |
+------------------------------+                   +------------------------------+
|        SavingsAccount        |                   |        CurrentAccount        |
+------------------------------+                   +------------------------------+
| - MINIMUM_BALANCE : double   |                   | - OVERDRAFT_LIMIT : double   |
| - INTEREST_RATE : double     |                   +------------------------------+
+------------------------------+                   | + withdraw(amount)           |
| + withdraw(amount)           |                   | + calculateInterest()        |
| + calculateInterest()        |                   | + getType()                  |
| + getType()                  |                   +------------------------------+
+------------------------------+

+--------------------+     +--------------------+     +--------------------+     +--------------------+
|      Customer      |     |       Branch       |     |    Transaction     |     |        Loan        |
+--------------------+     +--------------------+     +--------------------+     +--------------------+
| - customerId : int |     | - branchId : int   |     | - txnId : int      |     | - loanId : int     |
| - name : String    |     | - branchName: String|     | - accountNo : int  |     | - customerId : int |
| - phone : String   |     | - ifscCode : String|     | - txnType : String |     | - branchId : int   |
| - email : String   |     | - city : String    |     | - amount : double  |     | - loanType : String|
| - address : String |     +--------------------+     | - txnDate:Timestamp|     | - amount : double  |
+--------------------+                                | - balanceAfter:dbl |     | - interestRate:dbl |
                                                      +--------------------+     | - status : String  |
                                                                                 +--------------------+

+-------------------------------------+
|        DBConnection                 |
+-------------------------------------+
| + getConnection() : Connection      |
+-------------------------------------+
                  ^
                  | uses
+-------------------------------------+
|          BankDAO                    |
+-------------------------------------+
| + addCustomer(...)                  |
| + addBranch(...)                    |
| + openAccount(...)                  |
| + deposit(...)                      |
| + withdraw(...)                     |
| + transferFunds(...)                |
| + getMiniStatement(...)             |
| + getAccountDetailsView(...)        |
| + applyLoan(...)                    |
| + getCustomerLoans(...)             |
| + applyYearlyInterest(...)          |
| + getBranchReport(...)              |
+-------------------------------------+
                  ^
                  | uses
+-------------------------------------+
|           Main                      |
+-------------------------------------+
| + main(args: String[])              |
| - printMenu()                       |
+-------------------------------------+
```

---

## 🔗 Concept Mapping Table

| Concept Category | Specific Feature / Requirement | File Implementation Location | Technical Explanation |
|---|---|---|---|
| **OOP - Abstraction** | Abstract class & methods | `Account.java` | Defines abstract base class `Account` with abstract methods `withdraw()`, `calculateInterest()`, and `getType()`. |
| **OOP - Inheritance** | Concrete subclasses | `SavingsAccount.java`, `CurrentAccount.java` | Both subclasses inherit common fields and methods from `Account`. |
| **OOP - Polymorphism** | Dynamic Method Dispatch | `BankDAO.java`, `Main.java` | Calls `account.withdraw()` and `account.calculateInterest()` through base `Account` references without checking types with `if/else`. |
| **OOP - Encapsulation** | Private fields & getters/setters | All Model Classes (`Account.java`, `Customer.java`, etc.) | All instance fields are marked `private` and accessed strictly via getters and deposit/withdraw methods. |
| **OOP - Custom Exception** | Domain exception handling | `InsufficientFundsException.java` | Thrown when minimum balance or overdraft limits are breached. |
| **DBMS - Trigger 1** | Automatic transaction logging | `schema.sql` (`trg_log_transaction`) | `AFTER UPDATE ON account` trigger automatically records transaction rows into `transactions` table when balance changes. |
| **DBMS - Trigger 2** | Pre-insertion business validation | `schema.sql` (`trg_check_loan`) | `BEFORE INSERT ON loan` trigger raises `SIGNAL SQLSTATE '45000'` if loan amount is non-positive or customer lacks an account. |
| **DBMS - Stored Procedure 1** | Atomic fund transfer | `schema.sql` (`sp_transfer_funds`) | Uses `START TRANSACTION`, `COMMIT`, `ROLLBACK`, and row locking (`FOR UPDATE`). Called via `CallableStatement` in `BankDAO.java`. |
| **DBMS - Stored Procedure 2** | Mini statement generation | `schema.sql` (`sp_mini_statement`) | Returns top 10 transactions. Called via `CallableStatement` in `BankDAO.java`. |
| **DBMS - View** | Consolidated account view | `schema.sql` (`customer_account_view`) | Joins `customer`, `account`, and `branch`. Queried in `BankDAO.java` (`getAccountDetailsView`). |
| **DBMS - Prepared Statements** | SQL injection prevention | `BankDAO.java` | All DML/DQL queries use parameter binding (`?`) with `PreparedStatement`. |
| **DBMS - Aggregation & Join** | Analytical branch report | `BankDAO.java` (`getBranchReport`) | Uses `LEFT JOIN`, `COUNT()`, `SUM()`, and `GROUP BY b.branch_id, b.branch_name`. |

---

## Dashboard feature grid (MagicBento)

The "Explore NovaBank" grid on the dashboard is the [React Bits MagicBento](https://reactbits.dev/components/magic-bento) component (JS + CSS variant).
Its source lives in `frontend/`, and the built files are committed in `web/bento/`, so the Java server and Docker/Render need no Node.js.
After editing `frontend/src/main.jsx` (card titles, links) or the component, rebuild with:

```bash
cd frontend
npm install
npm run build   # writes web/bento/bento.js and bento.css
```
