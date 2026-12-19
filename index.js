require("dotenv").config();
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("cloudinary").v2;
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const app = express();
const port = process.env.PORT || 5000;

// Middleware

app.use(cors());
app.use(express.json());


// read and clean the URI; dotenv may include quotes or trailing semicolons
const uri = `${process.env.MongoDB_uri}`

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});
(uri)
// optionally connect now so errors surface immediately
client.connect().catch((err) => {
  console.error("Failed to connect to MongoDB:", err);
});

// cludinary config
cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_API_SECRET,
});

// Multer storage configuration for Cloudinary
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "yafaa_shop/product", // Folder name in Cloudinary
    resource_type: "auto",
  },
});

const upload = multer({ storage: storage });

// Connect the client to the server	(optional starting in v4.7)

const categoryCollection = client.db("YafaaShop").collection("categories");
const brandCollection = client.db("YafaaShop").collection("brands");
const productCollection = client.db("YafaaShop").collection("products");
const userCollection = client.db("YafaaShop").collection("users");
const cartCollection = client.db("YafaaShop").collection("cart");
const wishlistCollection = client.db("YafaaShop").collection("wishlist");
const ordersCollection = client.db("YafaaShop").collection("orders");
//  >>>>>JWT Auth related Apis<<<<<<

app.post("/jwt", async (req, res) => {
  // geting user from frontend
  const user = req.body;
  // creating tocken
  //  // const token= jwt.sign(payload,secret,options);
  const token = jwt.sign(user, process.env.JWT_SECRET, {
    expiresIn: "1h",
  });
  res.send({ token });
});
// verify token middleware
const verifyToken = (req, res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization) {
    return res
      .status(401)
      .send({ erorr: true, message: "Unauthorized access" });
  }
  const token = authorization.split(" ")[1];

  // Support demo users for showcase/portfolio
  if (token && token.startsWith("demo-token-")) {
    const role = token.replace("demo-token-", "");
    req.decoded = {
      email: `${role}@yafaa-demo.com`,
      role: role,
      isDemo: true,
    };
    return next();
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res
        .status(401)
        .send({ error: true, message: "Unauthorized access" });
    }
    req.decoded = decoded;
    next();
  });
};

// verifay admin token
const verifyAdmin = async (req, res, next) => {
  // Demo admin or moderator gets access
  if (req.decoded?.isDemo && (req.decoded.role === "admin" || req.decoded.role === "moderator")) {
    return next();
  }

  const email = req.decoded.email;
  const query = { email: email };
  const user = await userCollection.findOne(query);
  if (user?.role !== "admin") {
    return res.status(403).send({ error: true, message: "Forbidden access" });
  }
  next();
};

// isAdmin checking
app.get("/user/admin/:email", verifyToken, async (req, res) => {
  const email = req.params.email;
  if (email !== req.decoded.email) {
    return res.status(403).send({ message: "forbidden access" });
  }

  const quary = { email: email };
  const user = await userCollection.findOne(quary);
  const result = { admin: user?.role === "admin" };
  res.send(result);
});



// All Get APIs
app.get("/categories", async (req, res) => {
  const cursor = categoryCollection.find();
  const categories = await cursor.toArray();
  res.send(categories);
});

app.get("/categories/:id", verifyToken, verifyAdmin, async (req, res) => {
  const id = req.params.id;
  const query = { _id: new ObjectId(id) };
  const category = await categoryCollection.findOne(query);
  res.send(category);
});

app.get("/brands", async (req, res) => {
  const cursor = brandCollection.find();
  const brands = await cursor.toArray();
  res.send(brands);
});


app.get("/allorders", verifyToken, verifyAdmin, async (req, res) => {
  const { status } = req.query;

  const query = {};

  if (status) {
    query.status = status;
  }

  const result = await ordersCollection.find(query).toArray();

  res.send(result);
});

app.get("/brands/:id", verifyToken, verifyAdmin, async (req, res) => {
  const id = req.params.id;
  const query = { _id: new ObjectId(id) };
  const brand = await brandCollection.findOne(query);
  res.send(brand);
});

