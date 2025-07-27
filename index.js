const express = require('express');
const cors = require('cors');
require('dotenv').config();
const Stripe = require("stripe");
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);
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
let blogsCollection;

async function run() {
  try {
    await client.connect();
    await client.db('admin').command({ ping: 1 });
    console.log('✅ Successfully connected to MongoDB');

    const db = client.db('lifedropDB');
    usersCollection = db.collection('users');
    donationRequestsCollection = db.collection('donationRequests');
    blogsCollection = db.collection('blogs');
    donationsCollection =db.collection('donations');


    // Default route
    app.get('/', (req, res) => {
      res.send('🩸 LifeDrop server is running...');
    });

    // --- BLOGS ---
    app.post("/api/blogs", async (req, res) => {
      const blog = req.body;
      const result = await blogsCollection.insertOne(blog);
      res.send(result);
    });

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

    app.get('/api/blogs/:id', async (req, res) => {
      const { id } = req.params;
      try {
        const blog = await blogsCollection.findOne({ _id: new ObjectId(id) });
        if (!blog) return res.status(404).json({ message: "Blog not found" });
        res.json(blog);
      } catch (err) {
        res.status(500).json({ error: "Failed to fetch blog" });
      }
    });

    app.patch("/api/blogs/:id", async (req, res) => {
      const id = req.params.id;
      const { status } = req.body;
      const result = await blogsCollection.updateOne(
        { _id: new ObjectId(id) },
        { $set: { status } }
      );
      res.send(result);
    });

    app.delete("/api/blogs/:id", async (req, res) => {
      const result = await blogsCollection.deleteOne({ _id: new ObjectId(req.params.id) });
      res.send(result);
    });

    // --- USERS ---
    app.get('/api/users', async (req, res) => {
  try {
    const { email, status, page = 1, limit = 10 } = req.query;

    // যদি email দেওয়া থাকে, তাহলে শুধু ঐ ইউজারই ফেরত দাও
    if (email) {
      const user = await usersCollection.findOne({ email });
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      return res.status(200).json(user);
    }

    // নাহলে pagination সহ সব ইউজার ফেরত দাও
    const query = status ? { status } : {};

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);

    const total = await usersCollection.countDocuments(query);
    const users = await usersCollection
      .find(query)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .toArray();

    res.status(200).json({ users, total });
  } catch (error) {
    console.error('Failed to fetch users:', error);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
});


app.get("/api/search-donors", async (req, res) => {
  const { bloodGroup, district, upazila } = req.query;

  if (!bloodGroup || !district || !upazila) {
    return res.status(400).json({ error: "Missing search parameters." });
  }

  try {
    const donors = await usersCollection.find({
      role: "donor",
      status: "active",
      bloodGroup,
      district,
      upazila
    }).toArray();

    res.json({ donors });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
});


// stripe
// Add to your Express server


app.post("/api/create-payment-intent", async (req, res) => {
  const { amount } = req.body;
  console.log("Amount received from client:", amount);

  if (!amount || amount <= 0) {
    return res.status(400).json({ error: "Invalid donation amount." });
  }

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // use Math.round
      currency: "usd",
      payment_method_types: ["card"],
    });

    console.log("PaymentIntent created:", paymentIntent.id);

    res.send({
      clientSecret: paymentIntent.client_secret,
    });
  } catch (err) {
    console.error("Stripe Error:", err.message);
    res.status(500).send({ error: err.message });
  }
});

app.post("/api/donations", async (req, res) => {
  try {
    const donation = req.body;
    const result = await donationsCollection.insertOne(donation);
    res.status(201).send({ success: true, result });
  } catch (err) {
    console.error("Error saving donation:", err);
    res.status(500).send({ success: false, error: "Server Error" });
  }
});






    // GET /api/users with pagination and filtering
    // app.get('/api/users', async (req, res) => {
    //   try {
    //     const { status, page = 1, limit = 10 } = req.query;
    //     const query = status ? { status } : {};

    //     const pageNum = parseInt(page);
    //     const limitNum = parseInt(limit);

    //     const total = await usersCollection.countDocuments(query);
    //     const users = await usersCollection
    //       .find(query)
    //       .skip((pageNum - 1) * limitNum)
    //       .limit(limitNum)
    //       .toArray();

    //     res.status(200).json({ users, total });
    //   } catch (error) {
    //     console.error('Failed to fetch users:', error);
    //     res.status(500).json({ message: 'Failed to fetch users' });
    //   }
    // });

    // PATCH /api/users/:id partial update
    // app.patch('/api/users/:id', async (req, res) => {
    //   const userId = req.params.id;
    //   const updatedData = req.body;

    //   try {
    //     const result = await usersCollection.updateOne(
    //       { _id: new ObjectId(userId) },
    //       { $set: updatedData }
    //     );

    //     if (result.modifiedCount === 1) {
    //       res.json({ message: '✅ User updated successfully' });
    //     } else {
    //       res.status(404).json({ error: 'User not found or no changes made' });
    //     }
    //   } catch (err) {
    //     console.error('Failed to update user:', err);
    //     res.status(500).json({ error: 'Failed to update user', details: err.message });
    //   }
    // });

    app.patch('/api/users/:id', async (req, res) => {
  const id = req.params.id;
  const updatedData = req.body;

  try {
    // Validate ID format
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid user ID format' });
    }

    const result = await usersCollection.updateOne(
      { _id: new ObjectId(id) }, // make sure it's _id
      { $set: updatedData }
    );

    if (result.modifiedCount === 1) {
      res.json({ message: '✅ User updated successfully' });
    } else {
      res.status(404).json({ error: 'User not found or no changes made' });
    }
  } catch (err) {
    console.error('Failed to update user:', err);
    res.status(500).json({ error: 'Failed to update user', details: err.message });
  }
});


    

    // POST /api/users create user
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


    // PUT /api/users/:id full update (optional, keep if needed)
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

    // --- DONATION REQUESTS ---

