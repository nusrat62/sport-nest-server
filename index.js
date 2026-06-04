const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const { createRemoteJWKSet, jwtVerify } = require("jose-cjs");

dotenv.config();

const uri = process.env.MONGODB_URI;

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

app.use(express.json());

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

// JWKS
const JWKS = createRemoteJWKSet(
  new URL(`${process.env.CLIENT_URL}/api/auth/jwks`)
);

const verifyToken = async (req, res, next) => {
  const authHeader = req?.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const token = authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const { payload } = await jwtVerify(token, JWKS);

    req.user = payload; 

    next();
  } catch (error) {
    return res.status(403).json({ message: "Forbidden" });
  }
};

async function run() {
  try {
    const db = client.db("sport-nest");
    const facilityCollection = db.collection("facilities");
    const bookingCollection = db.collection("bookings");

  

    app.get("/facilities", async (req, res) => {
      const result = await facilityCollection.find().toArray();
      res.json(result);
    });

    app.post("/facilities", async (req, res) => {
      const result = await facilityCollection.insertOne(req.body);
      res.json(result);
    });

    app.get("/facilities/:id", verifyToken, async (req, res) => {
      const result = await facilityCollection.findOne({
        _id: new ObjectId(req.params.id),
      });

      res.json(result);
    });

    app.patch("/facilities/:id", async (req, res) => {
      const result = await facilityCollection.updateOne(
        { _id: new ObjectId(req.params.id) },
        { $set: req.body }
      );

      res.json(result);
    });

    app.delete("/facilities/:id", async (req, res) => {
      const result = await facilityCollection.deleteOne({
        _id: new ObjectId(req.params.id),
      });

      res.json(result);
    });

 

    app.get("/bookings/me", verifyToken, async (req, res) => {
  console.log("REQ USER:", req.user);

  const userId = req.user?.id || req.user?.sub;

  console.log("FINAL USERID:", userId);

  const result = await bookingCollection.find({ userId }).toArray();

  console.log("FOUND BOOKINGS:", result.length);

  res.json(result);
});

    app.post("/bookings", verifyToken, async (req, res) => {
      const result = await bookingCollection.insertOne(req.body);
      res.json(result);
    });

    app.delete("/bookings/:bookingId", verifyToken, async (req, res) => {
      const result = await bookingCollection.deleteOne({
        _id: new ObjectId(req.params.bookingId),
      });

      res.json(result);
    });

    console.log("MongoDB connected successfully!");
  } finally {
    // keep alive
  }
}

run().catch(console.dir);


app.get("/", (req, res) => {
  res.send("Server is running fine!");
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});