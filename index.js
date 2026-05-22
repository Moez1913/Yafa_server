require("dotenv").config();
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("cloudinary").v2;
const express = require("express");
const cors = require("cors");
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser'); 
const app = express();
const port = process.env.PORT || 5000;



// Middleware 
// <<< token to clint side by setup cors>>>
app.use(cors({
  origin:['http://localhost:5173'],
  credentials:true
}));
app.use(cookieParser());
app.use(express.json());

                  // <<<token verify middleware>>>
const veryfyToken=(req,res,next)=>{
  const token=req.cookies.token;
  if(!token){
    return res.status(401).send({message:'Unauthorized, no token provided'});
  }
  // vreify the token
  jwt.verify(token,process.env.JWT_SECRET,(err,decoded)=>{
    if(err){
      return res.status(403).send({message:'Forbidden, invalid token'});
    }
    req.user=decoded; // attach decoded user info to request object
  })
  next()
}

// read and clean the URI; dotenv may include quotes or trailing semicolons
const uri = `${process.env.MONGODB_URI}` 

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

// optionally connect now so errors surface immediately
client.connect().catch(err => {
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
    folder: "korean_dewdrop/products", // Folder name in Cloudinary
    resource_type: "auto",
  },
});

const upload = multer({ storage: storage });

    // Connect the client to the server	(optional starting in v4.7)
  
    const categoryCollection = client
      .db("koreanDewdrop")
      .collection("categories");
    const brandCollection = client.db("koreanDewdrop").collection("brands");
    const productCollection = client.db("koreanDewdrop").collection("products");
    const userCollection = client.db("koreanDewdrop").collection("users");
    const cartCollection = client.db("koreanDewdrop").collection("cart");
    const wishlistCollection = client.db("koreanDewdrop").collection("wishlist");
    
    // <<<Auth API>>>

    // creating jwt token
    app.post('/jwt',(req,res)=>{
      const user=req.body;
      const token=jwt.sign(user,process.env.JWT_SECRET,{expiresIn:'5h'});
      // 2.set token in cookie
      res.cookie('token',token,{
        httpOnly:true,
          secure:false, //in production set it to true
      }).send({message:'Token generated and set in cookie', token});


    })
    // <<<clrear cookie dureing user logout>>>
    app.post('/logout',(req,res)=>{
      res.clearCookie('token',{
        httpOnly:true,
          secure:false, //in production set it to true
      }).send({message:'Logged out, cookie cleared'});
     })


    // All Get APIs
    app.get("/categories", async (req, res) => {
      const cursor = categoryCollection.find();
      const categories = await cursor.toArray();
      res.send(categories);
    });

    app.get("/categories/:id", async (req, res) => {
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

    app.get("/brands/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const brand = await brandCollection.findOne(query);
      res.send(brand);
    });

    app.get("/products", async (req, res) => {
      const cursor = productCollection.find();
      const products = await cursor.toArray();
      res.send(products);
    });
  app.get("/products/:id",async(req,res)=>{
  const id=req.params.id;
  const query={_id:new ObjectId(id)};
  const product=await productCollection.findOne(query);
  res.send(product);
  })
    app.get("/users", async (req, res) => {
      const cursor = userCollection.find();
      const users = await cursor.toArray();
      res.send(users);
    });
    

    app.get("/cart",veryfyToken,async (req, res) => {
  const { email, userId } = req.query;
  if(req.user.email !== req.query.email){
    return res.status(403).send({message:'Forbidden, token does not match query params'})
  }

  if (!email || !userId) {
    return res.status(400).send({ message: "Missing query params" });
  }

  const result = await cartCollection
    .find({ userEmail: email, userId })
    .toArray();

  res.send(result);
});


    app.get("/wishlist", async (req, res) => {
  const { email, userId } = req.query;


  if (!email || !userId) {
    return res.status(400).send({ message: "Missing query params" });
  }

  const result = await wishlistCollection
    .find({ userEmail: email, userId })
    .toArray();

  res.send(result);
});

app.get("/cart/:id", async (req, res) => {
  const id = req.params.id;
  const result = await cartCollection.findOne({
    _id: new ObjectId(id),
  });
  res.send(result);
});
   

    // All Post APIs
    app.post("/categories", async (req, res) => {
      const category = req.body;
      const result = await categoryCollection.insertOne(category);
      res.send(result);
    });

    app.post("/cart", async (req, res) => {
      const cartItem = req.body;
      const result = await cartCollection.insertOne(cartItem);
      res.send(result);
    });
    
    app.post("/wishlist", async (req, res) => {
      const WishItem = req.body;
      const result = await wishlistCollection.insertOne(WishItem);
      res.send(result);
    });


    app.post("/brands", async (req, res) => {
      const brand = req.body;
      const result = await brandCollection.insertOne(brand);
      console.log(brand);
      res.send(result);
      
    });

    app.post("/products", upload.single("image"), async (req, res) => {
      try {
        const product = req.body;

        // Cloudinary থেকে image URL পাবেন
        if (req.file) {
          product.image = req.file.path; // Cloudinary URL
        }

        const result = await productCollection.insertOne(product);
        console.log(product);
        res.send(result);
      } catch (error) {
        console.error(error);
        res.status(500).send({ message: "Error uploading product", error });
      }
    });

    app.post("/users", async (req, res) => {
      const user = req.body;
      const result = await userCollection.insertOne(user);
      console.log(user);
      res.send(result);
    });
    // delete and upfdate apis

     app.delete("/brands/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await brandCollection.deleteOne(query);
      res.send(result);
    });


    app.delete('/categories/:id', async (req, res) => {
  const id = req.params.id;
  const query = { _id: new ObjectId(id) };
  const cat = await categoryCollection.findOne(query);
  if (!cat) return res.status(404).send({ error: 'Not found' });

  // delete from cloudinary
  if (cat.publicId) {
    await cloudinary.uploader.destroy(cat.publicId);
  }

  const result = await categoryCollection.deleteOne(query);
  res.send(result);
});

    
   app.delete('/products/:id', async (req, res) => {
  const id = req.params.id;
  const query = { _id: new ObjectId(id) };
  const pro = await productCollection.findOne(query);
  if (!pro) return res.status(404).send({ error: 'Not found' });

  // delete from cloudinary first
  if (pro.publicId) {
    await cloudinary.uploader.destroy(pro.publicId);
  }

  const result = await productCollection.deleteOne(query);
  res.send(result);
});





 app.delete("/cart/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await cartCollection.deleteOne(query);
      res.send(result);
    });

   app.put('/categories/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const filter = { _id: new ObjectId(id) };
    
    // Get the old category to find the public_id
    const oldCategory = await categoryCollection.findOne(filter);

    // Delete old image from Cloudinary if a new image is being uploaded
    if (req.body.publicId && oldCategory?.publicId) {
      try {
        await cloudinary.uploader.destroy(oldCategory.publicId);
        console.log('Old image deleted from Cloudinary:', oldCategory.publicId);
      } catch (cloudErr) {
        console.error('Cloudinary deletion error:', cloudErr);
      }
    }

    // Update the category
    const options = { upsert: true };
    const category = {
      $set: {
        categoryName: req.body.name,
        photoUrl: req.body.img,
        publicId: req.body.publicId // Store public_id for future deletes
      }
    };

    const result = await categoryCollection.updateOne(filter, category, options);
    res.send(result);
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).send({ message: 'Update failed', error: error.message });
  }
});

    app.put("/brands/:id", async (req, res) => {
      try {
        console.log("PUT /brands/:id called", req.params.id);
        console.log("  headers:", JSON.stringify(req.headers));
        console.log("  body:", JSON.stringify(req.body));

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

        console.log("  update result:", {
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

 app.put("/cart/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const { quantity } = req.body;

    if (!quantity || quantity < 1 || quantity > 5) {
      return res.status(400).send({ message: "Invalid quantity" });
    }

    const filter = { _id: new ObjectId(id) };
    const updateDoc = { $set: { quantity } };
    const result = await cartCollection.updateOne(filter, updateDoc);

    console.log("Update result:", result); // ✅ check matchedCount & modifiedCount
    res.send(result);
  } catch (err) {
    console.error("PUT /cart error:", err); // ✅ catches invalid ObjectId etc.
    res.status(500).send({ message: err.message });
  }
});

 
app.put('/products/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const filter = { _id: new ObjectId(id) };
    
    // Get the old product to find the public_id
    const oldProduct = await productCollection.findOne(filter);

    // Delete old image from Cloudinary if a new image is being uploaded
    if (req.body.publicId && oldProduct?.publicId) {
      try {
        await cloudinary.uploader.destroy(oldProduct.publicId);
        console.log('Old image deleted from Cloudinary:', oldProduct.publicId);
      } catch (cloudErr) {
        console.error('Cloudinary deletion error:', cloudErr);
        // Don't stop the update if Cloudinary delete fails
      }
    }

    // Update the product
    const options = { upsert: true };
    const updatedProduct = req.body;
    const product = {
      $set: {
        productName: updatedProduct.productName,
        price: updatedProduct.price,
        discount: updatedProduct.discount,
        category: updatedProduct.category,
        brand: updatedProduct.brand,
        AdCategory: updatedProduct.AdCategory,
        forWhom: updatedProduct.forWhom,
        image: updatedProduct.image,
        publicId: updatedProduct.publicId // Store public_id for future deletes
      }
    };

    const result = await productCollection.updateOne(filter, product, options);
    res.send(result);
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).send({ message: 'Update failed', error: error.message });
  }
});
    // Send a ping to confirm a successful connection

//     await client.db("admin").command({ ping: 1 });
//     console.log(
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