app.get("/products", async (req, res) => {
  const { brand, category, search } = req.query;

  const query = {};

  // Brand Filter
  if (brand) {
    query.brand = brand;
  }

  // Category Filter
  if (category) {
    query.category = {
      $regex: `^${category}$`,
      $options: "i",
    };
  }
  if (category) {
    query.category = category;
  }

  // Search
  if (search) {
    query.productName = {
      $regex: search,
      $options: "i",
    };
  }

  const result = await productCollection.find(query).toArray();

  res.send(result);
});
app.get("/products/:id", async (req, res) => {
  const id = req.params.id;
  const query = { _id: new ObjectId(id) };
  const product = await productCollection.findOne(query);
  res.send(product);
});
app.get("/users", verifyToken, verifyAdmin, async (req, res) => {
  const cursor = userCollection.find();
  const users = await cursor.toArray();
  res.send(users);
});



app.get("/cart", verifyToken, async (req, res) => {
  const { email, userId } = req.query;

  if (!email || !userId) {
    return res.status(400).send({ message: "Missing query params" });
  }

  const result = await cartCollection
    .find({ userEmail: email, userId })
    .toArray();

  res.send(result);
});

app.get("/myorders", verifyToken, async (req, res) => {
  const { email } = req.query;

  let result = await ordersCollection.find({
    email: email,
  }).toArray();

  // If demo user has no personal orders, return up to 5 orders so they see actual orders in demo
  if (result.length === 0 && (req.decoded?.isDemo || email?.includes("demo"))) {
    result = await ordersCollection.find().limit(5).toArray();
  }

  res.send(result);
});

app.get("/user", verifyToken, async (req, res) => {
  const { email, userId } = req.query;
  const query = {
    email,
    uid: userId,
  };

  const result = await userCollection.findOne(query);

  res.send(result);
});

app.get("/wishlist", verifyToken, async (req, res) => {
  const { email, userId } = req.query;

  if (!email || !userId) {
    return res.status(400).send({ message: "Missing query params" });
  }

  const result = await wishlistCollection
    .find({ userEmail: email, userId })
    .toArray();

  res.send(result);
});

app.get("/cart/:id", verifyToken, async (req, res) => {
  const id = req.params.id;
  const result = await cartCollection.findOne({
    _id: new ObjectId(id),
  });
  res.send(result);
});

// All Post APIs
app.post("/categories", verifyToken, verifyAdmin, async (req, res) => {
  const category = req.body;
  const result = await categoryCollection.insertOne(category);
  res.send(result);
});

app.post("/cart", verifyToken, async (req, res) => {
  try {
    const cartItem = req.body;
    const productId =
      cartItem.productId || cartItem._id || cartItem.product?._id;
    const userEmail = cartItem.userEmail;
    const userId = cartItem.userId;

    if (!userEmail || !userId || !productId) {
      return res.status(400).send({ message: "Missing required fields" });
    }

    const existingItem = await cartCollection.findOne({
      userEmail,
      userId,
      "product._id": productId,
    });

    if (existingItem) {
      return res.send({
        message: "Product already in cart",
        alreadyExists: true,
        item: existingItem,
      });
    }

    const result = await cartCollection.insertOne(cartItem);
    res.send({
      insertedId: result.insertedId,
      message: "Product added to cart",
    });
  } catch (error) {
    console.error("POST /cart error:", error);
    res.status(500).send({ message: "Failed to add product to cart" });
  }
});

app.post("/wishlist", verifyToken, async (req, res) => {
  const wishItem = req.body;

  const productId = wishItem.productId || wishItem._id || wishItem.product?._id;

  const userEmail = wishItem.userEmail;
  const userId = wishItem.userId;

  // validation
  if (!userEmail || !userId || !productId) {
    return res.status(400).send({
      message: "Missing required fields",
    });
  }

  // check duplicate (IMPORTANT FIX)
  const existingItem = await wishlistCollection.findOne({
    userEmail,
    userId,
    "product._id": productId,
  });

  if (existingItem) {
    return res.send({
      message: "Product already in wishlist",
      alreadyExists: true,
      item: existingItem,
    });
  }

  // insert new wishlist item
  const result = await wishlistCollection.insertOne(wishItem);

  res.send({
    insertedId: result.insertedId,
    message: "Product added to wishlist",
  });
});

app.post("/brands", verifyToken, verifyAdmin, async (req, res) => {
  const brand = req.body;
  const result = await brandCollection.insertOne(brand);
  (brand);
  res.send(result);
});

app.post(
  "/products",
  verifyToken,
  verifyAdmin,
  upload.single("image"),
  async (req, res) => {
    try {
      const product = req.body;

      // Cloudinary থেকে image URL পাবেন
      if (req.file) {
        product.image = req.file.path; // Cloudinary URL
      }

      const result = await productCollection.insertOne(product);
      (product);
      res.send(result);
    } catch (error) {
      console.error(error);
      res.status(500).send({ message: "Error uploading product", error });
    }
  },
);

