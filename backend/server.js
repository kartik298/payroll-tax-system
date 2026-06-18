require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const TaxRule = require('./models/TaxRule');

connectDB().then(async () => {
  // Seed default rules on first start
  await TaxRule.seed();
  console.log('Tax rules seeded');
});

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/employees', require('./routes/employeeRoutes'));
app.use('/api/tax',       require('./routes/taxRoutes'));
app.use('/api/employer',  require('./routes/employerRoutes'));
app.use('/api/rules',     require('./routes/rulesRoutes'));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