// Create new donation request
app.post('/api/donation-requests', async (req, res) => {
  try {
    const donationRequest = {
      ...req.body,
      createdAt: new Date(), // Add timestamp
    };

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

// Get all donation requests (admin)
// app.get('/api/donation-requests', async (req, res) => {
//   try {
//     const requests = await donationRequestsCollection
//       .find()
//       .sort({ createdAt: -1 }) // Most recent first
//       .toArray();
//     res.status(200).json(requests);
//   } catch (error) {
//     res.status(500).json({ message: 'Failed to fetch donation requests' });
//   }
// });

// Backend: GET /api/donation-requests
app.get('/api/donation-requests', async (req, res) => {
  try {
    const email = req.query.email;

    let query = {};
    if (email) {
      query.requesterEmail = email;
    }

    const requests = await donationRequestsCollection
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json(requests);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch donation requests' });
  }
});



// Get donation requests by user email
app.get('/api/donation-requests/user/:email', async (req, res) => {
  const email = req.params.email;
  try {
    const requests = await donationRequestsCollection
      .find({ requesterEmail: email })
      .sort({ createdAt: -1 })
      .toArray();
    res.status(200).json(requests);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch donation requests' });
  }
});

// Get donation request by ID (with user info)
app.get('/api/donation-requests/:id', async (req, res) => {
  const id = req.params.id;
  try {
    const request = await donationRequestsCollection.findOne({ _id: new ObjectId(id) });
    if (!request) return res.status(404).json({ message: 'Request not found' });

    const user = await usersCollection.findOne({ email: request.requesterEmail });

    res.json({
      ...request,
      requesterInfo: {
        name: user?.name,
        bloodGroup: user?.bloodGroup,
        district: user?.district,
        upazila: user?.upazila,
        avatar: user?.avatar,
        role: user?.role,
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch donation request' });
  }
});

// Update donation request (e.g., status change)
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


// again patch
app.patch("/api/donation-requests/:id/donate", async (req, res) => {
  const { id } = req.params;
  const { donorName, donorEmail } = req.body;

  try {
    const result = await donationRequestsCollection.updateOne(
      { _id: new ObjectId(id), donationStatus: "pending" }, // only allow donation if still pending
      {
        $set: {
          donationStatus: "inprogress",
          donorName,
          donorEmail,
        },
      }
    );

    if (result.modifiedCount === 1) {
      res.status(200).json({ message: "Donation confirmed" });
    } else {
      res.status(404).json({ message: "Request not found or already taken" });
    }
  } catch (error) {
    res.status(500).json({ message: "Failed to confirm donation" });
  }
});

// PATCH: Update donation status
app.patch("/api/donation-requests/:id", async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  try {
    const result = await donationRequestsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { donationStatus: status } }
    );

    if (result.modifiedCount === 1) {
      res.status(200).json({ message: "Status updated successfully" });
    } else {
      res.status(404).json({ message: "Request not found or already updated" });
    }
  } catch (error) {
    res.status(500).json({ message: "Failed to update status" });
  }
});




// delete
app.delete('/api/donation-requests/:id', async (req, res) => {
  try {
    const id = req.params.id;

    // Validate ObjectId
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ success: false, message: 'Invalid ID format' });
    }

    const result = await donationRequestsCollection.deleteOne({ _id: new ObjectId(id) });

    if (result.deletedCount === 1) {
      res.send({ success: true });
    } else {
      res.status(404).send({ success: false, message: 'Request not found' });
    }
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).send({ success: false, error: error.message });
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
