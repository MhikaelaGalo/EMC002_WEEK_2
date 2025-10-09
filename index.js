import express from "express";
import dotenv from "dotenv";
import mongodb from "mongodb";
import jwt from "jsonwebtoken";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const client = new mongodb.MongoClient(process.env.MONGODB_URI);
const dbName = process.env.MONGODD_NAME || "retail-store";
const db = client.db(dbName);
const customerCollection = db.collection("collection");

const authenticateToken = (req, res, next) => {
  const autheader = req.headers["authorization"];
  const token = autheader && autheader.split(" ")[1];
  //autheader = "Bearer <tokenvalue>"

  if (!token) {
    return res.status(401).json({ error: "Access token required." });
  }

  //node -e "console.log(require('node:crypto').randomBytes(😎.toString('hex'))"

  jwt.verify(token, process.env.JWT_TOKEN, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Invalid or expired token." });
    }

    req.user = user;
    next();
  });
};

async function connectToDatabase() {
  try {
    await client.connect();
    console.log("connected to MongoDB");
  } catch (error) {
    console.error("failed to connect to database ", error);
  }
}

app.get("/customers", async (req, res) => {
  try {
    const { username, email } = req.query;
    let filter = {};

    if (username) filter.username = username;
    if (email) filter.email = email;

    const customers = await customerCollection.find(filter).toArray();

    res
      .status(200)
      .json({ data: customers, message: "Customers Retrieved Successfully." });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Internal Server Error: ", error: error.message });
  }
});

app.post("/customers", authenticateToken, async (req, res) => {
  try {
    const { username, email, password, first_name, last_name, phone, address } =
      req.body;

    if (!username || !email || !password || !first_name || !last_name) {
      return res.status(400).json({
        message: "Missing required fields.",
        fields: { username, email, password, first_name, last_name },
      });
    }

    const newCustomer = {
      username,
      email,
      password,
      first_name,
      last_name,
      phone,
      address,
      created_at: new Date(),
    };

    const result = await customerCollection.insertOne(newCustomer);
    console.log("Inserted customer _id:", result.insertedId);

    res.status(201).json({
      data: result,
      message: "Customer Created Successfully.",
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Internal Server Error", error: error.message });
  }
});

app.put("/customers/:id", async (req, res) => {
  try {
    const { username, email, password, first_name, last_name } = req.body;

    if (!username || !email || !password || !first_name || !last_name) {
      return res.status(400).json({
        message: "Missing required fields.",
        fields: { username, email, password, first_name, last_name },
      });
    }

    const customerId = new mongodb.ObjectId(req.params.id);
    const updatedCustomer = { ...req.body, updated_at: new Date() };

    const result = await customerCollection.updateOne(
      { _id: customerId },
      { $set: updatedCustomer }
    );

    res.status(200).json({
      data: result,
      message: "Customer updated successfully.",
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error updating customer.", error: error.message });
  }
});

app.delete("/customers/:id", async (req, res) => {
  try {
    const customerId = new mongodb.ObjectId(req.params.id);

    const result = await customerCollections.deleteOne({ _id: customerId });

    res.status(200).json({
      data: result,
      message: "Customer deleted successfully.",
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Internal Server Error.", error: error.message });
  }
});

app.post("/generateToken", async (req, res) => {
  const { username } = req.body;
  if (!username) {
    return res.status(400).json({ error: "Username is required." });
  }

  const token = jwt.sign({ username }, process.env.JWT_TOKEN, {
    expiresIn: "1h",
  });

  res.status(200).json({ token });
});

connectToDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running pn http://localhost:${PORT}`);
  });
});