app.post("/users", async (req, res) => {
  const user = req.body;
  const result = await userCollection.insertOne(user);
  (user);
  res.send(result);
});

app.post("/orders", async (req, res) => {
  const orderItem = req.body;
  const orderResult = await ordersCollection.insertOne(orderItem);

  const query = {
    _id: {
      $in: orderItem.cartIds.map((id) => new ObjectId(id)),
    },
  };
  const deletedResult = await cartCollection.deleteMany(query);
  res.send({ orderResult, deletedResult });
});
// delete and upfdate apis
app.delete("/user/:id", verifyToken, verifyAdmin, async (req, res) => {
  const id = req.params.id;
  const query = { _id: new ObjectId(id) };
  const result = await userCollection.deleteOne(query);
  res.send(result);
});

app.delete("/brands/:id", verifyToken, verifyAdmin, async (req, res) => {
  const id = req.params.id;
  const query = { _id: new ObjectId(id) };
  const result = await brandCollection.deleteOne(query);
  res.send(result);
});

app.delete("/categories/:id", verifyToken, verifyAdmin, async (req, res) => {
  const id = req.params.id;
  const query = { _id: new ObjectId(id) };
  const cat = await categoryCollection.findOne(query);
  if (!cat) return res.status(404).send({ error: "Not found" });

  // delete from cloudinary
  if (cat.publicId) {
    await cloudinary.uploader.destroy(cat.publicId);
  }

  const result = await categoryCollection.deleteOne(query);
  res.send(result);
});

app.delete("/products/:id", verifyToken, verifyAdmin, async (req, res) => {
  const id = req.params.id;
  const query = { _id: new ObjectId(id) };
  const pro = await productCollection.findOne(query);
  if (!pro) return res.status(404).send({ error: "Not found" });

  // delete from cloudinary first
  if (pro.publicId) {
    await cloudinary.uploader.destroy(pro.publicId);
  }

  const result = await productCollection.deleteOne(query);
  res.send(result);
});

app.delete("/cart/:id",  async (req, res) => {
  const id = req.params.id;
  const query = { _id: new ObjectId(id) };
  const result = await cartCollection.deleteOne(query);
  res.send(result);
});

app.delete("/wishlist/:id", verifyToken, async (req, res) => {
  const id = req.params.id;
  const query = { _id: new ObjectId(id) };
  const result = await wishlistCollection.deleteOne(query);
  res.send(result); // or res.send({ success: true, deletedCount: result.deletedCount })
});
app.delete("/order/:id", verifyToken,verifyAdmin, async (req, res) => {
  const id = req.params.id;
  const query = { _id: new ObjectId(id) };
  const result = await ordersCollection.deleteOne(query);
  res.send(result); // or res.send({ success: true, deletedCount: result.deletedCount })
});

app.put("/categories/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    const filter = { _id: new ObjectId(id) };

    // Get the old category to find the public_id
    const oldCategory = await categoryCollection.findOne(filter);

    // Delete old image from Cloudinary if a new image is being uploaded
    if (req.body.publicId && oldCategory?.publicId) {
      try {
        await cloudinary.uploader.destroy(oldCategory.publicId);
        ("Old image deleted from Cloudinary:", oldCategory.publicId);
      } catch (cloudErr) {
        console.error("Cloudinary deletion error:", cloudErr);
      }
    }

    // Update the category
    const options = { upsert: true };
    const category = {
      $set: {
        categoryName: req.body.name,
        photoUrl: req.body.img,
        publicId: req.body.publicId, // Store public_id for future deletes
      },
    };

    const result = await categoryCollection.updateOne(
      filter,
      category,
      options,
    );
    res.send(result);
  } catch (error) {
    console.error("Update error:", error);
    res.status(500).send({ message: "Update failed", error: error.message });
  }
});

app.put("/brands/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    ("PUT /brands/:id called", req.params.id);
    ("  headers:", JSON.stringify(req.headers));
    ("  body:", JSON.stringify(req.body));

    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      console.warn("Invalid ObjectId:", id);
      return res.status(400).send({ message: "Invalid id" });
    }

    const brandName = req.body.brandName || req.body.name;
    if (!brandName) {
      console.warn("Missing brand name in body");
      return res.status(400).send({ message: "Brand name is required" });
    }

    const filter = { _id: new ObjectId(id) };
    const updateDoc = { $set: { brandName } };

    const result = await brandCollection.updateOne(filter, updateDoc);

    ("  update result:", {
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
      upsertedId: result.upsertedId || null,
      acknowledged: result.acknowledged,
    });

    if (!result.acknowledged) {
      console.error("Update not acknowledged by MongoDB", result);
      return res
        .status(500)
        .send({ message: "Update not acknowledged", result });
    }

    if (result.matchedCount === 0) {
      return res
        .status(404)
        .send({ message: "No brand found to update", result });
    }

    res.send({ message: "Brand updated", result });
  } catch (err) {
    res.status(500).send({ message: "Update failed", error: err.message });
  }
});

