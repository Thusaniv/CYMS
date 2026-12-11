import { formatCurrency } from "./currency";

const escapeHtml = (value) => String(value ?? "—").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);

export function buildInvoiceHtml(invoice, currency, yardSettings, autoPrint = false) {
  const amountInWords = (num) => `LKR ${formatCurrency(num, currency)} Only`;
  return `
<!DOCTYPE html>
<html>
<head>
  <title>Invoice ${escapeHtml(invoice.invoiceNo)}</title>
  <style>
    body {
      font-family: Arial, Helvetica, sans-serif;
      padding: 30px;
      color: #000;
      font-size: 14px;
    }
    .header {
      text-align: center;
      font-weight: bold;
    }
    .company {
      font-size: 20px;
    }
    .address {
      margin-top: 4px;
      font-size: 13px;
    }
    .title {
      margin-top: 15px;
      font-size: 16px;
      text-decoration: underline;
    }
    .row {
      display: flex;
      justify-content: space-between;
      margin-top: 20px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 20px;
    }
    th, td {
      border: 1px solid #000;
      padding: 6px;
      text-align: center;
    }
    th {
      background: #f3f3f3;
    }
    .right {
      text-align: right;
    }
    .summary {
      margin-top: 10px;
      width: 100%;
    }
    .summary td {
      border: none;
      padding: 6px;
    }
    .grand {
      font-weight: bold;
      font-size: 16px;
    }
    .footer {
      margin-top: 40px;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>

<body>

  <div class="header">
    <div class="company">${escapeHtml(yardSettings.yard_name || "AMRO LOGISTIC")}</div>
    <div class="address">${escapeHtml(yardSettings.address || "NO.187/2, 5th Cross Street, Colombo-11")}</div>
    <div class="title">Cash / Credit Memo</div>
  </div>

  <div class="row">
    <div>
      <strong>Party Details :</strong><br/>
      ${escapeHtml(invoice.customer)}
    </div>
    <div>
      <strong>Invoice No :</strong> ${escapeHtml(invoice.invoiceNo)}<br/>
      <strong>Dated :</strong> ${new Date().toLocaleDateString()}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>S.N</th>
        <th>Description of Goods</th>
        <th>Qty</th>
        <th>Unit</th>
        <th>Price</th>
        <th>Amount (Rs.)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>1</td>
        <td>${escapeHtml(invoice.containerNo)}</td>
        <td>1.00</td>
        <td>Days</td>
        <td>${formatCurrency(invoice.groundRent / invoice.daysStayed, currency)}</td>
        <td>${formatCurrency(invoice.groundRent, currency)}</td>
      </tr>
    </tbody>
  </table>

  <table class="summary">
    <tr>
      <td class="right">Add : Plugging Charges</td>
      <td class="right">${formatCurrency(invoice.pluggingCharges, currency)}</td>
    </tr>
    <tr class="grand">
      <td class="right">Grand Total</td>
      <td class="right">${formatCurrency(invoice.total, currency)}</td>
    </tr>
  </table>

  <p><strong>${amountInWords(invoice.total)}</strong></p>

  <div class="footer">
    <div>
      <strong>Terms & Conditions</strong><br/>
      1. Goods once sold will not be taken back.<br/>
      2. Interest @ 18% p.a. if payment delayed.
    </div>

    <div style="text-align:right;">
      <br/><br/>
      ___________________________<br/>
      Authorised Signatory
    </div>
  </div>

${autoPrint ? '<script>window.onload = function () { window.print(); };<\/script>' : ''}

</body>
</html>
`;
}
