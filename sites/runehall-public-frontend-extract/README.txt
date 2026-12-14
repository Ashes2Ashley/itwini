RUNEHALL / RH420 LOGIN + CASHIER FILE MAP

index.html
- Root SPA HTML shell.

index.19892773.css
- Main compiled CSS bundle. Login, account, cashier, deposit, withdrawal, vault, and transaction styling are in this shared CSS file; there are no separate public CSS files for each screen.

index.9286c4b4.js
- Main compiled Vue bundle. Shared layout, auth/login/register components, wallet/cashier components, navigation, chat, and store logic are compiled into this bundle.

Account.7731351a.js
- Account screen chunk.

Transactions.fb599c00.js
- Transactions/deposit/withdrawal history screen chunk.

FundsVault.841a668d.js
- Funds vault screen chunk.

ForgotPassword.c0a5105c.js
- Forgot-password dialog chunk.

PasswordReset.47a3fad9.js
- Password-reset dialog chunk.

IMPORTANT STRUCTURE
RuneHall is a Vue SPA. There is not one public .html file for login and another for withdrawal. The root index.html loads the main JS/CSS; login/register/cashier/deposit/withdrawal templates are compiled inside the JS bundles above.