app.put("/cart/:id", verifyToken, async (req, res) => {
  try {
    const id = req.params.id;
    const { quantity } = req.body;

    if (!quantity || quantity < 1 || quantity > 5) {
      return res.status(400).send({ message: "Invalid quantity" });
    }

    const filter = { _id: new ObjectId(id) };
    const updateDoc = { $set: { quantity } };
    const result = await cartCollection.updateOne(filter, updateDoc);

    ("Update result:", result); // ✅ check matchedCount & modifiedCount
    res.send(result);
  } catch (err) {
    console.error("PUT /cart error:", err); // ✅ catches invalid ObjectId etc.
    res.status(500).send({ message: err.message });
  }
});

app.put("/wishlist/:id", verifyToken, async (req, res) => {
  try {
    const id = req.params.id;
    const { quantity } = req.body;

    if (!quantity || quantity < 1 || quantity > 5) {
      return res.status(400).send({ message: "Invalid quantity" });
    }

    const filter = { _id: new ObjectId(id) };
    const updateDoc = { $set: { quantity } };
    const result = await wishlistCollection.updateOne(filter, updateDoc);

    ("Update result:", result); // ✅ check matchedCount & modifiedCount
    res.send(result);
  } catch (err) {
    console.error("PUT /cart error:", err); // ✅ catches invalid ObjectId etc.
    res.status(500).send({ message: err.message });
  }
});

app.patch("/products/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const id = req.params.id;
    const filter = { _id: new ObjectId(id) };

    // আগের product বের করা
    const oldProduct = await productCollection.findOne(filter);

    // যদি নতুন image upload করা হয় তাহলে পুরনো image delete হবে
    if (
      req.body.publicId &&
      req.body.publicId !== oldProduct?.publicId &&
      oldProduct?.publicId
    ) {
      try {
        await cloudinary.uploader.destroy(oldProduct.publicId);
        ("Old image deleted:", oldProduct.publicId);
      } catch (err) {
        console.error("Cloudinary delete error:", err);
      }
    }

    // Frontend থেকে যা আসবে সব update হবে
    const updatedProduct = {
      ...req.body,
    };

    const result = await productCollection.updateOne(
      filter,
      {
        $set: updatedProduct,
      },
      {
        upsert: false,
      }
    );

    res.send(result);
  } catch (error) {
    console.error("Update Product Error:", error);
    res.status(500).send({
      success: false,
      message: "Update Failed",
      error: error.message,
    });
  }
});
app.patch("/users/admin/:id", verifyToken, verifyAdmin, async (req, res) => {
  const id = req.params.id;
  const filter = { _id: new ObjectId(id) };
  const updatedDoc = {
    $set: {
      role: "admin",
    },
  };

  const result = await userCollection.updateOne(filter, updatedDoc);
  res.send(result);
});

app.patch('/order/:id',async(req,res)=>{
  const id=req.params.id;
  ('Updating order status for ID:', id);
  const filter={_id:new ObjectId(id)};
  const updatedDoc={
    $set:{
      status:req.body.status
    }
  }
  const result=await ordersCollection.updateOne(filter,updatedDoc);
  res.send(result)
})
// Send a ping to confirm a successful connection

//     await client.db("admin").command({ ping: 1 });
//     (
//       "Pinged your deployment. You successfully connected to MongoDB!",
//     );
//   } finally {
//     // Ensures that the client will close when you finish/error
//     // await client.close();
//   }
// }
// run().catch(console.dir);

// Routes
app.get("/cloudinary-test", async (req, res) => {
  try {
    const result = await cloudinary.uploader.upload(
      "https://via.placeholder.com/150",
    );

    res.send({
      message: "Cloudinary Connected ✅",
      url: result.secure_url,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send({ message: "Cloudinary Not Connected ❌" });
  }
});

app.get("/", (req, res) => {
  res.send("dewdrop server is running");
});

// Start the server
app.listen(port, () => {
  console.log(`Dewdrop server is running on port: ${port}`);
});
