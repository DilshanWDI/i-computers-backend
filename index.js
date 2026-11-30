import express from "express"
import mongoose from "mongoose"
import userRouter from "./routers/userRouter.js"
import productRouter from "./routers/productRouter.js"
import authenticateUser from "./middlewares/authentication.js"
import cors from "cors"
import dotenv from "dotenv"


dotenv.config()

let app = express()
const mongouri = process.env.MONGO_URI

mongoose.connect(mongouri).then(//mong
    () => {
        console.log("Connected to Mongodb")
    }
)


// middlware for convert complex understandless data to understandable data
app.use(express.json())

app.use(authenticateUser)

app.use(cors())


app.listen(3000, () => {
    console.log("Server is running on port 3000")
})


app.use("/api/users", userRouter)
app.use("/api/products", productRouter)