Parcial 2 – Programación VI

*Requisitos
- Node.js
- SQL Server
- Base de datos AdventureWorks2019

*Instalar las dependencias

npm install


*Instalar Chrome Headless para Puppeteer

npx puppeteer browsers install chrome-headless-shell


*Dependencias utilizadas

- `mssql`: conexión con SQL Server.
- `@jsreport/jsreport-core`: motor de generación de reportes.
- `@jsreport/jsreport-handlebars`: plantillas dinámicas.
- `@jsreport/jsreport-chrome-pdf`: generación de PDF.
- `dotenv`: lectura de variables de entorno.

npm i @jsreport/jsreport-core @jsreport/jsreport-handlebars @jsreport/jsreport-chrome-pdf mssql dotenv




*Ejecución

node generate.js
