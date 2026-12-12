require('dotenv').config();
const fs = require('fs');
const sql = require('mssql');
const jsreport = require('@jsreport/jsreport-core')();
jsreport.use(require('@jsreport/jsreport-handlebars')());
jsreport.use(require('@jsreport/jsreport-chrome-pdf')());


const dbConfig = {
    server: process.env.DB_SERVER,
    database: process.env.DB_DATABASE,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT),
    options: {
        trustServerCertificate: true
    }
};

const QUERY = `
SELECT pc.Name AS Category, p.Name AS Product,
       SUM(d.OrderQty) AS TotalQty, SUM(d.LineTotal) AS TotalAmount
FROM Sales.SalesOrderHeader h
JOIN Sales.SalesOrderDetail d ON d.SalesOrderID = h.SalesOrderID
JOIN Production.Product p ON p.ProductID = d.ProductID
JOIN Production.ProductSubcategory ps ON ps.ProductSubcategoryID = p.ProductSubcategoryID
JOIN Production.ProductCategory pc ON pc.ProductCategoryID = ps.ProductCategoryID
WHERE h.OrderDate BETWEEN @from AND @to
GROUP BY pc.Name, p.Name`;

const money = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

async function getData(from, to) {
    const pool = await sql.connect(dbConfig);
    const r = await pool.request()
        .input('from', sql.Date, from).input('to', sql.Date, to).query(QUERY);
    await pool.close();

    const map = {};
    for (const row of r.recordset) {
        const qty = row.TotalQty, amt = row.TotalAmount;
        (map[row.Category] ??= []).push({
            name: row.Product, qty, amt,
            amount: money(amt),
            avgPrice: money(amt / qty),                      
            label: qty > 500 ? 'Alta Venta' : 'Baja Venta',
            cssClass: qty > 500 ? 'alta' : 'baja'
        });
    }
    
    return Object.entries(map).map(([name, products]) => {
        products.sort((a, b) => b.amt - a.amt);
        const ta = products.reduce((s, p) => s + p.amt, 0);
        const tq = products.reduce((s, p) => s + p.qty, 0);
        return { name, products, _ta: ta, totalQty: tq, totalAmount: money(ta) };
    }).sort((a, b) => b._ta - a._ta);
}

const logo = 'data:image/svg+xml;base64,' + Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" rx="8" fill="#1f3a5f"/><text x="20" y="26" font-size="16" fill="#fff" text-anchor="middle" font-family="Arial">AW</text></svg>`
).toString('base64');

const header = `
<div style="font-size:10px;width:100%;padding:0 30px;display:flex;align-items:center;justify-content:space-between;">
  <div style="display:flex;align-items:center;gap:8px;">
    <img src="${logo}" width="32" height="32"/>
    <span style="font-size:15px;font-weight:bold;">Reporte de Ventas por Producto</span>
  </div>
  <span>Fecha: <span class="date"></span></span>
</div>`;

const footer = `
<div style="font-size:9px;width:100%;padding:0 30px;display:flex;justify-content:space-between;">
  <span>Reporte generado para fines académicos</span>
  <span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span>
</div>`;

async function run(from, to, outFile) {
    const categories = await getData(from, to);
    const res = await jsreport.render({
        template: {
            content: fs.readFileSync('template.html', 'utf8'),
            engine: 'handlebars',
            recipe: 'chrome-pdf',
            chrome: {
                displayHeaderFooter: true,
                headerTemplate: header,
                footerTemplate: footer,
                marginTop: '90px', marginBottom: '60px'
            }
        },
        data: { from, to, categories }
    });
    fs.writeFileSync(outFile, res.content);
    console.log('Generado:', outFile);
}

(async () => {
    await jsreport.init();
    await run('2012-01-01', '2012-12-31', 'reporte_2012.pdf');
    await run('2013-06-01', '2013-12-31', 'reporte_2013_h2.pdf');
    await jsreport.close();
})().catch(e => { console.error(e); process.exit(1); });