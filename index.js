const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const express = require('express');
const cors = require('cors');
const app= express();
const port =process.env.PORT || 5000 ;

// Middleware
app.use(cors());
app.use(express.json());



// Isratjahan7974:jGS7WAeIpAe5tSjy

const uri = "mongodb+srv://Isratjahan7974:jGS7WAeIpAe5tSjy@koreandewdrop.554ah2i.mongodb.net/?retryWrites=true&w=majority&appName=KoreanDewdrop";

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();
    const categoryCollection = client.db("koreanDewdrop").collection("categories");
    const brandCollection = client.db("koreanDewdrop").collection("brands");
    const productCollection = client.db("koreanDewdrop").collection("products");
    const userCollection = client.db("koreanDewdrop").collection("users");

    // All Get APIs
    app.get('/categories', async (req, res) => {
        
        const cursor = categoryCollection.find();
        const categories = await cursor.toArray();
        res.send(categories);
    });

    app.get('/categories/:id', async (req, res) => {
       const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const category = await categoryCollection.findOne(query);
        res.send(category); 
       
    });

    app.get('/brands',async(req,res)=>{
        const cursor = brandCollection.find();
        const brands = await cursor.toArray();
        res.send(brands);
    });

    app.get('/products',async(req,res)=>{
      const cursor = productCollection.find();
      const products = await cursor.toArray();
      res.send(products);
  });

    app.get('/users',async(req,res)=>{
      const cursor = userCollection.find();
      const users = await cursor.toArray();
      res.send(users);
  });



    // All Post APIs
    app.post('/categories',async(req,res)=>{
        const category = req.body;
        const result = await categoryCollection.insertOne(category);
        res.send(result);

    })

    app.post('/brands',async(req,res)=>{
        const brand = req.body;
        const result = await brandCollection.insertOne(brand);
        console.log(brand)
        res.send(result);

    })

    app.post('/products',async(req,res)=>{
        const product = req.body;
        const result = await productCollection.insertOne(product);
        console.log(product)
        res.send(result);

    });

    app.post('/users',async(req,res)=>{
        const user = req.body;
        const result = await userCollection.insertOne(user);
        console.log(user)
        res.send(result);

    });
      // delete and upfdate apis

      app.delete('/categories/:id',async(req,res)=>{
        const id =req.params.id;
        const query={_id:new ObjectId(id)}
        const result = await categoryCollection.deleteOne(query);
        res.send(result);
      })

      app.put('/categories/:id',async(req,res)=>{
        const id = req.params.id;
        const filter = {_id: new ObjectId(id)};
        const options = { upsert: true };
        const updatedCategory = req.body;
        const category = {
          $set: {
            categoryName: updatedCategory.name,
           photoUrl: updatedCategory.img
          }
        };
        const result = await categoryCollection.updateOne(filter, category, options);
        res.send(result);

      })
  

    // Send a ping to confirm a successful connection
   
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);


// Routes   
app.get('/', (req, res)=>{
    res.send('dewdrop server is running');
})

// Start the server
app.listen(port,()=>{
    console.log(`Dewdrop server is running on port: ${port}`);
})