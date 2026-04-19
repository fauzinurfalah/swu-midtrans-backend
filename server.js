require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const SERVER_KEY = process.env.MIDTRANS_SERVER_KEY;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Midtrans Backend API is running' });
});

// POST /api/create-transaction
// Body: { order_id, gross_amount, semester, item_name }
app.post('/api/create-transaction', async (req, res) => {
  const { order_id, gross_amount, semester, item_name } = req.body;

  // Validasi input
  if (!order_id || !gross_amount || !semester) {
    return res.status(400).json({ error: 'order_id, gross_amount, dan semester wajib diisi' });
  }

  try {
    const authKey = Buffer.from(`${SERVER_KEY}:`).toString('base64');

    console.log(`[MIDTRANS] Membuat transaksi: ${order_id}, Rp ${gross_amount}`);

    const response = await axios.post(
      'https://app.sandbox.midtrans.com/snap/v1/transactions',
      {
        transaction_details: {
          order_id: order_id,
          gross_amount: gross_amount,
        },
        item_details: [
          {
            id: `SPP-${semester}`,
            price: gross_amount,
            quantity: 1,
            name: item_name || `SPP Semester ${semester}`,
          },
        ],
        customer_details: {
          first_name: 'Mahasiswa',
        },
      },
      {
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Basic ${authKey}`,
        },
      }
    );

    const { token, redirect_url } = response.data;

    console.log(`[MIDTRANS] Berhasil! Redirect URL: ${redirect_url}`);

    return res.status(200).json({
      token,
      redirect_url,
    });
  } catch (error) {
    const status = error.response?.status;
    const body = error.response?.data;
    console.error(`[MIDTRANS] Error ${status}:`, body);
    return res.status(status || 500).json({
      error: 'Gagal membuat transaksi Midtrans',
      detail: body,
    });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Server berjalan di http://0.0.0.0:${PORT}`);
  console.log(`   Akses dari HP: http://<IP_PC_KAMU>:${PORT}`);
});
