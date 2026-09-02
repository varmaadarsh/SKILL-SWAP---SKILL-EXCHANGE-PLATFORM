import mongoose from "mongoose"

const connectDB = async (maxRetries = 5) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const conn = await mongoose.connect(process.env.MONGO_URI)
      console.log(`MongoDB connected: ${conn.connection.host}`)
      return
    } catch (error) {
      console.error(`MongoDB connection attempt ${attempt}/${maxRetries} failed: ${error.message}`)
      if (attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, 3000 * attempt))
      } else {
        console.error("MongoDB connection failed after all retries. Continuing without DB connection...")
      }
    }
  }
}

export default connectDB