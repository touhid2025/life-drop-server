const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

const app = express();
const port = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.wzw8yst.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

let usersCollection;
let donationRequestsCollection;

async function run() {
  try {
    await client.connect();
    await client.db('admin').command({ ping: 1 });
    console.log('✅ Successfully connected to MongoDB');

    const db = client.db('lifedropDB');
    usersCollection = db.collection('users');
    donationRequestsCollection = db.collection('donationRequests');
     const blogsCollection = db.collection("blogs");
    // Default route
    app.get('/', (req, res) => {
      res.send('🩸 LifeDrop server is running...');
    });

   

// POST → Create new blog
app.post("/api/blogs", async (req, res) => {
  const blog = req.body;
  const result = await blogsCollection.insertOne(blog);
  res.send(result);
});

// GET → All blogs
// app.get("/api/blogs", async (req, res) => {
//   const result = await blogsCollection.find().toArray();
//   res.send(result);
// });

app.get('/api/blogs', async (req, res) => {
  const { status } = req.query;
  const filter = status ? { status } : {};

  try {
    const blogs = await blogsCollection.find(filter).sort({ createdAt: -1 }).toArray();
    res.json(blogs);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch blogs" });
  }
});


// GET a single blog by ID
app.get('/api/blogs/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const blog = await blogsCollection.findOne({ _id: new ObjectId(id) });
    if (!blog) {
      return res.status(404).json({ message: "Blog not found" });
    }
    res.json(blog);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch blog" });
  }
});


// PATCH → Toggle publish/draft
app.patch("/api/blogs/:id", async (req, res) => {
  const id = req.params.id;
  const { status } = req.body;
  const result = await blogsCollection.updateOne(
    { _id: new ObjectId(id) },
    { $set: { status } }
  );
  res.send(result);
});

// DELETE → Blog
app.delete("/api/blogs/:id", async (req, res) => {
  const result = await blogsCollection.deleteOne({ _id: new ObjectId(req.params.id) });
  res.send(result);
});


    // --- USERS ---

    app.get('/api/users', async (req, res) => {
      try {
        const users = await usersCollection.find().toArray();
        res.status(200).json(users);
      } catch (error) {
        res.status(500).json({ message: 'Failed to fetch users' });
      }
    });

    app.put('/api/users/:id', async (req, res) => {
      const userId = req.params.id;
      const updatedData = req.body;

      try {
        const result = await usersCollection.updateOne(
          { _id: new ObjectId(userId) },
          { $set: updatedData }
        );

        if (result.modifiedCount === 1) {
          res.json({ message: '✅ User updated successfully' });
        } else {
          res.status(404).json({ error: 'User not found or no changes made' });
        }
      } catch (err) {
        res.status(500).json({ error: 'Failed to update user', details: err.message });
      }
    });

    app.post('/api/users', async (req, res) => {
      try {
        const user = req.body;

        const exists = await usersCollection.findOne({ email: user.email });
        if (exists) {
          return res.status(409).json({ message: 'User already exists' });
        }

        const result = await usersCollection.insertOne(user);
        res.status(201).json({
          message: '✅ User created successfully',
          insertedId: result.insertedId,
        });
      } catch (error) {
        console.error('❌ Failed to insert user:', error);
        res.status(500).json({ message: 'Server error' });
      }
    });

    // --- DONATION REQUESTS ---

    // Create new donation request
    app.post('/api/donation-requests', async (req, res) => {
      try {
        const donationRequest = req.body;

        // Optional: Validate required fields here

        const result = await donationRequestsCollection.insertOne(donationRequest);
        res.status(201).json({
          success: true,
          message: '✅ Donation request created successfully',
          insertedId: result.insertedId,
        });
      } catch (error) {
        console.error('❌ Failed to create donation request:', error);
        res.status(500).json({ success: false, message: 'Server error' });
      }
    });

    // Optional: Get all donation requests
    app.get('/api/donation-requests', async (req, res) => {
      try {
        const requests = await donationRequestsCollection.find().toArray();
        res.status(200).json(requests);
      } catch (error) {
        res.status(500).json({ message: 'Failed to fetch donation requests' });
      }
    });

    // Optional: Get single donation request by ID
    app.get('/api/donation-requests/:id', async (req, res) => {
      const id = req.params.id;
      try {
        const request = await donationRequestsCollection.findOne({ _id: new ObjectId(id) });
        if (!request) return res.status(404).json({ message: 'Request not found' });
        res.json(request);
      } catch (error) {
        res.status(500).json({ message: 'Failed to fetch donation request' });
      }
    });

    // Optional: Update donation request status or details
    app.put('/api/donation-requests/:id', async (req, res) => {
      const id = req.params.id;
      const updatedData = req.body;
      try {
        const result = await donationRequestsCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: updatedData }
        );

        if (result.modifiedCount === 1) {
          res.json({ message: '✅ Donation request updated successfully' });
        } else {
          res.status(404).json({ error: 'Request not found or no changes made' });
        }
      } catch (error) {
        res.status(500).json({ error: 'Failed to update donation request', details: error.message });
      }
    });

  } catch (error) {
    console.error('❌ MongoDB connection failed:', error);
  }
}

run().then(() => {
  app.listen(port, () => {
    console.log(`🚀 Server is running on http://localhost:${port}`);
  });
});
