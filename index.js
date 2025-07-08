const express = require('express');
const cors = require('cors');
require('dotenv').config(); // Load environment variables

const { MongoClient, ServerApiVersion } = require('mongodb');

const app = express();
const port = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());

// MongoDB URI
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.wzw8yst.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// MongoDB Client
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

// Main connection function
async function run() {
  try {
    await client.connect();
    await client.db("admin").command({ ping: 1 });
    console.log("✅ Successfully connected to MongoDB");
    
    // === All your API routes will go here ===
    app.get('/', (req, res) => {
      res.send('🩸 LifeDrop server is running...');
    });

    // Example protected route (can be extended later)
    // app.get('/api/data', async (req, res) => {
    //   const result = await client.db("yourDbName").collection("yourCollection").find().toArray();
    //   res.json(result);
    // });

  } catch (error) {
    console.error("❌ MongoDB connection failed:", error);
  }
}

// Start server and connect to MongoDB
run().then(() => {
  app.listen(port, () => {
    console.log(`🚀 Server is running on http://localhost:${port}`);
  });
});
