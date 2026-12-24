# Specaura accounts and clinic walkthrough

Open [Specaura](http://127.0.0.1:5183/) with the clinic services running. The local setup creates two sample customers and eight staff accounts. Enter the username exactly as shown.

## Passwords and staff codes

Open the project’s private `.env` file on the machine that created the database. Copy the value after the equals sign for the matching password entry. Passwords are generated separately for each installation.

| Username | Password entry | Authenticator setup entry | Workspace |
| --- | --- | --- | --- |
| `customer` | `PASS_customer` | None | Browse, try on frames, compare, save preferences and track orders |
| `guest2` | `PASS_guest2` | None | Independent customer for account switching |
| `clinical` | `PASS_clinical` | `MFA_clinical` | Review and correct prescriptions, update materials, record approved certificates |
| `cashier` | `PASS_cashier` | `MFA_cashier` | Record cash installments and link sandbox payment intents |
| `inventory` | `PASS_inventory` | `MFA_inventory` | Receive stock and prepare allocated orders |
| `quality` | `PASS_quality` | `MFA_quality` | Inspect prepared orders and approve quality |
| `release` | `PASS_release` | `MFA_release` | Verify collection credentials and release settled orders |
| `service` | `PASS_service` | `MFA_service` | Record post-pickup services |
| `admin` | `PASS_admin` | `MFA_admin` | Assign staff to patients, manage review policy and view alerts |
| `export` | `PASS_export` | `MFA_export` | Download aggregate order totals as CSV |

### First staff sign-in

1. In your authenticator app, add an account using a manual setup key. Use a descriptive label such as **Specaura clinical**.
2. Copy the corresponding `MFA_` value into the authenticator’s secret key field. Choose time-based TOTP, six digits, 30 seconds and SHA-1 if prompted.
3. Select **Staff** in Specaura. Enter the staff ID, matching password and the current six-digit code shown by the authenticator. Each role has a separate setup key.
4. A successful sign-in uses that code once. For a second sign-in, wait for the next code. If verification fails, check the account label and automatic time settings on both devices.

Keep passwords, setup keys and recovery data private. This guide can be shared without disclosing their values.

### New customers

Select **Create customer account**. Pick a case-sensitive username with 3–48 letters, digits or underscores. Enter a password of at least 12 characters and confirm it. Registration signs you in and creates your own patient record. Return through **Customer** using your username and password. A customer account cannot grant staff privileges.

Local synthetic mode assigns the clinical, cashier, inventory, quality, release and service sample staff to new customers. An administrator can change this in **Assignments**. Outside synthetic mode, the administrator assigns staff explicitly. Sign out before switching users on a shared device.

## Follow an order

1. As a customer, select up to four frames. Choose a frame and lens option under **Compare**, then **Continue**. Note the short order ID in **My orders**.
2. For prescription lenses, **clinical** selects the patient and order, enters the reviewed sphere values and confirms approval. Frame-only orders skip this step.
3. The customer accepts the final quote in **My orders**. The **cashier** records the payment. Stock is allocated when verified payments reach half the total.
4. **inventory** confirms preparation. **quality** completes the inspection checklist. **cashier** records the remaining balance.
5. At pickup the customer requests a collection code from **My orders**. It expires after five minutes. **release** enters that code and confirms the handover. The staff authenticator code is only used at sign-in.
6. For a correction before release, use **clinical** to correct the prescription. The Security view shows which reviews need repeating. Prior payments remain in the ledger. Request a fresh collection code after the reviews.
7. After pickup **service** can record adjustments or repairs. Customers can review these entries and certificates in order history.

Use **Refresh** after another role updates a record. Sessions last 30 minutes. For service startup, sandbox configuration and recovery see the [clinic guide](server/README.md).