// Local development entry point only.
// On Vercel, api/index.js is deployed directly as a serverless function
// and public/ is served automatically as static files — this file is not used there.
require('dotenv').config();
const path = require('path');
const express = require('express');
const app = require('./api/index');

const PORT = process.env.PORT || 3000;

// Serve the frontend statically when running locally.
app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`Al-Majlis Al-Raqi running locally: http://localhost:${PORT}`);
});
