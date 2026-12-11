// const express = require("express");

// const app = express();

// app.use(express.json());

// module.exports = app;


const express = require('express');
const authRoutes = require('./routes/auth'); // ya jo aapki route file ka naam hai

const app = express();
app.use(express.json());

// Route path wahi rakhein jo register.test.js mein call ho raha hai
app.use('/api/auth', authRoutes); // e.g., POST /api/auth/register -> 201

module.exports = app;